-- TravelBook DB API V1 baseline. Fresh or existing V0.2–V0.4 dedicated project. Back up first.
-- All browser access goes through the single authenticated RPC. No direct table privileges.
begin;
create table if not exists public.tb_trips (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 data jsonb not null, revision bigint not null default 1 check (revision>0), updated_at timestamptz not null default now()
);
create table if not exists public.tb_members (
 trip_id uuid not null references public.tb_trips(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('editor','viewer')), primary key(trip_id,user_id)
);
create table if not exists public.tb_invites (
 id uuid primary key default gen_random_uuid(), trip_id uuid not null references public.tb_trips(id) on delete cascade,
 token_hash bytea not null unique, email text not null, role text not null check(role in ('editor','viewer')),
 expires_at timestamptz not null, used_at timestamptz, revoked_at timestamptz
);
alter table public.tb_trips enable row level security;
alter table public.tb_members enable row level security;
alter table public.tb_invites enable row level security;
revoke all on public.tb_trips, public.tb_members, public.tb_invites from public, anon, authenticated;
-- No RLS policies: deny direct access. Definer function is the explicit authorization boundary.
create or replace function public.tb_action(op text, args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
 me uuid := auth.uid(); tid uuid; t public.tb_trips%rowtype; inv public.tb_invites%rowtype;
 r text; target uuid; token text; mail text; payload jsonb; result jsonb; k text; e jsonb; item jsonb; mid text; mode text; n numeric; sum_n numeric; member_ids text[]; selected_ids text[];
begin
 if me is null or not exists(select 1 from auth.users where id=me and email_confirmed_at is not null) then raise exception 'TB_AUTH' using errcode='42501'; end if;
 if op='capabilities' then return jsonb_build_object('db_api',1,'data_schema',1,'finance',3,'planner',4,'private_files',true); end if;
 if args->'api' is distinct from '1'::jsonb then raise exception 'TB_CLIENT_UPDATE'; end if;
 if op='list' then
   select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'title',x.data#>>'{trip,title}', 'role',case when x.owner_id=me then 'admin' else m.role end,'revision',x.revision,'updated_at',x.updated_at,'start',x.data#>>'{trip,start}','end',x.data#>>'{trip,end}') order by x.updated_at desc),'[]'::jsonb) into result
   from public.tb_trips x left join public.tb_members m on m.trip_id=x.id and m.user_id=me where x.owner_id=me or m.user_id is not null;
   return result;
 end if;
 if op in ('create','save') then
   payload := args->'data';
   if payload is null or jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>2000000
       or payload->'schema' is distinct from '1'::jsonb or jsonb_typeof(payload->'trip') is distinct from 'object'
       or jsonb_typeof(payload->'hotel') is distinct from 'object' or jsonb_typeof(payload->'car') is distinct from 'object'
       or jsonb_typeof(payload->'updated') is distinct from 'string'
       or payload#>>'{trip,start}' is distinct from '2027-04-28' or payload#>>'{trip,end}' is distinct from '2027-05-02'
       or jsonb_typeof(payload#>'{trip,title}') is distinct from 'string' then raise exception 'TB_INVALID_DATA'; end if;
   foreach k in array array['members','events','expenses','shopping','tasks'] loop
      if jsonb_typeof(payload->k) is distinct from 'array' then raise exception 'TB_INVALID_DATA'; end if;
      if jsonb_array_length(payload->k)>10000 then raise exception 'TB_INVALID_DATA'; end if;
   end loop;
   if jsonb_array_length(payload->'members')<>8 then raise exception 'TB_INVALID_DATA'; end if;
   select array_agg(x->>'id') into member_ids from jsonb_array_elements(payload->'members') x;
   if array_position(member_ids,null) is not null or (select count(distinct v) from unnest(member_ids) v)<>8 then raise exception 'TB_INVALID_DATA'; end if;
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
      if (e->>'amount')::numeric<=0 or (e->>'rate')::numeric<=0 or (e->>'rate')::numeric>100 or (e->>'amount')::numeric*(e->>'rate')::numeric>1000000000 or coalesce(e->>'currency','') not in ('TWD','KRW') or (e->>'currency'='TWD' and (e->>'rate')::numeric<>1) then raise exception 'TB_INVALID_DATA'; end if;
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

 end if;
 if op='create' then
   insert into public.tb_trips(owner_id,data) values(me,payload) returning id into tid;
   return jsonb_build_object('id',tid,'revision',1,'role','admin');
 end if;
 if op='accept' then
   token:=args->>'token';
   if token is null or token !~ '^[a-f0-9]{64}$' then raise exception 'TB_INVITE_INVALID'; end if;
   -- Find candidate without lock, then lock trip before invitation (same ordering as revoke).
   select * into inv from public.tb_invites where token_hash=sha256(convert_to(token,'UTF8'));
   if not found then raise exception 'TB_INVITE_INVALID'; end if;
   target:=inv.id;
   perform 1 from public.tb_trips where id=inv.trip_id for update;
   select * into inv from public.tb_invites where id=target for update;
   if not found or inv.used_at is not null or inv.revoked_at is not null or inv.expires_at<=now() then raise exception 'TB_INVITE_INVALID'; end if;
   select lower(email) into mail from auth.users where id=me and email_confirmed_at is not null;
   if mail is distinct from inv.email then raise exception 'TB_INVITE_EMAIL'; end if;
   if not exists(select 1 from public.tb_trips where id=inv.trip_id and owner_id=me) then
     insert into public.tb_members(trip_id,user_id,role) values(inv.trip_id,me,inv.role) on conflict(trip_id,user_id) do nothing;
   end if;
   update public.tb_invites set used_at=now() where id=inv.id;
   return jsonb_build_object('id',inv.trip_id);
 end if;
 tid := (args->>'id')::uuid;
 -- Serialize all actions on a trip, including revocation and write checks.
 select * into t from public.tb_trips where id=tid for update;
 if not found then raise exception 'TB_FORBIDDEN' using errcode='42501'; end if;
 if t.owner_id=me then r:='admin'; else select role into r from public.tb_members where trip_id=tid and user_id=me; end if;
 if r is null then raise exception 'TB_FORBIDDEN' using errcode='42501'; end if;
 if op='get' then return jsonb_build_object('id',tid,'data',t.data,'revision',t.revision,'role',r,'updated_at',t.updated_at); end if;
 if op='save' then
   if r not in ('admin','editor') then raise exception 'TB_FORBIDDEN' using errcode='42501'; end if;
   if (args->>'revision')::bigint is distinct from t.revision then raise exception 'TB_CONFLICT' using errcode='40001'; end if;
   update public.tb_trips set data=payload,revision=revision+1,updated_at=now() where id=tid returning revision into t.revision;
   return jsonb_build_object('revision',t.revision);
 end if;
 if r <> 'admin' then raise exception 'TB_FORBIDDEN' using errcode='42501'; end if;
 if op='delete_trip' then
   if (args->>'revision')::bigint is distinct from t.revision then raise exception 'TB_CONFLICT' using errcode='40001'; end if;
   if args->>'confirmation' is distinct from ('DELETE '||right(tid::text,8)) then raise exception 'TB_INVALID_CONFIRMATION'; end if;
   if exists(select 1 from storage.objects where bucket_id='travelbook-private' and split_part(name,'/',1)=tid::text) then raise exception 'TB_FILES_REMAIN'; end if;
   -- Owner check above; same trip lock as save/invite/accept. FK cascades remove members and invitations.
   delete from public.tb_trips where id=tid and owner_id=me;
   return jsonb_build_object('ok',true);
 elsif op='manage' then
   return jsonb_build_object('members',coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'email',u.email,'role',m.role)) from public.tb_members m join auth.users u on u.id=m.user_id where m.trip_id=tid),'[]'::jsonb),
       'invites',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'email',i.email,'role',i.role,'expires_at',i.expires_at)) from public.tb_invites i where i.trip_id=tid and i.used_at is null and i.revoked_at is null and i.expires_at>now()),'[]'::jsonb));
 elsif op='invite' then
   mail:=lower(trim(args->>'email')); r:=args->>'role';
   if mail is null or length(mail)>254 or position('@' in mail)<2 or r is null or r not in ('editor','viewer') then raise exception 'TB_INVALID_INVITE'; end if;
   token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
   insert into public.tb_invites(trip_id,token_hash,email,role,expires_at) values(tid,sha256(convert_to(token,'UTF8')),mail,r,now()+interval '7 days');
   return jsonb_build_object('token',token);
 elsif op='revoke' then
   update public.tb_invites set revoked_at=now() where trip_id=tid and id=(args->>'target')::uuid and used_at is null;
 elsif op='member_role' then
   target:=(args->>'target')::uuid; r:=args->>'role';
   if r is null or r not in ('editor','viewer') then raise exception 'TB_INVALID_ROLE'; end if;
   update public.tb_members set role=r where trip_id=tid and user_id=target;
 elsif op='remove' then
   target:=(args->>'target')::uuid;
   delete from public.tb_members where trip_id=tid and user_id=target;
   -- Revoke outstanding invitations for this account to prevent rejoining via old link.
   update public.tb_invites set revoked_at=now() where trip_id=tid and email=(select lower(email) from auth.users where id=target) and used_at is null;
 else raise exception 'TB_UNKNOWN_ACTION'; end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.tb_action(text,jsonb) from public, anon, authenticated;
