begin;
-- Retire the billable research feature without modifying historical migrations or trip data.
-- Old deployed Edge Functions must fail before invoking the paid provider.
create or replace function public.tb_dm_claim(p_trip uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 raise exception 'TB_DM_DISABLED';
end;$$;
revoke all on function public.tb_dm_claim(uuid) from public, anon, authenticated, service_role;
commit;
