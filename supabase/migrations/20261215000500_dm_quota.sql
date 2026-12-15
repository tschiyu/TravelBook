begin;
-- Quota for optional web catalog research. No existing trip data is altered.
create table if not exists public.tb_dm_quota (
 day date not null, bucket text not null, used integer not null check (used between 1 and 20),
 primary key(day,bucket)
);
alter table public.tb_dm_quota enable row level security;
revoke all on public.tb_dm_quota from public, anon, authenticated;
create or replace function public.tb_dm_claim(p_trip uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); d date:=(now() at time zone 'UTC')::date; n integer;
begin
 if me is null or not exists(select 1 from public.tb_trips t where t.id=p_trip and t.deleted_at is null and (t.owner_id=me or exists(select 1 from public.tb_members m where m.trip_id=t.id and m.user_id=me and m.role='editor'))) then
  raise exception 'TB_FORBIDDEN';
 end if;
 -- Atomic quota: failed second reservation rolls back first one.
 insert into public.tb_dm_quota(day,bucket,used) values(d,'global',1)
 on conflict(day,bucket) do update set used=public.tb_dm_quota.used+1 where public.tb_dm_quota.used<20 returning used into n;
 if not found then raise exception 'TB_DM_DAILY_LIMIT'; end if;
 insert into public.tb_dm_quota(day,bucket,used) values(d,'user:'||me::text,1)
 on conflict(day,bucket) do update set used=public.tb_dm_quota.used+1 where public.tb_dm_quota.used<5 returning used into n;
 if not found then raise exception 'TB_DM_USER_LIMIT'; end if;
 delete from public.tb_dm_quota where day<d-7;
 return true;
end;$$;
revoke all on function public.tb_dm_claim(uuid) from public, anon, authenticated;
grant execute on function public.tb_dm_claim(uuid) to authenticated;
commit;
