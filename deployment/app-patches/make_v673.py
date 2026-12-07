"""Build HelloDivisionG_v673.html from v672. The offline app is unchanged apart from its version: v673 is the release
in which the hosted apps show every member's speeches across clubs (deployment/speech-records.js, schema 027)."""
import sys, hashlib
src, out, want = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(src, encoding='utf-8').read()
assert hashlib.sha256(s.encode()).hexdigest() == want, 'unexpected v672 file'
assert s.count('<title>Hello Division G! v672</title>') == 1
s = s.replace('<title>Hello Division G! v672</title>', '<title>Hello Division G! v673</title>')
open(out, 'w', encoding='utf-8').write(s)
print('v673 written', hashlib.sha256(s.encode()).hexdigest())
