"""Run from extracted release. Only copies known release files; never copies user config."""
from pathlib import Path
import argparse, re, subprocess, sys, shutil
from urllib.parse import urlsplit
VERSION="4.4.0"
ROOT=Path(__file__).resolve().parents[1]
DEFAULT=r'D:\_GitHub_Owner_WorkSpace\_TravelBook_Github'
TOP=['geocoding-config.example.json','atlas.js','MAP_SOURCES.md','poster.js','index.html','style.css','core.js','app.js','planner.js','tools.js','travelbook-print.js','assistant.js','sync.js','media.js','cloud.js','cloud-ui.js','cloud-config.example.js','sw.js','manifest.webmanifest','.nojekyll','.gitignore','start.bat','start.sh','update.bat','README.md','CLOUD.md','DEPLOYMENT.md','.gitattributes','RELEASE_NOTE.md','TEST_REPORT.md']
FILES=['scripts/nominatim_proxy.py','tests/test_nominatim_proxy.py','tests/v440.test.js','tests/v440_browser.py','tests/v430.test.js','tests/v430_browser.py','tests/v420.test.js','tests/v420_browser.py','docs/TravelBook_V4.0.0_Preview.png','assets/companion.webp','assets/jeju-journal.webp','tests/v410.test.js','tests/v410_browser.py','tests/v400.test.js','tests/v400_browser.py','tests/v400_upgrade.py','tests/v300.test.js','tests/v300_browser.py','supabase/migrations/20261216000100_traveler_links.sql','tests/v210.test.js','assets/coast.js','assets/motifs.webp','assets/landmarks.webp','assets/scenes.webp','scripts/build-coast.py','scripts/print-samples.cjs','tests/atlas.test.js','assets/island.webp','assets/vignettes.webp','assets/travel.webp','assets/Caveat.ttf','assets/Caveat-OFL.txt','tests/poster.test.js','tests/poster_browser.py','tests/v170.test.js','tests/v170_browser.py','scripts/check-guide.py','scripts/generate-guide.py','tests/v160.test.js','tests/v160_browser.py','tests/demo_prep.test.js','tests/demo_prep_browser.py','DEMO_SOURCES.md','tests/smart_route_browser.py','assets/TravelBook_User_Guide.pdf','tests/daily_flow.test.js','tests/daily_flow_browser.py','tests/appearance_weather_browser.py','tests/prep_search.test.js','tests/prep_search_browser.py','tests/expense_browser.py','tests/photon.test.js','tests/photon_browser.py','tests/demo_browser.py','tests/quickplanner.test.js','tests/v121.test.js','supabase/migrations/20261215000600_disable_paid_dm.sql','supabase/migrations/20261215000500_dm_quota.sql','tests/location_dm.test.js','tests/illustrated.test.js','tests/mapstudio.test.js','tests/booklet.test.js','tests/route_online.test.js','tests/roadbook.test.js','tests/release.test.js','tests/release_browser.py','assets/icon.svg','assets/icon-maskable-512.png','assets/apple-touch-icon.png','assets/icon-192.png', 'tests/currency.test.js','tests/test_update.py', 'assets/icon-512.png', 'assets/jeju.svg', 'tests/browser_smoke.py', 'tests/cloud.test.js', 'tests/cloud_live.test.js', 'tests/core.test.js', 'tests/finance.test.js', 'tests/planner.test.js', 'tests/render.test.js', 'tests/test_migrate.py', 'tests/tools.test.js','tests/multitrip.test.js','tests/assistant.test.js','tests/sync.test.js','tests/media.test.js','tests/media_browser.py','supabase/migrations/20261215000400_media_v1.sql','supabase/migrations/20261215000300_sync_v1.sql','tests/schema1.json','supabase/migrations/20261215000200_schema_v2.sql', 'supabase/migrations/20261215000100_api_v1.sql', 'scripts/check-config.js', 'scripts/migrate.py', 'scripts/update.py', '.github/workflows/deploy.yml']
OBSOLETE=['public-config.js','scripts/public-config.js','supabase/config.toml','supabase/functions/travelbook-dm/index.ts','tests/v120.test.js','CLOUD_V0.2.md', 'CLOUD_V0.3.md', 'CLOUD_V0.4.md', 'CLOUD_V0.5.md', 'CLOUD_V0.6.md', 'CLOUD_V0.7.md', 'CLOUD_V0.8.md', 'CLOUD_V0.9.md', 'supabase/migrate_to_api_v1.sql', 'supabase/migrate_v0.2_to_v0.3.sql', 'supabase/migrate_v0.3_to_v0.4.sql', 'supabase/setup.sql']
def cleanup_paths(tracked):
    return sorted(p for p in tracked if p in OBSOLETE or (p.startswith(('scripts/__pycache__/','tests/__pycache__/')) and p.endswith('.pyc')))
