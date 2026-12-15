"""Small opaque PNG re-encoder for the preloaded team photos (pure Python, no third-party packages).
Reads an 8-bit RGB/RGBA/grey PNG, resizes it, reduces it to a palette and writes an indexed PNG."""
import struct
import zlib


def read_png(path):
    raw = open(path, 'rb').read()
    assert raw[:8] == b'\x89PNG\r\n\x1a\n', 'not a PNG'
    pos, idat, ihdr, plte, trns = 8, b'', None, None, None
    while pos < len(raw):
        n, kind = struct.unpack('>I4s', raw[pos:pos + 8])
        body = raw[pos + 8:pos + 8 + n]
        pos += 12 + n
        if kind == b'IHDR':
            ihdr = struct.unpack('>IIBBBBB', body)
        elif kind == b'PLTE':
            plte = body
        elif kind == b'tRNS':
            trns = body
        elif kind == b'IDAT':
            idat += body
    w, h, depth, ctype, _, _, interlace = ihdr
    assert depth == 8 and interlace == 0 and ctype in (0, 2, 3, 6), 'unsupported PNG'
    bpp = {0: 1, 2: 3, 3: 1, 6: 4}[ctype]
    data = zlib.decompress(idat)
    stride = w * bpp
    rows, prev = [], bytearray(stride)
    i = 0
    for _ in range(h):
        f = data[i]
        cur = bytearray(data[i + 1:i + 1 + stride])
        i += 1 + stride
        for x in range(stride):
            a = cur[x - bpp] if x >= bpp else 0
            b = prev[x]
            c = prev[x - bpp] if x >= bpp else 0
            if f == 1:
                cur[x] = (cur[x] + a) & 255
            elif f == 2:
                cur[x] = (cur[x] + b) & 255
            elif f == 3:
                cur[x] = (cur[x] + ((a + b) >> 1)) & 255
            elif f == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if pa <= pb and pa <= pc else (b if pb <= pc else c)
                cur[x] = (cur[x] + pr) & 255
        rows.append(cur)
        prev = cur
    px = []
    for r in rows:
        for x in range(w):
            if ctype == 2:
                px.append((r[3 * x], r[3 * x + 1], r[3 * x + 2], 255))
            elif ctype == 6:
                px.append((r[4 * x], r[4 * x + 1], r[4 * x + 2], r[4 * x + 3]))
            elif ctype == 0:
                px.append((r[x], r[x], r[x], 255))
            else:
                k = r[x]
                px.append((plte[3 * k], plte[3 * k + 1], plte[3 * k + 2], 255))
    return w, h, px


def resize(w, h, px, size):
    """Area-average resize to size x size (square input expected); colours are weighted by alpha so edges stay clean."""
    out = []
    for oy in range(size):
        y0, y1 = oy * h / size, (oy + 1) * h / size
        for ox in range(size):
            x0, x1 = ox * w / size, (ox + 1) * w / size
            r = g = b = a = tw = 0.0
            for yy in range(int(y0), min(h, int(y1) + 1)):
                wy = min(y1, yy + 1) - max(y0, yy)
                if wy <= 0:
                    continue
                for xx in range(int(x0), min(w, int(x1) + 1)):
                    wx = min(x1, xx + 1) - max(x0, xx)
                    if wx <= 0:
                        continue
                    ww = wx * wy
                    p = px[yy * w + xx]
                    pa = p[3] / 255.0
                    r += p[0] * ww * pa; g += p[1] * ww * pa; b += p[2] * ww * pa; a += p[3] * ww; tw += ww
            aw = a / 255.0
            al = round(a / tw)
            out.append((round(r / aw), round(g / aw), round(b / aw), al) if aw > 0 and al > 0 else (0, 0, 0, 0))
    return out


def median_cut(px, n):
    boxes = [px[:]]
    while len(boxes) < n:
        boxes.sort(key=lambda bx: len(bx), reverse=True)
        bx = boxes.pop(0)
        if len(set(bx)) < 2:
            boxes.append(bx)
            break
        ranges = [max(p[c] for p in bx) - min(p[c] for p in bx) for c in range(4)]
        c = ranges.index(max(ranges))
        bx.sort(key=lambda p: p[c])
        m = len(bx) // 2
        boxes += [bx[:m], bx[m:]]
    return [tuple(round(sum(p[c] for p in bx) / len(bx)) for c in range(4)) for bx in boxes]


def png_indexed(size, px, pal):
    cache = {}
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            p = px[y * size + x]
            k = cache.get(p)
            if k is None:
                k = 0 if p[3] == 0 else min(range(len(pal)), key=lambda i: (pal[i][0] - p[0]) ** 2 + (pal[i][1] - p[1]) ** 2 + (pal[i][2] - p[2]) ** 2 + 2 * (pal[i][3] - p[3]) ** 2)
                cache[p] = k
            rows.append(k)
    def chunk(kind, body):
        return struct.pack('>I', len(body)) + kind + body + struct.pack('>I', zlib.crc32(kind + body) & 0xffffffff)
    plte = b''.join(bytes(c[:3]) for c in pal)
    trns = bytes(c[3] for c in pal)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 3, 0, 0, 0))
            + chunk(b'PLTE', plte) + chunk(b'tRNS', trns) + chunk(b'IDAT', zlib.compress(bytes(rows), 9)) + chunk(b'IEND', b''))


def build_palette(px, colours):
    """Entry 0 is fully transparent; most entries are opaque colours; a few cover the soft edge (partial alpha)."""
    solid = [p for p in px if p[3] >= 250]
    edge = [p for p in px if 0 < p[3] < 250]
    n_edge = 0 if not edge else max(8, min(colours // 5, 48))
    pal = [(0, 0, 0, 0)] + [(c[0], c[1], c[2], 255) for c in median_cut([(p[0], p[1], p[2], 0) for p in solid], colours - 1 - n_edge)]
    if edge:
        pal += median_cut(edge, n_edge)
    return pal


def small_png(path, limit=40 * 1024):
    """Re-encode to the largest of the tried settings that fits the limit: a square indexed PNG; transparency is kept
    (palette with alpha). Returns (size, colours, bytes, has_alpha)."""
    w, h, px = read_png(path)
    assert w == h, 'expected a square photo'
    has_alpha = any(p[3] < 250 for p in px)
    best = None
    for size, colours in ((256, 256), (224, 256), (192, 256), (192, 192), (160, 192), (160, 128), (128, 128)):
        small = resize(w, h, px, size) if size != w else px
        data = png_indexed(size, small, build_palette(small, colours))
        best = (size, colours, data, has_alpha)
        if len(data) <= limit:
            return best
    return best
