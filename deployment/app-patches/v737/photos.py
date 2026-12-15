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
                px.append((r[3 * x], r[3 * x + 1], r[3 * x + 2]))
            elif ctype == 6:
                px.append((r[4 * x], r[4 * x + 1], r[4 * x + 2]))  # photos are opaque: alpha ignored
            elif ctype == 0:
                px.append((r[x],) * 3)
            else:
                k = r[x]
                px.append((plte[3 * k], plte[3 * k + 1], plte[3 * k + 2]))
    return w, h, px


def resize(w, h, px, size):
    """Area-average resize to size x size (square input expected)."""
    out = []
    for oy in range(size):
        y0, y1 = oy * h / size, (oy + 1) * h / size
        for ox in range(size):
            x0, x1 = ox * w / size, (ox + 1) * w / size
            r = g = b = tw = 0.0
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
                    r += p[0] * ww; g += p[1] * ww; b += p[2] * ww; tw += ww
            out.append((round(r / tw), round(g / tw), round(b / tw)))
    return out


def median_cut(px, n):
    boxes = [list(set(px))] if False else [px[:]]
    while len(boxes) < n:
        boxes.sort(key=lambda bx: len(bx), reverse=True)
        bx = boxes.pop(0)
        if len(set(bx)) < 2:
            boxes.append(bx)
            break
        ranges = [max(p[c] for p in bx) - min(p[c] for p in bx) for c in range(3)]
        c = ranges.index(max(ranges))
        bx.sort(key=lambda p: p[c])
        m = len(bx) // 2
        boxes += [bx[:m], bx[m:]]
    pal = []
    for bx in boxes:
        pal.append(tuple(round(sum(p[c] for p in bx) / len(bx)) for c in range(3)))
    return pal


def png_indexed(size, px, pal):
    idx = {}
    cache = {}
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            p = px[y * size + x]
            k = cache.get(p)
            if k is None:
                k = min(range(len(pal)), key=lambda i: (pal[i][0] - p[0]) ** 2 + (pal[i][1] - p[1]) ** 2 + (pal[i][2] - p[2]) ** 2)
                cache[p] = k
            rows.append(k)
    def chunk(kind, body):
        return struct.pack('>I', len(body)) + kind + body + struct.pack('>I', zlib.crc32(kind + body) & 0xffffffff)
    plte = b''.join(bytes(c) for c in pal)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 3, 0, 0, 0))
            + chunk(b'PLTE', plte) + chunk(b'IDAT', zlib.compress(bytes(rows), 9)) + chunk(b'IEND', b''))


def small_png(path, limit=40 * 1024):
    """Re-encode to the largest of the tried settings that fits the limit (opaque, square, indexed PNG)."""
    w, h, px = read_png(path)
    assert w == h, 'expected a square photo'
    best = None
    for size, colours in ((192, 256), (192, 128), (192, 96), (192, 64), (160, 96), (160, 64), (128, 64)):
        small = resize(w, h, px, size) if size != w else px
        data = png_indexed(size, small, median_cut(small, colours))
        best = (size, colours, data)
        if len(data) <= limit:
            return best
    return best