def release_paths():
    return [Path(x) for x in TOP+FILES]
class UpdateError(RuntimeError):
    pass

class Repository:
    def __init__(self, path):
        self.path=path.resolve()
        if Path(self.git('rev-parse','--show-toplevel').strip()).resolve()!=self.path:
            raise UpdateError('Select the root of the Git working directory.')
        self.remote=self.git('remote','get-url','--all','origin').splitlines()
        push=self.git('remote','get-url','--push','--all','origin').splitlines()
        if len(self.remote)!=1 or self.remote!=push:
            raise UpdateError('origin must have one identical fetch/push URL; review Git configuration.')
    def git(self,*args,capture=True):
        # Git emits UTF-8 repository text. Capture bytes to avoid the Windows
        # locale-dependent subprocess reader (CP950 on Traditional Chinese PCs).
        result=subprocess.run(['git','--no-pager','-C',str(self.path),*args],check=True,capture_output=capture)
        if not capture:return ''
        try:
            return result.stdout.decode('utf-8',errors='strict')
        except (UnicodeDecodeError,AttributeError) as exc:
            # Fail closed: never use lossy text to verify paths, refs or versions.
            raise UpdateError('Cannot decode Git output as UTF-8 ('+args[0]+'). Update stopped; inspect repository encoding.') from exc
    def head(self):
        return self.git('rev-parse','HEAD').strip()
    def remote_head(self):
        lines=self.git('ls-remote','--exit-code','origin','refs/heads/main').splitlines()
        if len(lines)!=1 or len(lines[0].split())!=2 or lines[0].split()[1]!='refs/heads/main':
            raise UpdateError('Cannot verify the live origin/main reference.')
        return lines[0].split()[0]
    def fetch(self):
        # '+' updates only the remote-tracking reference, never the local branch.
        self.git('fetch','--no-tags','origin','+refs/heads/main:refs/remotes/origin/main',capture=False)
        sha=self.git('rev-parse','refs/remotes/origin/main').strip()
        if self.remote_head()!=sha:
            raise UpdateError('GitHub main changed during fetch; run again.')
        return sha
    def check_branch(self):
        if self.git('branch','--show-current').strip()!='main':
            raise UpdateError('Switch to main first (detached HEAD is not supported).')
        for name in ('MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-merge','rebase-apply','sequencer','BISECT_START'):
            path=Path(self.git('rev-parse','--git-path',name).strip())
            if not path.is_absolute():path=self.path/path
            if path.exists():raise UpdateError('Git operation in progress: '+name)
        if any(x and (x[0]=='S' or x[0].islower()) for x in self.git('ls-files','-v','-z').split('\0')):
            raise UpdateError('Hidden/skip-worktree tracked files detected; disable sparse checkout or hidden index flags first.')
    def status(self):
        return self.git('status','--porcelain=v1','--untracked-files=all','--ignore-submodules=none')
    def clean(self):
        self.check_branch()
        if self.status().strip():
            raise UpdateError('Working tree not clean (including untracked files). Back up or resolve changes before continuing.')
    def equal(self,sha):
        self.clean()
        if self.head()!=sha or self.remote_head()!=sha:
            raise UpdateError('Local HEAD or live origin/main changed; no release files will be copied.')
    def sync(self):
        self.clean()
        sha=self.fetch()
        self.clean()
        local=self.head()
        if local!=sha:
            result=subprocess.run(['git','-C',str(self.path),'merge-base','--is-ancestor',local,sha])
            if result.returncode!=0:
                raise UpdateError('Local main is ahead of or diverged from GitHub. No automatic reset, rebase, stash or push. Review commits first.')
            # --no-overwrite-ignore prevents the merge silently replacing ignored files.
            self.git('merge','--ff-only','--no-overwrite-ignore',sha,capture=False)
        self.equal(sha)
        print('[PASS] Local HEAD = GitHub origin/main = '+sha)
        print('[PASS] Working tree clean; synchronized tracked content.')
        return sha

