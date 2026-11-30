#!/usr/bin/env python3
"""WhatsApp parser tests: serve the saved rosters next to an app file and print the page to open.

The page runs every roster in deployment/tests/whatsapp/rosters through the app's real parser
(agendaMeetingFromWhatsApp with all its layers) and compares the fields in cases.json.
A FAILED row means a format that used to work broke: fix it before releasing.

Usage: python3 deployment/tests/whatsapp_parser.py ~/Downloads/HelloDivisionG_v669.html [--port 8790]
Then open the printed address in any browser. window.__parserResults holds the results for automation.
The rosters use made-up names only (project/DISTRICT_PLAN.md rule 8). The app file is copied to a
temporary folder and never into the repository.
"""
import argparse, functools, http.server, shutil, tempfile
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument('app', type=Path, help='offline app file (HelloDivisionG_vNNN.html)')
parser.add_argument('--port', type=int, default=8790)
args = parser.parse_args()
here = Path(__file__).resolve().parent / 'whatsapp'
if not args.app.is_file():
    parser.error(f'No app file at {args.app}')
work = Path(tempfile.mkdtemp(prefix='hdg-parser-'))
for name in ('run.html', 'cases.json'):
    shutil.copy(here / name, work / name)
shutil.copytree(here / 'rosters', work / 'rosters')
shutil.copy(args.app, work / 'app.html')
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(work))
print(f'Open http://127.0.0.1:{args.port}/run.html  (app: {args.app.name}; Ctrl+C to stop)')
try:
    http.server.ThreadingHTTPServer(('127.0.0.1', args.port), handler).serve_forever()
except KeyboardInterrupt:
    pass
finally:
    shutil.rmtree(work, ignore_errors=True)
