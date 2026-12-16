"""Release gate: check that the bundled PDF identifies the current app version.
The actual visual review, links and content are separately verified at release time.
"""
import re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
version=re.search(r"\bconst\s+VERSION\s*=\s*['\"](\d+\.\d+\.\d+)['\"]",(root/'core.js').read_text(encoding='utf-8')).group(1)
path=root/'assets/TravelBook_User_Guide.pdf'
raw=path.read_bytes()
marker=f'/Title (TravelBook V{version} User Guide)'.encode('ascii')
if not raw.startswith(b'%PDF-') or marker not in raw or b'/Outlines' not in raw or b'/Subtype /Link' not in raw:
    raise SystemExit(f'User guide must be refreshed for V{version}, with chapter bookmarks and clickable contents.')
print(f'PASS: current V{version} PDF metadata, outline and link markers.')