def version(text):
    if not isinstance(text,str):raise UpdateError('Cannot read app version: missing Git text output.')
    m=re.search(r"\bconst\s+VERSION\s*=\s*['\"](\d+)\.(\d+)\.(\d+)['\"]",text)
    if not m:raise UpdateError('Cannot identify app version in core.js. Sync-only remains available.')
    return tuple(map(int,m.groups()))

def visible_remote(url):
    # Do not print credentials embedded in HTTPS remotes.
    if '://' in url:
        p=urlsplit(url)
        return f'{p.scheme}://{p.hostname or ""}{p.path}'
    return url

def preflight(repo,paths,base):
    managed={p.as_posix() for p in paths}
    tracked=set(repo.git('ls-files','-z').split('\0'))-{''}
    if any(p.startswith('supabase/migrations/') and p not in managed for p in tracked):
        raise UpdateError('GitHub contains additional migrations not in this ZIP. Obtain the latest release.')
    remote_version=version(repo.git('show',base+':core.js'))
    release_version=version((ROOT/'core.js').read_text(encoding='utf-8'))
    if release_version!=tuple(map(int,VERSION.split('.'))):raise UpdateError('ZIP version mismatch.')
    if release_version<=remote_version:
        raise UpdateError('ZIP version is not newer than GitHub ('+'.'.join(map(str,remote_version))+'). Use sync-only or obtain a newer ZIP.')
    for rel in paths:
        src=ROOT/rel;dst=repo.path/rel;name=rel.as_posix()
        if not src.is_file() or src.is_symlink():raise UpdateError('Missing/unsafe release file: '+name)
        if dst.is_symlink() or any(p.is_symlink() for p in dst.parents if p!=repo.path.parent):
            raise UpdateError('Refusing symlink: '+name)
        if dst.exists() and (name not in tracked or not dst.is_file()):
            raise UpdateError('Untracked/ignored file or directory collides with release: '+name)
        if name.startswith('supabase/migrations/') and name in tracked:
            old=subprocess.run(['git','-C',str(repo.path),'show',base+':'+name],capture_output=True,check=True).stdout
            if old!=src.read_bytes():raise UpdateError('Existing migration differs: '+name)
    return tracked

def ensure_remote(repo,base):
    if repo.remote_head()!=base:
        raise UpdateError('GitHub main changed since synchronization. Stop; local changes are retained. Review and reconcile on the latest main.')

