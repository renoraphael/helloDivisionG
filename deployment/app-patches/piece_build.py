#!/usr/bin/env python3
"""Sign-in speed stage 3 / database plan stage 6 (owner, 31 Dec 2026): publish the leader app in pieces.

    python3 -I deployment/app-patches/piece_build.py <store-dir> [<previous-manifest.json>]

Run after speed_build.py, on the same <store-dir>. It reads the one vNNN-community.html there and writes:
  vNNN-community.manifest.json   the list of pieces in order, each with its sha256 and sizes, plus the sha256 of the
                                 whole file. Fetched on every sign-in (leader-only policy per release, like the app file).
  chunks/c-<sha16>.txt.gz        the pieces, gzip -9 with no time stamp, named by the sha256 of their text. Pieces that
                                 did not change keep their name, so browsers that already hold them reuse them.
  chunks-new.txt                 the pieces not in <previous-manifest.json> (all pieces when none is given): upload only
                                 these. One permanent leader-only policy covers every piece (storage-policy-chunks.sql).

Joining the pieces in order gives back the app file byte for byte (checked below). The app file itself is not changed,
and the whole file and its .gz are still uploaded: the website falls back to them if anything about the pieces is wrong.

How the file is cut: after every </script> and </style>, and after any line of 8+ characters whose hash falls in 1 of
64. Cut points depend only on the text around them, so a change moves no other cut. Neighbouring cuts are grouped into
pieces of at least 64 KB, ended where a cut's hash falls in 1 of 8, or at 1 MB.
"""
import gzip, hashlib, json, os, re, sys

MIN_PIECE = 64 * 1024
MAX_PIECE = 1024 * 1024
LINE_ODDS = 64
GROUP_ODDS = 8


def h32(text):
    return int(hashlib.sha256(text.encode('utf-8')).hexdigest()[:8], 16)


def cuts(text):
    out, start = [], 0
    for m in re.finditer(r'</script>|</style>|\n', text):
        if m.group() == '\n':
            line = text[text.rfind('\n', 0, m.start()) + 1:m.start()]
            if len(line) < 8 or h32(line) % LINE_ODDS:
                continue
        out.append(text[start:m.end()])
        start = m.end()
    out.append(text[start:])
    return [s for s in out if s]


def pieces(text):
    res, cur, size = [], [], 0
    for s in cuts(text):
        cur.append(s)
        size += len(s)
        if (size >= MIN_PIECE and h32(s) % GROUP_ODDS == 0) or size >= MAX_PIECE:
            res.append(''.join(cur))
            cur, size = [], 0
    if cur:
        res.append(''.join(cur))
    return res


def main():
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    store = sys.argv[1]
    apps = [n for n in os.listdir(store) if re.fullmatch(r'v\d+-community\.html', n)]
    if len(apps) != 1:
        sys.exit(f'Expected one vNNN-community.html in {store}, found {apps}')
    name = apps[0]
    raw = open(os.path.join(store, name), 'rb').read()
    if raw.startswith(b'\xef\xbb\xbf'):
        sys.exit('The app file starts with a byte-order mark; the browser would drop it and the checksum would differ.')
    text = raw.decode('utf-8')  # strict: the browser's checksum is over the UTF-8 text
    parts = pieces(text)
    assert ''.join(parts).encode('utf-8') == raw, 'pieces do not join back to the app file'

    os.makedirs(os.path.join(store, 'chunks'), exist_ok=True)
    listed, seen = [], set()
    for part in parts:
        data = part.encode('utf-8')
        sha = hashlib.sha256(data).hexdigest()
        piece = 'c-' + sha[:16]
        zipped = gzip.compress(data, 9, mtime=0)
        assert gzip.decompress(zipped) == data
        path = os.path.join(store, 'chunks', piece + '.txt.gz')
        if piece not in seen:
            with open(path, 'wb') as f:
                f.write(zipped)
            seen.add(piece)
        listed.append({'n': piece, 'sha': sha, 's': len(data), 'z': len(zipped)})

    manifest = {
        'file': name,
        'release': name[:-len('.html')],
        'sha256': hashlib.sha256(raw).hexdigest(),
        'size': len(raw),
        'chunks': listed,
    }
    out = os.path.join(store, name[:-len('.html')] + '.manifest.json')
    with open(out, 'w') as f:
        json.dump(manifest, f, separators=(',', ':'))

    before = set()
    if len(sys.argv) == 3:
        before = {c['n'] for c in json.load(open(sys.argv[2]))['chunks']}
    new = [n for n in dict.fromkeys(c['n'] for c in listed) if n not in before]
    with open(os.path.join(store, 'chunks-new.txt'), 'w') as f:
        f.write(''.join(n + '.txt.gz\n' for n in new))

    total_z = sum(c['z'] for c in listed)
    new_z = sum(c['z'] for c in {c['n']: c for c in listed}.values() if c['n'] in set(new))
    print(f'{name}: {len(listed)} pieces, {total_z / 1e6:.2f} MB gzip in all; '
          f'{len(new)} new pieces to upload, {new_z / 1e6:.2f} MB')
    print(f'manifest {os.path.basename(out)} sha256 of app {manifest["sha256"]}')


if __name__ == '__main__':
    main()
