import importlib.util, pathlib, tempfile, unittest, hashlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('migrate',ROOT/'scripts/migrate.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class MigrationTest(unittest.TestCase):
    def test_baseline(self):
        p=ROOT/'supabase/migrations/20261215000100_api_v1.sql';s=m.migration_script(p)
        self.assertIn('pg_advisory_xact_lock',s);self.assertIn('checksum mismatch',s);self.assertIn('\\if :applied',s);self.assertIn('tb_file_access',s);self.assertIn('TB_FILES_REMAIN',s);self.assertTrue(s.strip().endswith('COMMIT;'));self.assertEqual(hashlib.sha256(p.read_bytes()).hexdigest(),'f4b9ce201f97557ccca6dcb72677b3accaadb2ab10cb5601bb434e4cc72af7d2')
    def test_schema2(self):
        p=ROOT/'supabase/migrations/20261215000200_schema_v2.sql';s=m.migration_script(p)
        self.assertIn("'data_schema',2",s);self.assertIn("args->'schema'",s);self.assertIn('TB_CONFLICT',s);self.assertIn('TB_FILES_REMAIN',s);self.assertIn('not between 1 and 100',s);self.assertIn('JPY',s);self.assertIn('Already applied:',s);self.assertNotIn('drop table',s.lower())
    def test_sync(self):
        p=ROOT/'supabase/migrations/20261215000300_sync_v1.sql';s=m.migration_script(p)
        for term in ['tb_trip_history','deleted_at','restore_version','restore_trip','purge_trip','TB_FILES_REMAIN','offset 20',"args->'sync'",'enable row level security','TB_CONFLICT','tb_file_access']:
            self.assertIn(term,s)
        self.assertIn('Already applied:',s)
    def test_media(self):
        p=ROOT/'supabase/migrations/20261215000400_media_v1.sql';s=m.migration_script(p)
        for term in ["'media',1", "args->'media'", "payload->'media'", '1000000', '350000', 'TB_CLIENT_UPDATE', 'TB_INVALID_DATA', 'TB_FILES_REMAIN', 'restore_version', 'offset 20', 'Already applied:']:
            self.assertIn(term,s)
        self.assertNotIn('drop table',s.lower())
        self.assertIn("'sync',1,'media',1,'data',payload",s)
    def test_dm_quota(self):
        p=ROOT/'supabase/migrations/20261215000500_dm_quota.sql';s=m.migration_script(p)
        for term in ['tb_dm_claim','auth.uid()','security definer','enable row level security','TB_DM_DAILY_LIMIT','TB_DM_USER_LIMIT',"m.role='editor'",'used<20','used<5','Already applied:']:
            self.assertIn(term,s)
    def test_disable_paid_dm(self):
        p=ROOT/'supabase/migrations/20261215000600_disable_paid_dm.sql';s=m.migration_script(p)
        for term in ['TB_DM_DISABLED','revoke all on function public.tb_dm_claim(uuid)','authenticated, service_role','Already applied:']:
            self.assertIn(term,s)
        self.assertNotIn('drop table',s.lower())
    def test_travelers(self):
        p=ROOT/'supabase/migrations/20261216000100_traveler_links.sql'
        sql=m.migration_script(p)
        for term in ["'my_traveler'",'owner_traveler','TB_TRAVELER_BUSY','TB_TRAVELER_CHANGED','TB_TRAVELER_INVALID','TB_TRAVELER_EMAIL','email_confirmed_at','active_slots',"payload->'media'",'350000','TB_CONFLICT','TB_FILES_REMAIN','Already applied:']:
            self.assertIn(term,sql)
        self.assertLess(sql.index("if r <> 'admin' then raise exception 'TB_FORBIDDEN'"),sql.index("if op in ('link_traveler','invite')"))
        self.assertNotIn('drop table',sql.lower())
        self.assertEqual(sql.lower().count('grant '),1)
        self.assertIn('grant execute on function public.tb_action(text,jsonb) to authenticated;',sql.lower())
    def test_reject_invalid(self):
        with tempfile.TemporaryDirectory() as d:
            p=pathlib.Path(d)/'20261215000100_bad.sql';p.write_text('begin;\ncommit;\ncommit;');self.assertRaises(ValueError,m.migration_script,p)
    def test_checksum_changes(self):
        with tempfile.TemporaryDirectory() as d:
            p=pathlib.Path(d)/'20261215000100_test.sql';p.write_text('begin;\nselect 1;\ncommit;');a=m.migration_script(p);p.write_text('begin;\nselect 2;\ncommit;');self.assertNotEqual(a,m.migration_script(p))
if __name__=='__main__':unittest.main()
