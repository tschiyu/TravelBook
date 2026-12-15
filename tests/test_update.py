import pathlib, unittest, importlib.util
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('update', ROOT/'scripts/update.py');u=importlib.util.module_from_spec(spec);spec.loader.exec_module(u)
class UpdateTest(unittest.TestCase):
    def test_cleanup(self):
        tracked=['CLOUD_V0.2.md','supabase/setup.sql','scripts/__pycache__/migrate.cpython-313.pyc','cloud-config.js','.git/config','private-notes.md','supabase/migrations/20261215000100_api_v1.sql','tests/core.test.js','custom/__pycache__/x.pyc','CLOUD_V0.99.md']
        self.assertEqual(u.cleanup_paths(tracked),['CLOUD_V0.2.md','scripts/__pycache__/migrate.cpython-313.pyc','supabase/setup.sql'])
    def test_release_paths(self):
        paths=u.release_paths();self.assertEqual(len(paths),len(set(paths)));self.assertTrue(all((ROOT/p).is_file() for p in paths));self.assertFalse(set(u.OBSOLETE)&{p.as_posix() for p in paths});self.assertNotIn(pathlib.Path('cloud-config.js'),paths)
if __name__=='__main__':unittest.main()