def main():
    parser=argparse.ArgumentParser(description='TravelBook safe sync / release updater')
    parser.add_argument('target',nargs='?')
    parser.add_argument('--sync-only',action='store_true',help='Fetch and fast-forward only; never copy, commit or push')
    args=parser.parse_args()
    target=Path(args.target or input(f'Git working directory [{DEFAULT}]: ').strip().strip('"') or DEFAULT).resolve()
    if not (target/'.git').exists():raise UpdateError('Use an existing Git working directory.')
    repo=Repository(target)
    print('Target:',target,'\nOrigin:',visible_remote(repo.remote[0]))
    sync_only=args.sync_only
    if target==ROOT and not sync_only:raise UpdateError('Extract the ZIP into a separate directory before release mode.')
    print('Plan:', 'Sync only' if sync_only else 'Sync -> verify -> copy -> clean known obsolete files -> commit -> push -> verify')
    print('No force push, reset, stash or deletion of custom files. Any failed check stops.')
    if input('Execute all steps? [y/N] ').strip().lower()!='y':return 0
    base=repo.sync()
    if sync_only:
        print('Sync only completed. No release files copied, committed or pushed.');return 0
    print('[STEP] Verify release version, file list and migrations')
    paths=release_paths()
    tracked=preflight(repo,paths,base)
    if subprocess.run([sys.executable,str(ROOT/'scripts/check-guide.py')],cwd=ROOT).returncode:
        raise UpdateError('User guide is missing or stale; release stopped before copy.')
    print('Release:',VERSION,'| Remote base:',base)
    repo.equal(base)
    print('[STEP] Copy verified release files')
    for rel in paths:
        dst=target/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/rel,dst)
    obsolete=cleanup_paths(tracked)
    if obsolete:
        print('Obsolete tracked files:');print('\n'.join('  DELETE '+p for p in obsolete))
        repo.git('rm','--',*obsolete,capture=False)
    unknown=sorted(tracked-set(OBSOLETE)-{p.as_posix() for p in paths}-{'cloud-config.js','geocoding-config.json'}-set(obsolete))
    if unknown:print('Other tracked files retained:',', '.join(unknown))
    print('cloud-config.js and geocoding-config.json preserved after sync (not overwritten by ZIP).')
    repo.git('status','--short',capture=False);repo.git('diff','--stat',capture=False)
    ensure_remote(repo,base)
    print('[STEP] Stage only release files and known obsolete deletions')
    repo.git('add','--',*[p.as_posix() for p in paths],capture=False)
    repo.git('diff','--cached','--stat',capture=False)
    repo.check_branch()
    if repo.head()!=base:raise UpdateError('Local HEAD changed during update.')
    allowed={p.as_posix() for p in paths}|set(obsolete)
    staged=set(repo.git('diff','--cached','--name-only','-z').split('\0'))-{''}
    if not staged<=allowed or repo.git('diff','--name-only','-z').strip('\0') or repo.git('ls-files','--others','--exclude-standard','-z').strip('\0'):
        raise UpdateError('Unexpected staged, unstaged or untracked files; inspect working tree.')
    if not staged:print('No staged changes.');return 0
    ensure_remote(repo,base)
    print('[STEP] Commit release')
    repo.git('commit','-m',f'Release TravelBook V{VERSION}',capture=False)
    commit=repo.head()
    if repo.git('rev-parse','HEAD^').strip()!=base:raise UpdateError('Unexpected commit parent; push stopped.')
    repo.clean();ensure_remote(repo,base)
    # Normal non-force push is the final defense against a concurrent forward update.
    print('[STEP] Push without force')
    repo.git('-c','push.followTags=false','push','origin',commit+':refs/heads/main',capture=False)
    final=repo.fetch()
    if final!=commit:raise UpdateError('Push returned success but GitHub main changed again; synchronize/review before another release.')
    repo.equal(commit)
    print('[PASS] Local HEAD and GitHub main match after push:',commit)
    print('Push completed. Verify deployment: https://github.com/tschiyu/TravelBook/actions');return 0

if __name__=='__main__':
    try:sys.exit(main())
    except (OSError,RuntimeError,subprocess.CalledProcessError) as e:
        print('Update stopped:',e)
        if isinstance(e,subprocess.CalledProcessError) and e.stderr:
            msg=e.stderr.decode('utf-8',errors='replace') if isinstance(e.stderr,bytes) else e.stderr
            print(msg.strip())
        sys.exit(1)
