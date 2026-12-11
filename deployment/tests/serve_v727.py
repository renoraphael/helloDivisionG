#!/usr/bin/env python3
"""Serve one v727 Community build on loopback with the synthetic backend."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from test_env import TEST_REF, URL, load_local


def configure_html(html, config):
    if config.get('project_ref') != TEST_REF:
        raise ValueError('Preview requires the configured synthetic project.')
    key = config.get('publishable_key', '')
    if not re.fullmatch(r'sb_publishable_[A-Za-z0-9_-]+', key):
        raise ValueError('Preview requires a test publishable key.')
    if '<script id="hdg-release">window.__HDG_APP_RELEASE__="v727-community";</script>' not in html:
        raise ValueError('Preview requires the v727 Community build.')
    start_tag = '<script id="hdg-cloud-adapter">'
    start = html.index(start_tag) + len(start_tag)
    end = html.index('</script>', start)
    adapter, count = re.subn(
        r'''const CONFIG=\{url:['"]https://[a-z0-9]+\.supabase\.co['"],key:['"][A-Za-z0-9_.-]+['"]\};''',
        lambda _: 'const CONFIG=' + json.dumps({'url': URL, 'key': key}) + ';',
        html[start:end],
    )
    if count != 1:
        raise ValueError('Unexpected v727 cloud configuration.')
    return (html[:start] + adapter + html[end:]).encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('app', type=Path)
    parser.add_argument('--port', type=int, default=8727)
    args = parser.parse_args()
    page = configure_html(args.app.read_text(), load_local())
    route = '/v727-community.html'

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if urlsplit(self.path).path != route:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(page)))
            self.end_headers()
            self.wfile.write(page)

    with ThreadingHTTPServer(('127.0.0.1', args.port), Handler) as server:
        print(f'Open http://127.0.0.1:{server.server_port}{route} (synthetic TEST; Ctrl+C to stop)', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
