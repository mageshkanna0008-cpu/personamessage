\set ON_ERROR_STOP 1
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
\i supabase/schema.sql
\i supabase/schema.sql
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
set role authenticated; set test.uid = '00000000-0000-0000-0000-000000000001';
insert into messages(id,data) values ('11111111-1111-1111-1111-111111111111','{}');
set test.uid = '00000000-0000-0000-0000-000000000002';
do $$ begin
  assert (select count(*) from messages) = 0, 'other user can read';
  delete from messages; 
  begin insert into messages(user_id,id,data) values ('00000000-0000-0000-0000-000000000001', gen_random_uuid(), '{}'); raise 'spoof allowed'; exception when insufficient_privilege then null; end;
  begin perform * from shared_messages; raise 'shared readable'; exception when insufficient_privilege then null; end;
  begin perform bump_usage('k',1); raise 'rpc callable'; exception when insufficient_privilege then null; end;
end $$;
reset role; do $$ begin assert (select count(*) from messages) = 1, 'row was deleted by other user'; end $$;
set role service_role;
do $$ begin assert bump_usage('k',2); assert bump_usage('k',2); assert not bump_usage('k',2); end $$;
select 'ALL DATABASE CHECKS PASSED';
