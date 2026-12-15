"""Run from extracted release. Only copies known release files; never copies user config."""
from pathlib import Path
import subprocess,sys,shutil
ROOT=Path(__file__).resolve().parents[1]
DEFAULT=r'D:\_GitHub_Owner_WorkSpace\_TravelBook_Github'
TOP=['index.html','style.css','core.js','app.js','planner.js','tools.js','assistant.js','sync.js','media.js','cloud.js','cloud-ui.js','cloud-config.example.js','sw.js','manifest.webmanifest','.nojekyll','.gitignore','start.bat','start.sh','update.bat','README.md','CLOUD.md','DEPLOYMENT.md','.gitattributes','RELEASE_NOTE.md','TEST_REPORT.md']
FILES=['tests/location_dm.test.js','tests/illustrated.test.js','tests/mapstudio.test.js','tests/booklet.test.js','tests/route_online.test.js','tests/roadbook.test.js','tests/release.test.js','tests/release_browser.py','assets/icon.svg','assets/icon-maskable-512.png','assets/apple-touch-icon.png','assets/icon-192.png', 'tests/currency.test.js','tests/test_update.py', 'assets/icon-512.png', 'assets/jeju.svg', 'tests/browser_smoke.py', 'tests/cloud.test.js', 'tests/cloud_live.test.js', 'tests/core.test.js', 'tests/finance.test.js', 'tests/planner.test.js', 'tests/render.test.js', 'tests/test_migrate.py', 'tests/tools.test.js','tests/multitrip.test.js','tests/assistant.test.js','tests/sync.test.js','tests/media.test.js','tests/media_browser.py','supabase/migrations/20261215000400_media_v1.sql','supabase/migrations/20261215000300_sync_v1.sql','tests/schema1.json','supabase/migrations/20261215000200_schema_v2.sql', 'supabase/migrations/20261215000100_api_v1.sql', 'scripts/check-config.js', 'scripts/migrate.py', 'scripts/update.py', '.github/workflows/deploy.yml']
OBSOLETE=['CLOUD_V0.2.md', 'CLOUD_V0.3.md', 'CLOUD_V0.4.md', 'CLOUD_V0.5.md', 'CLOUD_V0.6.md', 'CLOUD_V0.7.md', 'CLOUD_V0.8.md', 'CLOUD_V0.9.md', 'supabase/migrate_to_api_v1.sql', 'supabase/migrate_v0.2_to_v0.3.sql', 'supabase/migrate_v0.3_to_v0.4.sql', 'supabase/setup.sql']
def cleanup_paths(tracked):
    return sorted(p for p in tracked if p in OBSOLETE or (p.startswith(('scripts/__pycache__/','tests/__pycache__/')) and p.endswith('.pyc')))
def release_paths():
    return [Path(x) for x in TOP+FILES]
def main():
    target=Path(sys.argv[1] if len(sys.argv)>1 else input(f'Git working directory [{DEFAULT}]: ').strip() or DEFAULT).resolve()
    if target==ROOT or not (target/'.git').exists(): print('Use a separate, existing Git working directory.');return 2
    def git(*args, capture=False):return subprocess.run(['git','--no-pager','-C',str(target),*args],check=True,text=True,capture_output=capture).stdout
    if git('status','--porcelain',capture=True).strip():print('Working tree not clean; commit or back up changes first.');return 2
    if git('branch','--show-current',capture=True).strip()!='main':print('Switch to main first.');return 2
    git('remote','-v');print('Target:',target)
    if input('Pull main and copy V1.1.2 release files? [y/N] ').lower()!='y':return 0
    git('pull','--ff-only','origin','main')
    paths=release_paths()
    for rel in paths:
        if not (ROOT/rel).is_file():raise RuntimeError('Missing release file: '+str(rel))
    for rel in paths:
        if rel.as_posix().startswith("supabase/migrations/") and (target/rel).exists():
            original=subprocess.run(["git","-C",str(target),"show","HEAD:"+rel.as_posix()],capture_output=True,check=False)
            if original.returncode or original.stdout != (ROOT/rel).read_bytes():
                raise RuntimeError("Existing migration differs; review before updating: "+str(rel))
    for rel in paths:
        dst=target/rel
        if dst.is_symlink() or any(p.is_symlink() for p in dst.parents if p!=target.parent):raise RuntimeError('Refusing symlink: '+str(rel))
        dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/rel,dst)
    tracked=git('ls-files','-z',capture=True).split('\0')
    obsolete=cleanup_paths(tracked)
    if obsolete:
        print('Obsolete tracked files (only known legacy files):')
        for p in obsolete: print('  DELETE',p)
        if input('Remove these obsolete files from Git? [y/N] ').lower()!='y':
            print('Cleanup skipped; keeping old files.');obsolete=[]
        else: git('rm','--',*obsolete)
    unknown=sorted(set(tracked)-set(OBSOLETE)-{p.as_posix() for p in paths}-{'cloud-config.js',''}-set(obsolete))
    if unknown: print('Other tracked files retained (review manually):',', '.join(unknown))
    print('cloud-config.js preserved. If not present, create from cloud-config.example.js.')
    git('status','--short');git('diff','--stat')
    if input('Stage release files (not backups) and inspect staged changes? [y/N] ').lower()!='y':return 0
    git('add','--',*[str(p) for p in paths]);git('diff','--cached','--stat')
    if input('Commit V1.1.2 and push main? [y/N] ').lower()!='y':return 0
    if not git('diff','--cached','--name-only',capture=True).strip():print('No staged changes.');return 0
    git('commit','-m','Release TravelBook V1.1.2');git('push','origin','main');print('Push completed. Verify deployment: https://github.com/tschiyu/TravelBook/actions');return 0
if __name__=='__main__':
    try:sys.exit(main())
    except (OSError,RuntimeError,subprocess.CalledProcessError) as e:print('Update stopped:',e);sys.exit(1)
