-- TravelBook V2.1.0. Keep membership, account IDs and invitations out of the trip document.
-- Keep V1 contracts for older clients. No change to direct grants or to the media validator.
begin;
alter table public.tb_trips add column if not exists owner_traveler text;
alter table public.tb_members add column if not exists traveler text;
alter table public.tb_invites add column if not exists traveler text;

create or replace function public.tb_action(op text, args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 slot_id text; previous_slot text; active_slots text[]; current_slot text;
 me uuid := auth.uid(); tid uuid; t public.tb_trips%rowtype; inv public.tb_invites%rowtype;
 r text; target uuid; token text; mail text; payload jsonb; result jsonb; k text; e jsonb; item jsonb; mid text; mode text; n numeric; sum_n numeric; member_ids text[]; selected_ids text[];
begin
 if me is null or not exists(select 1 from auth.users where id=me and email_confirmed_at is not null) then raise exception 'TB_AUTH' using errcode='42501'; end if;
 if op='capabilities' then return jsonb_build_object('db_api',1,'data_schema',2,'finance',3,'planner',4,'private_files',true,'sync',1,'media',1,'travelers',1); end if;
 if args->'api' is distinct from '1'::jsonb or args->'schema' is distinct from '2'::jsonb or args->'sync' is distinct from '1'::jsonb or args->'media' is distinct from '1'::jsonb then raise exception 'TB_CLIENT_UPDATE'; end if;
 if op='list' then
   select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'title',x.data#>>'{trip,title}', 'role',case when x.owner_id=me then 'admin' else m.role end,'revision',x.revision,'updated_at',x.updated_at,'start',x.data#>>'{trip,start}','end',x.data#>>'{trip,end}','archived',coalesce(x.data#>'{trip,archived}','false'::jsonb)) order by x.updated_at desc),'[]'::jsonb) into result
   from public.tb_trips x left join public.tb_members m on m.trip_id=x.id and m.user_id=me where x.deleted_at is null and (x.owner_id=me or m.user_id is not null);
   return result;
 end if;
 if op='trash_list' then
   select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'title',x.data#>>'{trip,title}','revision',x.revision,'deleted_at',x.deleted_at) order by x.deleted_at desc),'[]'::jsonb) into result from public.tb_trips x where x.owner_id=me and x.deleted_at is not null;
   return result;
 end if;
 if op in ('create','save') then
   payload := args->'data';
   if payload is null or jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>2000000
       or payload->'schema' is distinct from '2'::jsonb or jsonb_typeof(payload->'trip') is distinct from 'object'
       or jsonb_typeof(payload->'hotel') is distinct from 'object' or jsonb_typeof(payload->'car') is distinct from 'object'
       or jsonb_typeof(payload->'updated') is distinct from 'string'
       or coalesce(payload#>>'{trip,start}','') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(payload#>>'{trip,end}','') !~ '^\d{4}-\d{2}-\d{2}$'
       or jsonb_typeof(payload#>'{trip,title}') is distinct from 'string' or length(trim(payload#>>'{trip,title}')) not between 1 and 200 then raise exception 'TB_INVALID_DATA'; end if;
   if ((payload#>>'{trip,end}')::date - (payload#>>'{trip,start}')::date) not between 0 and 89 then raise exception 'TB_INVALID_DATA'; end if;
   if coalesce(payload#>>'{trip,nav}','') not in ('naver','google') or coalesce(payload#>>'{trip,currency}','') not in ('TWD','KRW','JPY','USD','EUR','GBP','HKD','THB','SGD','AUD','CNY','VND') then raise exception 'TB_INVALID_DATA'; end if;
   foreach k in array array['members','events','expenses','shopping','tasks','flights','hotels','cars'] loop
      if jsonb_typeof(payload->k) is distinct from 'array' then raise exception 'TB_INVALID_DATA'; end if;
      if jsonb_array_length(payload->k)>10000 then raise exception 'TB_INVALID_DATA'; end if;
   end loop;
   if jsonb_array_length(payload->'members') not between 1 and 100 then raise exception 'TB_INVALID_DATA'; end if;
   select array_agg(x->>'id') into member_ids from jsonb_array_elements(payload->'members') x;
   if array_position(member_ids,null) is not null or (select count(distinct v) from unnest(member_ids) v)<>cardinality(member_ids) or exists(select 1 from unnest(member_ids) v where v !~ '^[A-Za-z0-9_-]{1,100}$' or v in ('__proto__','constructor','prototype','toString','valueOf','hasOwnProperty')) then raise exception 'TB_INVALID_DATA'; end if;
   if not exists(select 1 from jsonb_array_elements(payload->'members') m where coalesce(m->'inactive','false'::jsonb)='false'::jsonb) then raise exception 'TB_INVALID_DATA'; end if;
   if exists(select 1 from jsonb_array_elements(payload->'members') m where jsonb_typeof(m->'adult') is distinct from 'boolean' or jsonb_typeof(coalesce(m->'inactive','false'::jsonb)) is distinct from 'boolean' or coalesce(trim(m->>'name'),'')='') then raise exception 'TB_INVALID_DATA'; end if;
   if exists(select 1 from jsonb_array_elements(payload->'events') ev where coalesce(ev->>'date','') !~ '^\d{4}-\d{2}-\d{2}$' or (ev->>'date')::date not between (payload#>>'{trip,start}')::date and (payload#>>'{trip,end}')::date) then raise exception 'TB_INVALID_DATA'; end if;
   if exists(select 1 from jsonb_array_elements(payload->'shopping') sh where coalesce(sh->>'currency','') not in ('TWD','KRW','JPY','USD','EUR','GBP','HKD','THB','SGD','AUD','CNY','VND') or (coalesce(sh->>'owner','')<>'' and not((sh->>'owner')=any(member_ids)))) then raise exception 'TB_INVALID_DATA'; end if;
   if exists(select 1 from jsonb_array_elements(payload->'tasks') task where coalesce(task->>'owner','')<>'' and not((task->>'owner')=any(member_ids))) then raise exception 'TB_INVALID_DATA'; end if;
   if payload ? 'places' then
      if jsonb_typeof(payload->'places') is distinct from 'array' then raise exception 'TB_INVALID_DATA'; end if;
      if jsonb_array_length(payload->'places')>10000 then raise exception 'TB_INVALID_DATA'; end if;
      if (select count(distinct x->>'id') from jsonb_array_elements(payload->'places') x)<>jsonb_array_length(payload->'places') then raise exception 'TB_INVALID_DATA'; end if;
      for item in select value from jsonb_array_elements(payload->'places') loop
         if jsonb_typeof(item->'title') is distinct from 'string' or length(trim(item->>'title')) not between 1 and 200 or jsonb_typeof(item->'votes') is distinct from 'array' then raise exception 'TB_INVALID_DATA'; end if;
         select array_agg(value) into selected_ids from jsonb_array_elements_text(item->'votes');
         if selected_ids is not null and (array_position(selected_ids,null) is not null or not(selected_ids <@ member_ids) or (select count(distinct v) from unnest(selected_ids) v)<>cardinality(selected_ids)) then raise exception 'TB_INVALID_DATA'; end if;
         if coalesce(item->>'photo','')<>'' and item->>'photo' !~ '^https://' then raise exception 'TB_INVALID_DATA'; end if;
      end loop;
   end if;
   for e in select value from jsonb_array_elements(payload->'expenses') loop
      mode:=coalesce(e->>'method','equal');
      if mode not in ('equal','weight','amount') or jsonb_typeof(e->'split') is distinct from 'array' or jsonb_typeof(e->'amount') is distinct from 'number' or jsonb_typeof(e->'rate') is distinct from 'number' then raise exception 'TB_INVALID_DATA'; end if;
      select array_agg(value) into selected_ids from jsonb_array_elements_text(e->'split');
      if selected_ids is null or array_position(selected_ids,null) is not null or not(selected_ids <@ member_ids) or (select count(distinct v) from unnest(selected_ids) v)<>cardinality(selected_ids) then raise exception 'TB_INVALID_DATA'; end if;
      if (e->>'amount')::numeric<=0 or (e->>'rate')::numeric<=0 or (e->>'rate')::numeric>100 or (e->>'amount')::numeric*(e->>'rate')::numeric>1000000000 or coalesce(e->>'currency','') not in ('TWD','KRW','JPY','USD','EUR','GBP','HKD','THB','SGD','AUD','CNY','VND') or (e->>'currency'='TWD' and (e->>'rate')::numeric<>1) then raise exception 'TB_INVALID_DATA'; end if;
      if coalesce(e->>'payer','')<>'' and not((e->>'payer')=any(member_ids)) then raise exception 'TB_INVALID_DATA'; end if;
      if mode<>'equal' then
         if jsonb_typeof(e->'allocation') is distinct from 'object' then raise exception 'TB_INVALID_DATA'; end if;
         if (select count(*) from jsonb_object_keys(e->'allocation'))<>cardinality(selected_ids) then raise exception 'TB_INVALID_DATA'; end if;
         sum_n:=0;
         foreach mid in array selected_ids loop
            if jsonb_typeof(e->'allocation'->mid) is distinct from 'number' then raise exception 'TB_INVALID_DATA'; end if;
            n:=(e->'allocation'->>mid)::numeric;
            if n<>trunc(n) or n<(case when mode='weight' then 1 else 0 end) or n>(case when mode='weight' then 1000000 else 1000000000 end) then raise exception 'TB_INVALID_DATA'; end if;
            sum_n:=sum_n+n;
         end loop;
         if mode='amount' and sum_n<>round((e->>'amount')::numeric*(e->>'rate')::numeric) then raise exception 'TB_INVALID_DATA'; end if;
      end if;
   end loop;
   if payload ? 'repayments' then
      if jsonb_typeof(payload->'repayments') is distinct from 'array' then raise exception 'TB_INVALID_DATA'; end if;
      if jsonb_array_length(payload->'repayments')>10000 then raise exception 'TB_INVALID_DATA'; end if;
      for item in select value from jsonb_array_elements(payload->'repayments') loop
         if jsonb_typeof(item->'amount') is distinct from 'number' or coalesce(item->>'from','')=coalesce(item->>'to','') or not(coalesce(item->>'from','')=any(member_ids)) or not(coalesce(item->>'to','')=any(member_ids)) then raise exception 'TB_INVALID_DATA'; end if;
         n:=(item->>'amount')::numeric;
         if n<>trunc(n) or n<1 or n>1000000000 then raise exception 'TB_INVALID_DATA'; end if;
      end loop;
   end if;

   if payload ? 'media' then
      if jsonb_typeof(payload->'media') is distinct from 'array' then raise exception 'TB_INVALID_DATA'; end if;
      if jsonb_array_length(payload->'media')>500 then raise exception 'TB_INVALID_DATA'; end if;
      if (select count(distinct m->>'id') from jsonb_array_elements(payload->'media') m)<>jsonb_array_length(payload->'media') then raise exception 'TB_INVALID_DATA'; end if;
      if (select count(*) from jsonb_array_elements(payload->'media') m where m->>'type'='cover')>1 or (select coalesce(sum(length(m->>'src')),0) from jsonb_array_elements(payload->'media') m)>1000000 then raise exception 'TB_INVALID_DATA'; end if;
      for item in select value from jsonb_array_elements(payload->'media') loop
        if jsonb_typeof(item) is distinct from 'object' or coalesce(item->>'id','') !~ '^[A-Za-z0-9_-]{1,100}$' or coalesce(item->>'type','') not in ('cover','event','place','shop','expense') or coalesce(item->>'kind','') not in ('photo','receipt') or jsonb_typeof(item->'label') is distinct from 'string' or length(item->>'label')>200 or jsonb_typeof(item->'name') is distinct from 'string' or jsonb_typeof(item->'src') is distinct from 'string' or coalesce(item->>'target','') !~ '^[A-Za-z0-9_-]{1,100}$' then raise exception 'TB_INVALID_DATA'; end if;
        if not ((item->>'name'='' and length(item->>'src')<=350000 and item->>'src' ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$') or (item->>'src'='' and item->>'name' ~ '^(photo|receipt|document)-[0-9a-f-]{36}-[a-zA-Z0-9_-]{1,50}[.](jpg|png|webp|pdf)$')) then raise exception 'TB_INVALID_DATA'; end if;
        if item->>'type'='cover' then
          if item->>'target'<>'cover' or item->>'kind'<>'photo' or item->>'name' ~ '[.]pdf$' then raise exception 'TB_INVALID_DATA'; end if;
        else
          if not exists(select 1 from jsonb_array_elements(coalesce(payload->(case item->>'type' when 'event' then 'events' when 'place' then 'places' when 'shop' then 'shopping' else 'expenses' end),'[]'::jsonb)) m where m->>'id'=item->>'target') then raise exception 'TB_INVALID_DATA'; end if;
        end if;
      end loop;
   end if;
 end if;
 if op='create' then
   slot_id:=nullif(args->>'traveler','');
   if slot_id is not null and not exists (
     select 1 from jsonb_array_elements(payload->'members') m
     where m->>'id'=slot_id and coalesce(m->'inactive','false'::jsonb)='false'::jsonb
   ) then raise exception 'TB_TRAVELER_INVALID'; end if;
   insert into public.tb_trips(owner_id,data,owner_traveler) values(me,payload,slot_id) returning id into tid;
   return jsonb_build_object('id',tid,'revision',1,'role','admin','my_traveler',slot_id);
 end if;
 if op='accept' then
   token:=args->>'token';
   if token is null or token !~ '^[a-f0-9]{64}$' then raise exception 'TB_INVITE_INVALID'; end if;
   -- Find candidate without lock, then lock trip before invitation (same ordering as revoke).
   select * into inv from public.tb_invites where token_hash=sha256(convert_to(token,'UTF8'));
   if not found then raise exception 'TB_INVITE_INVALID'; end if;
   target:=inv.id;
   select * into t from public.tb_trips where id=inv.trip_id and deleted_at is null for update;
   if not found then raise exception 'TB_INVITE_INVALID'; end if;
   select * into inv from public.tb_invites where id=target for update;
   if not found or inv.used_at is not null or inv.revoked_at is not null or inv.expires_at<=now() then raise exception 'TB_INVITE_INVALID'; end if;
   select lower(email) into mail from auth.users where id=me and email_confirmed_at is not null;
   if mail is distinct from inv.email then raise exception 'TB_INVITE_EMAIL'; end if;
   if t.owner_id<>me then
     -- A new invitation never overwrites an existing account's binding or role.
     if inv.traveler is not null and
       (not exists (select 1 from jsonb_array_elements(t.data->'members') m
         where m->>'id'=inv.traveler and coalesce(m->'inactive','false'::jsonb)='false'::jsonb)
        or t.owner_traveler=inv.traveler
        or exists (select 1 from public.tb_members m where m.trip_id=t.id and m.traveler=inv.traveler))
       then raise exception 'TB_TRAVELER_BUSY'; end if;
     insert into public.tb_members as existing(trip_id,user_id,role,traveler) values(inv.trip_id,me,inv.role,inv.traveler)
       on conflict(trip_id,user_id) do update set traveler=excluded.traveler
       where existing.traveler is null and excluded.traveler is not null;
     if inv.traveler is not null and not found then raise exception 'TB_TRAVELER_BUSY'; end if;
   end if;
   update public.tb_invites set used_at=now(),traveler=null where id=inv.id;
   return jsonb_build_object('id',inv.trip_id);
 end if;
 tid := (args->>'id')::uuid;
 -- Serialize all actions on a trip, including revocation and write checks.
 select * into t from public.tb_trips where id=tid for update;
 if not found then raise exception 'TB_FORBIDDEN' using errcode='42501'; end if;
 if t.owner_id=me then r:='admin'; else select role into r from public.tb_members where trip_id=tid and user_id=me; end if;
 if r is null then raise exception 'TB_FORBIDDEN' using errcode='42501'; end if;
 if t.deleted_at is not null then
   if r <> 'admin' or op not in ('restore_trip','purge_trip') then raise exception 'TB_FORBIDDEN' using errcode='42501'; end if;
   if (args->>'revision')::bigint is distinct from t.revision then raise exception 'TB_CONFLICT' using errcode='40001'; end if;
   if op='restore_trip' then
     update public.tb_trips set deleted_at=null,revision=revision+1,updated_at=now() where id=tid;
     return jsonb_build_object('ok',true);
   end if;
   if args->>'confirmation' is distinct from ('PURGE '||right(tid::text,8)) then raise exception 'TB_INVALID_CONFIRMATION'; end if;
   if exists(select 1 from storage.objects where bucket_id='travelbook-private' and split_part(name,'/',1)=tid::text) then raise exception 'TB_FILES_REMAIN'; end if;
   delete from public.tb_trips where id=tid and owner_id=me;
   return jsonb_build_object('ok',true);
 end if;
 -- Ordinary reads carry only the caller's member ID. No email, account or roster in data.
 if r='admin' then current_slot:=t.owner_traveler;
 else select m.traveler into current_slot from public.tb_members m where m.trip_id=tid and m.user_id=me; end if;
 if op='get' then return jsonb_build_object('id',tid,'data',t.data,'revision',t.revision,'role',r,'updated_at',t.updated_at,'my_traveler',current_slot); end if;
 if op='save' then
   if r not in ('admin','editor') then raise exception 'TB_FORBIDDEN' using errcode='42501'; end if;
   if (args->>'revision')::bigint is distinct from t.revision then raise exception 'TB_CONFLICT' using errcode='40001'; end if;
   insert into public.tb_trip_history(trip_id,revision,data,actor_id) values(tid,t.revision,t.data,me);
   delete from public.tb_trip_history h where h.trip_id=tid and h.revision in (select revision from public.tb_trip_history where trip_id=tid order by revision desc offset 20);
   -- Applies to deletes, deactivations, imports and historical restores, including older writers.
   if payload->'members' is distinct from t.data->'members' then
     active_slots:=array(select m->>'id' from jsonb_array_elements(payload->'members') m
       where coalesce(m->'inactive','false'::jsonb)='false'::jsonb);
     if not (t.owner_traveler=any(active_slots)) then t.owner_traveler:=null; end if;
     if not (current_slot=any(active_slots)) then current_slot:=null; end if;
     update public.tb_members set traveler=null where trip_id=tid and traveler is not null and not (traveler=any(active_slots));
     update public.tb_invites set traveler=null where trip_id=tid and traveler is not null and not (traveler=any(active_slots));
   end if;
   update public.tb_trips set data=payload,owner_traveler=t.owner_traveler,revision=revision+1,updated_at=now() where id=tid returning revision into t.revision;
   return jsonb_build_object('revision',t.revision,'my_traveler',current_slot);
 end if;
 if r <> 'admin' then raise exception 'TB_FORBIDDEN' using errcode='42501'; end if;
 -- All writes to a binding, including invitation acceptance, take the trip row lock above.
 -- Changes to the roster do not create travel-document revisions or restore old account links.
 if op in ('link_traveler','invite') then
   slot_id:=nullif(args->>'traveler','');
   if op='link_traveler' then
     if not (args ? 'traveler' and args ? 'previous') then raise exception 'TB_TRAVELER_INVALID'; end if;
     target:=(args->>'target')::uuid;
     if target=me then previous_slot:=t.owner_traveler;
     else
       select m.traveler into previous_slot from public.tb_members m where m.trip_id=tid and m.user_id=target;
       if not found then raise exception 'TB_TRAVELER_CHANGED'; end if;
     end if;
     if previous_slot is distinct from nullif(args->>'previous','') then raise exception 'TB_TRAVELER_CHANGED'; end if;
   end if;
   if slot_id is not null then
     if not exists(select 1 from jsonb_array_elements(t.data->'members') m where m->>'id'=slot_id
       and coalesce(m->'inactive','false'::jsonb)='false'::jsonb) then raise exception 'TB_TRAVELER_INVALID'; end if;
     if (t.owner_traveler=slot_id and t.owner_id is distinct from target)
       or exists(select 1 from public.tb_members m where m.trip_id=tid and m.traveler=slot_id and m.user_id is distinct from target)
       or exists(select 1 from public.tb_invites i where i.trip_id=tid and i.traveler=slot_id and i.used_at is null and i.revoked_at is null and i.expires_at>now())
       then raise exception 'TB_TRAVELER_BUSY'; end if;
   end if;
   if op='link_traveler' then
     if target=me then update public.tb_trips set owner_traveler=slot_id where id=tid;
     else update public.tb_members set traveler=slot_id where trip_id=tid and user_id=target; end if;
     return jsonb_build_object('ok',true);
   end if;
 end if;
 if op='history' then
   select coalesce(jsonb_agg(jsonb_build_object('revision',h.revision,'replaced_at',h.replaced_at,'actor',coalesce(u.email,'已移除帳號'),'action',h.action,'title',h.data#>>'{trip,title}','schema',h.data->'schema') order by h.revision desc),'[]'::jsonb) into result from public.tb_trip_history h left join auth.users u on u.id=h.actor_id where h.trip_id=tid;
   return result;
 elsif op='history_get' then
   select data into payload from public.tb_trip_history where trip_id=tid and revision=(args->>'version')::bigint;
   if not found then raise exception 'TB_HISTORY_MISSING'; end if;
   return jsonb_build_object('data',payload);
 elsif op='restore_version' then
   if (args->>'revision')::bigint is distinct from t.revision then raise exception 'TB_CONFLICT' using errcode='40001'; end if;
   select data into payload from public.tb_trip_history where trip_id=tid and revision=(args->>'version')::bigint;
   if not found then raise exception 'TB_HISTORY_MISSING'; end if;
   if payload->'schema' is distinct from '2'::jsonb then raise exception 'TB_HISTORY_LEGACY'; end if;
   payload:=jsonb_set(payload,'{updated}',to_jsonb(now()::text));
   result:=public.tb_action('save',jsonb_build_object('id',tid,'revision',t.revision,'api',1,'schema',2,'sync',1,'media',1,'data',payload));
   update public.tb_trip_history set action='restore' where trip_id=tid and revision=t.revision;
   return result;
 elsif op='delete_trip' then
   if (args->>'revision')::bigint is distinct from t.revision then raise exception 'TB_CONFLICT' using errcode='40001'; end if;
   if args->>'confirmation' is distinct from ('DELETE '||right(tid::text,8)) then raise exception 'TB_INVALID_CONFIRMATION'; end if;
   update public.tb_trips set deleted_at=now(),revision=revision+1,updated_at=now() where id=tid;
   update public.tb_invites set revoked_at=now(),traveler=null where trip_id=tid and used_at is null and revoked_at is null;
   return jsonb_build_object('ok',true);
 elsif op='manage' then
   return jsonb_build_object('owner_traveler',t.owner_traveler,'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'email',u.email,'role',m.role,'traveler',m.traveler)) from public.tb_members m join auth.users u on u.id=m.user_id where m.trip_id=tid),'[]'::jsonb),
       'invites',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'email',i.email,'role',i.role,'expires_at',i.expires_at,'traveler',i.traveler)) from public.tb_invites i where i.trip_id=tid and i.used_at is null and i.revoked_at is null and i.expires_at>now()),'[]'::jsonb));
 elsif op='invite' then
   mail:=lower(trim(args->>'email')); r:=args->>'role';
   if mail is null or length(mail)>254 or position('@' in mail)<2 or r is null or r not in ('editor','viewer') then raise exception 'TB_INVALID_INVITE'; end if;
   if slot_id is not null and (
     exists(select 1 from auth.users u where lower(u.email)=mail and
       (u.id=me or exists(select 1 from public.tb_members m where m.user_id=u.id and m.trip_id=tid)))
     or exists(select 1 from public.tb_invites i where i.trip_id=tid and i.email=mail and i.traveler is not null
       and i.used_at is null and i.revoked_at is null and i.expires_at>now())
   ) then raise exception 'TB_TRAVELER_EMAIL'; end if;
   token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
   insert into public.tb_invites(trip_id,token_hash,email,role,expires_at,traveler) values(tid,sha256(convert_to(token,'UTF8')),mail,r,now()+interval '7 days',slot_id);
   return jsonb_build_object('token',token);
 elsif op='revoke' then
   update public.tb_invites set revoked_at=now(),traveler=null where trip_id=tid and id=(args->>'target')::uuid and used_at is null;
 elsif op='member_role' then
   target:=(args->>'target')::uuid; r:=args->>'role';
   if r is null or r not in ('editor','viewer') then raise exception 'TB_INVALID_ROLE'; end if;
   update public.tb_members set role=r where trip_id=tid and user_id=target;
 elsif op='remove' then
   target:=(args->>'target')::uuid;
   delete from public.tb_members where trip_id=tid and user_id=target;
   -- Revoke outstanding invitations for this account to prevent rejoining via old link.
   update public.tb_invites set revoked_at=now(),traveler=null where trip_id=tid and email=(select lower(email) from auth.users where id=target) and used_at is null;
 else raise exception 'TB_UNKNOWN_ACTION'; end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.tb_action(text,jsonb) from public, anon, authenticated;
grant execute on function public.tb_action(text,jsonb) to authenticated;
commit;
