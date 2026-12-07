"""Refresh the single aggregate-only file on the public DCP feed branch."""
import base64
import json
import subprocess
from dcp_report import URL, parse

REPO = 'renoraphael/helloDivisionG'
FILE = f'repos/{REPO}/contents/docs/dcp-report.json'
BRANCH = 'dcp-feed'


def run(*args, payload=None):
    return subprocess.run(args, input=payload, text=True, capture_output=True,
                          check=True, timeout=90).stdout


def refresh():
    page = run('curl', '--fail', '--silent', '--show-error', '--location', '--max-time', '60', URL)
    report = parse(page)
    file = json.loads(run('gh', 'api', FILE+'?ref='+BRANCH))
    previous = json.loads(base64.b64decode(file['content']))
    if report['date'] < previous['date'] or previous['clubs'].keys() - report['clubs'].keys():
        raise ValueError('Older or incomplete coverage; kept previous report')
    if previous != report:
        data = (json.dumps(report, indent=2, sort_keys=True)+'\n').encode()
        body = dict(message='Refresh public Division G club figures', branch=BRANCH,
                    sha=file['sha'], content=base64.b64encode(data).decode())
        run('gh', 'api', '--method', 'PUT', FILE, '--input', '-', payload=json.dumps(body))
    actual = json.loads(run('gh', 'api', FILE+'?ref='+BRANCH))
    assert json.loads(base64.b64decode(actual['content'])) == report
    print(report['date'], len(report['clubs']), 'clubs verified')


if __name__ == '__main__':
    refresh()
