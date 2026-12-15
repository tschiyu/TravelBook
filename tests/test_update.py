import pathlib, unittest, importlib.util, subprocess, tempfile, sys, contextlib, io
from unittest.mock import patch
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('update', ROOT/'scripts/update.py');u=importlib.util.module_from_spec(spec);spec.loader.exec_module(u)
class UpdateTest(unittest.TestCase):
    def test_cleanup(self):
        tracked=['CLOUD_V0.2.md','supabase/setup.sql','scripts/__pycache__/migrate.cpython-313.pyc','cloud-config.js','.git/config','private-notes.md','supabase/migrations/20261215000100_api_v1.sql','tests/core.test.js','custom/__pycache__/x.pyc','CLOUD_V0.99.md']
        self.assertEqual(u.cleanup_paths(tracked),['CLOUD_V0.2.md','scripts/__pycache__/migrate.cpython-313.pyc','supabase/setup.sql'])
    def test_release_paths(self):
        paths=u.release_paths();self.assertEqual(len(paths),len(set(paths)));self.assertTrue(all((ROOT/p).is_file() for p in paths));self.assertFalse(set(u.OBSOLETE)&{p.as_posix() for p in paths});self.assertNotIn(pathlib.Path('cloud-config.js'),paths)

class SyncIntegrationTest(unittest.TestCase):
    def git(self,path,*args):
        return subprocess.run(['git','-C',str(path),*args],check=True,capture_output=True,encoding="utf-8").stdout.strip()
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        base=pathlib.Path(self.temp.name);self.remote=base/'remote.git';self.a=base/'a';self.b=base/'b'
        self.remote.mkdir();self.git(self.remote,'init','--bare','--initial-branch=main')
        self.a.mkdir();self.git(self.a,'init','--initial-branch=main');self.identity(self.a)
        (self.a/'core.js').write_text("const VERSION='1.1.3';\n// 濟州島 ₩ € 🇰🇷\n",encoding='utf-8');(self.a/'cloud-config.js').write_text('existing config\n');(self.a/'CLOUD_V0.2.md').write_text('legacy\n');(self.a/'custom.md').write_text('keep\n');(self.a/'public-config.js').write_text('old key placeholder\n');(self.a/'scripts').mkdir();(self.a/'scripts/public-config.js').write_text('old generator\n')
        self.git(self.a,'add','.');self.git(self.a,'commit','-m','baseline');self.git(self.a,'remote','add','origin',str(self.remote));self.git(self.a,'push','-u','origin','main')
        self.git(base,'clone',str(self.remote),str(self.b));self.identity(self.b)
    def identity(self,path):
        self.git(path,'config','user.name','Test');self.git(path,'config','user.email','test@example.invalid');self.git(path,'config','commit.gpgsign','false');self.git(path,'config','core.autocrlf','false')
    def commit(self,path,name='extra.txt',text='remote update\n',push=False):
        (path/name).write_text(text,encoding='utf-8');self.git(path,'add','--',name);self.git(path,'commit','-m','other edit')
        if push:self.git(path,'push','origin','main')
    def invoke(self,answers,callback=None,sync_only=False):
        def reply(prompt):
            if callback:callback(prompt)
            return next(answers)
        args=['update.py',str(self.b)]+(['--sync-only'] if sync_only else [])
        with patch.object(sys,'argv',args),patch('builtins.input',side_effect=reply),contextlib.redirect_stdout(io.StringIO()):return u.main()
    def test_fast_forward_sync_only(self):
        self.commit(self.a,push=True)
        self.assertEqual(self.invoke(iter(['y']),sync_only=True),0)
        self.assertEqual(self.git(self.b,'rev-parse','HEAD'),self.git(self.a,'rev-parse','HEAD'))
        self.assertTrue((self.b/'extra.txt').exists());self.assertFalse((self.b/'app.js').exists())
    def test_dirty_stops(self):
        (self.b/'custom.md').write_text('local work');self.commit(self.a,push=True)
        with self.assertRaisesRegex(u.UpdateError,'not clean'):self.invoke(iter(['y']),sync_only=True)
        self.assertEqual((self.b/'custom.md').read_text(),'local work')
    def test_ahead_stops(self):
        self.commit(self.b)
        with self.assertRaisesRegex(u.UpdateError,'ahead of or diverged'):self.invoke(iter(['y']),sync_only=True)
        self.assertTrue((self.b/'extra.txt').exists())
    def test_diverged_stops(self):
        self.commit(self.b,'local.txt');self.commit(self.a,push=True)
        with self.assertRaisesRegex(u.UpdateError,'ahead of or diverged'):self.invoke(iter(['y']),sync_only=True)
    def test_stale_zip_stops_after_sync(self):
        self.commit(self.a,'core.js',"const VERSION='99.0.0';\n",push=True)
        with self.assertRaisesRegex(u.UpdateError,'not newer'):self.invoke(iter(['y']))
        self.assertFalse((self.b/'app.js').exists());self.assertIn('99.0.0',(self.b/'core.js').read_text(encoding='utf-8'))
    def test_same_version_stops(self):
        self.commit(self.a,'core.js',f"const VERSION='{u.VERSION}';\n",push=True)
        with self.assertRaisesRegex(u.UpdateError,'not newer'):self.invoke(iter(['y']))
    def test_release_after_sync_preserves_custom_and_config(self):
        self.commit(self.a,push=True)
        self.assertEqual(self.invoke(iter(['y'])),0)
        self.assertEqual(self.git(self.b,'rev-parse','HEAD'),self.git(self.remote,'rev-parse','main'))
        self.assertEqual((self.b/'cloud-config.js').read_text(),'existing config\n');self.assertTrue((self.b/'custom.md').exists());self.assertTrue((self.b/'extra.txt').exists());self.assertFalse((self.b/'CLOUD_V0.2.md').exists());self.assertFalse((self.b/'public-config.js').exists());self.assertFalse((self.b/'scripts/public-config.js').exists());self.assertFalse(self.git(self.b,'status','--porcelain'))
    def test_concurrent_remote_update_stops_before_commit(self):
        before=self.git(self.b,'rev-parse','HEAD')
        original=u.ensure_remote
        def change(repo,base):
            if self.git(self.b,'diff','--cached','--name-only'):self.commit(self.a,push=True)
            return original(repo,base)
        with patch.object(u,'ensure_remote',change):
            with self.assertRaisesRegex(u.UpdateError,'changed since synchronization'):self.invoke(iter(['y']))
        self.assertEqual(self.git(self.b,'rev-parse','HEAD'),before);self.assertTrue(self.git(self.b,'diff','--cached','--name-only'));self.assertNotEqual(self.git(self.remote,'rev-parse','main'),before)
    def test_remote_change_before_copy(self):
        original=u.preflight
        def change(repo,paths,base):
            tracked=original(repo,paths,base);self.commit(self.a,push=True);return tracked
        with patch.object(u,'preflight',change):
            with self.assertRaisesRegex(u.UpdateError,'changed'):self.invoke(iter(['y']))
        self.assertFalse((self.b/'app.js').exists())
    def test_cancel_single_confirmation(self):
        before=self.git(self.b,'rev-parse','HEAD');self.commit(self.a,push=True)
        self.assertEqual(self.invoke(iter(['n'])),0)
        self.assertEqual(self.git(self.b,'rev-parse','HEAD'),before)
        self.assertFalse((self.b/'app.js').exists())
    def test_untracked_collision(self):
        (self.b/'untracked.txt').write_text('work')
        with self.assertRaisesRegex(u.UpdateError,'not clean'):self.invoke(iter(['y']),sync_only=True)
    def test_hidden_index_flags(self):
        self.git(self.b,'update-index','--assume-unchanged','custom.md')
        with self.assertRaisesRegex(u.UpdateError,'Hidden/skip-worktree'):self.invoke(iter(['y']),sync_only=True)
    def test_concurrent_update_after_final_check_nonforce_push_rejects(self):
        original=u.Repository.git
        def intercept(repo,*args,**kwargs):
            if 'push' in args:self.commit(self.a,push=True)
            return original(repo,*args,**kwargs)
        with patch.object(u.Repository,'git',intercept):
            with self.assertRaises(subprocess.CalledProcessError):self.invoke(iter(['y']))
        self.assertNotEqual(self.git(self.b,'rev-parse','HEAD'),self.git(self.remote,'rev-parse','main'))
        self.assertIn(u.VERSION,(self.b/'core.js').read_text(encoding='utf-8'));self.assertIn('1.1.3',(self.a/'core.js').read_text(encoding='utf-8'))
        self.assertEqual(self.git(self.a,'rev-parse','HEAD'),self.git(self.remote,'rev-parse','main'))
    def test_cp950_default_full_release(self):
        # Simulate the Windows text-mode subprocess default; actual Git outputs UTF-8.
        raw=subprocess.run(['git','-C',str(self.b),'show','HEAD:core.js'],check=True,capture_output=True).stdout
        with self.assertRaises(UnicodeDecodeError):raw.decode('cp950')
        with patch.object(subprocess,'_text_encoding',return_value='cp950'):
            self.assertEqual(self.invoke(iter(['y'])),0)
        self.assertEqual(self.git(self.b,'rev-parse','HEAD'),self.git(self.remote,'rev-parse','main'))
        self.assertEqual((self.b/'cloud-config.js').read_text(),'existing config\n')
    def test_unicode_git_path(self):
        name='旅遊資料-₩-é.txt'
        self.commit(self.a,name,'private-independent content\n',push=True)
        with patch.object(subprocess,'_text_encoding',return_value='cp950'):
            self.assertEqual(self.invoke(iter(['y']),sync_only=True),0)
            self.assertIn(name,u.Repository(self.b).git('ls-files','-z').split('\0'))
        self.assertTrue((self.b/name).exists())
    def test_invalid_git_bytes_fail_closed(self):
        repo=u.Repository(self.b)
        with patch.object(subprocess,'run',return_value=subprocess.CompletedProcess([],0,b'\xff',b'')):
            with self.assertRaisesRegex(u.UpdateError,'Cannot decode Git output'):
                repo.git('show','HEAD:core.js')
        with self.assertRaisesRegex(u.UpdateError,'missing Git text output'):u.version(None)
    def test_ignored_release_collision_stops(self):
        (self.b/'.git/info/exclude').write_text('app.js\n');(self.b/'app.js').write_text('ignored personal work')
        with self.assertRaisesRegex(u.UpdateError,'collides'):self.invoke(iter(['y']))
        self.assertEqual((self.b/'app.js').read_text(),'ignored personal work')
if __name__=='__main__':unittest.main()