grant execute on function public.tb_action(text,jsonb) to authenticated;
-- Private attachments: no public bucket or signed links in shared JSON.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('travelbook-private','travelbook-private',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create or replace function public.tb_file_access(path text, action text) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); t public.tb_trips%rowtype; r text;
begin
 if me is null or action not in ('read','insert','delete') or not exists(select 1 from auth.users where id=me and email_confirmed_at is not null) then return false; end if;
 if split_part(path,'/',1) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or split_part(path,'/',2)='' or split_part(path,'/',3)<>'' then return false; end if;
 if action='insert' then select * into t from public.tb_trips where id=split_part(path,'/',1)::uuid for share;
 else select * into t from public.tb_trips where id=split_part(path,'/',1)::uuid; end if;
 if not found then return false; end if;
 if t.owner_id=me then return true; end if;
 select role into r from public.tb_members where trip_id=t.id and user_id=me;
 return coalesce(r in ('editor','viewer') and (action='read' or action='insert' and r='editor'),false);
end $$;
revoke all on function public.tb_file_access(text,text) from public,anon,authenticated;
grant execute on function public.tb_file_access(text,text) to authenticated;
drop policy if exists tb_private_read on storage.objects;
drop policy if exists tb_private_insert on storage.objects;
drop policy if exists tb_private_delete on storage.objects;
create policy tb_private_read on storage.objects for select to authenticated using (bucket_id='travelbook-private' and public.tb_file_access(name,'read'));
create policy tb_private_insert on storage.objects for insert to authenticated with check (bucket_id='travelbook-private' and public.tb_file_access(name,'insert'));
create policy tb_private_delete on storage.objects for delete to authenticated using (bucket_id='travelbook-private' and public.tb_file_access(name,'delete'));
-- No UPDATE policy: no overwrite. Remove existing files via the Storage API before deleting a trip.
commit;
