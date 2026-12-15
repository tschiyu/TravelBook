"""Run from extracted release. Only copies known release files; never copies user config."""
from pathlib import Path
import subprocess,sys,shutil
ROOT=Path(__file__).resolve().parents[1]
DEFAULT=r'D:\_GitHub_Owner_WorkSpace\_TravelBook_Github'
TOP=['index.html','style.css','core.js','app.js','planner.js','tools.js','assistant.js','sync.js','media.js','cloud.js','cloud-ui.js','cloud-config.example.js','sw.js','manifest.webmanifest','.nojekyll','.gitignore','start.bat','start.sh','update.bat','README.md','CLOUD_V0.2.md','CLOUD_V0.3.md','CLOUD_V0.4.md','CLOUD_V0.5.md','CLOUD_V0.6.md','CLOUD_V0.7.md','CLOUD_V0.8.md','CLOUD_V0.9.md','DEPLOYMENT.md','.gitattributes','RELEASE_NOTE.md','TEST_REPORT.md']
FILES=['assets/icon-192.png', 'assets/icon-512.png', 'assets/jeju.svg', 'tests/browser_smoke.py', 'tests/cloud.test.js', 'tests/cloud_live.test.js', 'tests/core.test.js', 'tests/finance.test.js', 'tests/planner.test.js', 'tests/render.test.js', 'tests/test_migrate.py', 'tests/tools.test.js','tests/multitrip.test.js','tests/assistant.test.js','tests/sync.test.js','tests/media.test.js','tests/media_browser.py','supabase/migrations/20261215000400_media_v1.sql','supabase/migrations/20261215000300_sync_v1.sql','tests/schema1.json','supabase/migrations/20261215000200_schema_v2.sql', 'supabase/migrate_to_api_v1.sql', 'supabase/migrate_v0.2_to_v0.3.sql', 'supabase/migrate_v0.3_to_v0.4.sql', 'supabase/migrations/20261215000100_api_v1.sql', 'supabase/setup.sql', 'scripts/check-config.js', 'scripts/migrate.py', 'scripts/update.py', '.github/workflows/deploy.yml']
def release_paths():
    return [Path(x) for x in TOP+FILES]
def main():
    target=Path(sys.argv[1] if len(sys.argv)>1 else input(f'Git working directory [{DEFAULT}]: ').strip() or DEFAULT).resolve()
    if target==ROOT or not (target/'.git').exists(): print('Use a separate, existing Git working directory.');return 2
    def git(*args, capture=False):return subprocess.run(['git','--no-pager','-C',str(target),*args],check=True,text=True,capture_output=capture).stdout
    if git('status','--porcelain',capture=True).strip():print('Working tree not clean; commit or back up changes first.');return 2
    if git('branch','--show-current',capture=True).strip()!='main':print('Switch to main first.');return 2
    git('remote','-v');print('Target:',target)
    if input('Pull main and copy V0.9.0 release files? [y/N] ').lower()!='y':return 0
    git('pull','--ff-only','origin','main')
    paths=release_paths()
    for rel in paths:
        if not (ROOT/rel).is_file():raise RuntimeError('Missing release file: '+str(rel))
    for rel in paths:
        dst=target/rel
        if dst.is_symlink() or any(p.is_symlink() for p in dst.parents if p!=target.parent):raise RuntimeError('Refusing symlink: '+str(rel))
        dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/rel,dst)
    print('cloud-config.js preserved. If not present, create from cloud-config.example.js.')
    git('status','--short');git('diff','--stat')
    if input('Stage release files (not backups) and inspect staged changes? [y/N] ').lower()!='y':return 0
    git('add','--',*[str(p) for p in paths]);git('diff','--cached','--stat')
    if input('Commit V0.9.0 and push main? [y/N] ').lower()!='y':return 0
    if not git('diff','--cached','--name-only',capture=True).strip():print('No staged changes.');return 0
    git('commit','-m','Release TravelBook V0.9.0');git('push','origin','main');print('Push completed. Verify deployment: https://github.com/tschiyu/TravelBook/actions');return 0
if __name__=='__main__':
    try:sys.exit(main())
    except (OSError,RuntimeError,subprocess.CalledProcessError) as e:print('Update stopped:',e);sys.exit(1)
