#!/usr/bin/env python3
"""Serve one built app plus the agenda test scripts on 127.0.0.1, and save what the tests post back.

  python3 -B deployment/tests/agenda_serve.py <built.html> <out-folder> [port]

The build is only read. It embeds real member records, so keep the out folder outside the repository.
"""
import http.server
import pathlib
import re
import sys
import urllib.parse

HERE = pathlib.Path(__file__).resolve().parent
APP = pathlib.Path(sys.argv[1]).expanduser()
OUT = pathlib.Path(sys.argv[2]).expanduser().resolve()
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8881
SCRIPTS = {'/agenda_golden.js', '/agenda_checks.js'}
assert HERE.parent.parent not in OUT.parents, 'the out folder must be outside the repository'
# clears this test origin (the recorder must start from the build's own data), then opens the app
RESET = b'''<!doctype html><title>reset</title><script>
localStorage.clear(); sessionStorage.clear();
indexedDB.databases().then(d => Promise.all(d.map(x => new Promise(done => {
  const q = indexedDB.deleteDatabase(x.name); q.onsuccess = q.onerror = q.onblocked = () => done();
})))).then(() => location.replace('/app.html'));
</script>'''


class Handler(http.server.BaseHTTPRequestHandler):
    def reply(self, code, body=b'', kind='text/plain'):
        self.send_response(code)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def local(self):
        return self.headers.get('Host', '') == '127.0.0.1:%d' % PORT

    def do_GET(self):
        path = urllib.parse.urlsplit(self.path).path
        if not self.local():
            return self.reply(403)
        if path == '/reset':
            return self.reply(200, RESET, 'text/html; charset=utf-8')
        if path == '/app.html':
            return self.reply(200, APP.read_bytes(), 'text/html; charset=utf-8')
        if path == '/probe.html' and (OUT / 'probe.js').is_file():
            # the app with a logger from the out folder run before anything else, to compare load order between builds
            return self.reply(200, APP.read_bytes().replace(b'<head>', b'<head><script>' + (OUT / 'probe.js').read_bytes() + b'</script>', 1),
                              'text/html; charset=utf-8')
        if path in SCRIPTS and (HERE / path[1:]).is_file():
            return self.reply(200, (HERE / path[1:]).read_bytes(), 'text/javascript; charset=utf-8')
        self.reply(404)

    def do_POST(self):
        url = urllib.parse.urlsplit(self.path)
        name = urllib.parse.parse_qs(url.query).get('name', [''])[0]
        origin = self.headers.get('Origin', '')
        if not self.local() or url.path != '/out' or origin != 'http://127.0.0.1:%d' % PORT \
                or not re.fullmatch(r'[\w.-]+(/[\w.-]+)?', name) or '..' in name:
            return self.reply(403)
        target = OUT / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(self.rfile.read(int(self.headers.get('Content-Length', 0))))
        self.reply(200, b'ok')

    def log_message(self, *args):
        pass


http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
