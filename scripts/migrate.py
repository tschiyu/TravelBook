"""TravelBook-only SQL ledger. Requires psql and SUPABASE_DB_URL; no CLI baseline repair.
Runs reviewed migration files once, in order. A failed SQL transaction never records success.
"""
from pathlib import Path
import hashlib, os, re, subprocess, sys
from urllib.parse import urlsplit, parse_qs, unquote
ROOT=Path(__file__).resolve().parents[1]
LOCK=7198105051

def migration_script(path):
    raw=path.read_bytes(); digest=hashlib.sha256(raw).hexdigest(); name=path.name
    if not re.fullmatch(r'\d{14}_[a-z0-9_]+\.sql',name): raise ValueError('Invalid migration filename')
    sql=raw.decode('utf-8'); body,n1=re.subn(r'(?im)^begin;\s*$', '',sql,count=1); body,n2=re.subn(r'(?im)^commit;\s*$', '',body,count=1)
    if n1!=1 or n2!=1: raise ValueError('Expected one outer BEGIN/COMMIT in '+name)
    # Migration files are reviewed SQL; transaction control and psql commands inside body are prohibited.
    if re.search(r'(?im)^\s*(?:begin;|commit;|rollback;|\\)',body): raise ValueError('Nested transaction or psql command: '+name)
    return f"""BEGIN;
SELECT pg_advisory_xact_lock({LOCK});
CREATE SCHEMA IF NOT EXISTS travelbook_meta;
REVOKE ALL ON SCHEMA travelbook_meta FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS travelbook_meta.applied_migrations (name text PRIMARY KEY, sha256 text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now());
REVOKE ALL ON travelbook_meta.applied_migrations FROM PUBLIC, anon, authenticated;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM travelbook_meta.applied_migrations WHERE name='{name}' AND sha256<>'{digest}') THEN RAISE EXCEPTION 'TravelBook migration checksum mismatch'; END IF; END $$;
SELECT EXISTS(SELECT 1 FROM travelbook_meta.applied_migrations WHERE name='{name}') AS applied \\gset
\\if :applied
\\echo Already applied: {name}
\\else
{body}
INSERT INTO travelbook_meta.applied_migrations(name,sha256) VALUES('{name}','{digest}');
\\echo Applied: {name}
\\endif
COMMIT;
"""

def main():
    url=os.environ.get('SUPABASE_DB_URL','')
    if not url: print('Missing SUPABASE_DB_URL (GitHub Actions secret).');return 2
    if not url.startswith(('postgresql://','postgres://')): print('Expected PostgreSQL session connection URI.');return 2
    # Guard against migrating a different project from the one published in the app.
    config=(ROOT/'cloud-config.js').read_text(encoding='utf-8')
    ref=re.search(r"https://([a-z0-9-]+)\.supabase\.co",config)
    u=urlsplit(url)
    expected=ref.group(1) if ref else None
    pooler=bool(expected and (u.hostname or '').endswith('.pooler.supabase.com') and unquote(u.username or '')=='postgres.'+expected)
    direct=bool(expected and u.hostname=='db.'+expected+'.supabase.co' and unquote(u.username or '')=='postgres')
    if not (pooler or direct) or u.port not in (None,5432) or u.path!='/postgres' or any(v not in ('require','verify-ca','verify-full') for v in parse_qs(u.query).get('sslmode',[])):
        print('DB URI must match cloud-config.js project, use session port 5432, database postgres, and TLS.');return 2
    files=sorted((ROOT/'supabase/migrations').glob('*.sql'))
    if not files: print('No migrations found; refusing deployment.');return 2
    # Generate all scripts before connecting. Stop on first error. No destructive reset or repair.
    scripts=[migration_script(f) for f in files]
    env={**os.environ,'PGCONNECT_TIMEOUT':'15','PGSSLMODE':'require'}
    for f,script in zip(files,scripts):
        print('Checking '+f.name,flush=True)
        try: result=subprocess.run(['psql','-X','-q','-v','ON_ERROR_STOP=1','--dbname',url],input=script,text=True,env=env)
        except FileNotFoundError: print('psql not installed.');return 2
        if result.returncode: print('Migration failed; Pages deployment stopped.');return 1
    return 0
if __name__=='__main__':sys.exit(main())
