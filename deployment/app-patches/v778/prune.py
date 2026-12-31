"""Remove style rules and functions that nothing in the built file uses.

The names to remove are listed in dead-names.txt and dead-functions.txt. Every name is checked
again against the file being patched, so one that a later release starts to use is kept.
Rules and functions of the saved parts (deployment/known-good/), Presentations, Club Exco,
Speeches and the ballot screens are never touched.
"""
import collections
import re

KEEP_CSS = re.compile(r'agenda|poster|timer|ballot|table-?topic|\btt-|whatsapp|present|deck|slide|exco|speech|legend-box|a4|print', re.I)
KEEP_FN = re.compile(r'agenda|poster|timer|ballot|tabletopic|table_topic|^tt[A-Z]|whatsapp|present|deck|slide|exco|speech|speaker|launcher|pptx|durable|migrat|backup|save|cloud|sync', re.I)
LIBRARY = re.compile(r'@licstart|PptxGenJS|pdfjsLib\.GlobalWorkerOptions|JSZip v|jszip\.min|QRCode for JavaScript|qrcode-generator|@license|Copyright \(c\)')
BASE64 = re.compile(r'base64,[A-Za-z0-9+/=]{200,}')


def blocks(html):
    """(kind, attributes, element start, body start, body end, element end) of every real
    <style> and <script>. Reads like a browser: a tag inside a script body does not count."""
    out, i, rx = [], 0, re.compile(r'<!--|<(script|style)\b([^>]*)>', re.I)
    while True:
        m = rx.search(html, i)
        if not m:
            return out
        if m.group(0) == '<!--':
            j = html.find('-->', m.end())
            i = len(html) if j < 0 else j + 3
            continue
        kind = m.group(1).lower()
        end = re.compile(r'</' + kind + r'\s*>', re.I).search(html, m.end())
        out.append((kind, m.group(2), m.start(), m.end(), end.start(), end.end()))
        i = end.end()


# ---- style rules ---------------------------------------------------------------------------

def rules(css, a, b):
    """(start, end, prelude, body start, body end) of each rule at one nesting level."""
    i = a
    while i < b:
        while i < b and (css[i] in ' \t\r\n;' or css.startswith('/*', i)):
            if css.startswith('/*', i):
                j = css.find('*/', i + 2)
                i = b if j < 0 else j + 2
            else:
                i += 1
        if i >= b:
            return
        start, depth, quote, paren, body = i, 0, None, 0, None
        while i < b:
            c = css[i]
            if quote:
                if c == '\\':
                    i += 1
                elif c == quote:
                    quote = None
            elif c == '\\':
                i += 1
            elif c in '"\'':
                quote = c
            elif css.startswith('/*', i):
                j = css.find('*/', i + 2)
                i = b if j < 0 else j + 1
            elif c == '(':
                paren += 1
            elif c == ')':
                paren -= 1
            elif c == '{' and not paren:
                if depth == 0:
                    body = i + 1
                depth += 1
            elif c == '}' and not paren:
                depth -= 1
                if depth <= 0:
                    i += 1
                    break
            elif c == ';' and depth == 0 and not paren and css[start] == '@':
                i += 1
                break
            i += 1
        yield start, i, css[start:(body - 1 if body else i)], body, (i - 1) if body else None


def selectors(prelude):
    out, depth, quote, cur = [], 0, None, ''
    for c in prelude:
        if quote:
            cur += c
            if c == quote:
                quote = None
            continue
        if c in '"\'':
            quote = c
        elif c in '([':
            depth += 1
        elif c in ')]':
            depth -= 1
        if c == ',' and depth == 0:
            out.append(cur)
            cur = ''
        else:
            cur += c
    out.append(cur)
    return [s.strip() for s in out if s.strip()]


def required(selector):
    """Class and id names the selector cannot match without (nothing inside () or [])."""
    if '\\' in selector:
        return []
    s = re.sub(r'/\*.*?\*/', '', selector, flags=re.S)
    previous = None
    while previous != s:
        previous = s
        s = re.sub(r'\([^()]*\)|\[[^\[\]]*\]', '', s)
    return re.findall(r'[.#](-?[A-Za-z_][\w-]*)', s)


def universe(html):
    """Words, and the beginnings and endings of built-up names, everywhere outside <style>."""
    rest, i = [], 0
    for kind, _, start, _, _, end in blocks(html):
        if kind == 'style':
            rest.append(html[i:start])
            i = end
    rest.append(html[i:])
    rest = BASE64.sub('base64,', '\n'.join(rest))
    words = set(re.findall(r'-?[A-Za-z_][\w-]*', rest))
    words |= {w.lstrip('-') for w in words}
    prefixes = set()
    for m in re.finditer(r'\$\{|["\'`][ \t]*\+|["\'`][ \t]*\.concat', rest):
        t = re.search(r'(?<![\w-])([A-Za-z_][\w-]{2,}|[A-Za-z_][\w-]*[-_])$', rest[max(0, m.start() - 48):m.start()])
        if t:
            prefixes.add(t.group(1))
    suffixes = set(re.findall(r'(?:\}|\+[ \t]*["\'`])([-_][A-Za-z][\w-]{0,40}|[A-Z][\w-]{2,40})', rest))
    return words, tuple(prefixes), tuple(suffixes)


def used(name, uni):
    words, prefixes, suffixes = uni
    return name in words or name.startswith(prefixes) or name.endswith(suffixes)


def dead_rules(css, is_dead):
    """Ranges of rules whose every selector needs a dead name."""
    out = []

    def walk(a, b):
        for start, end, prelude, body, body_end in rules(css, a, b):
            head = prelude.strip()
            if head.startswith('@'):
                if body and re.match(r'@(media|supports|layer|container)\b', head):
                    inner = len(out)
                    walk(body, body_end)
                    if len(out) > inner and not live(css[body:body_end], out[inner:], body):
                        del out[inner:]
                        out.append((start, end, head))
                continue
            if body is None or KEEP_CSS.search(prelude):
                continue
            found = selectors(prelude)
            if found and all(any(is_dead(n) for n in required(s)) for s in found):
                out.append((start, end, head))

    walk(0, len(css))
    return out


def live(text, removed, offset):
    """What is left of `text` once the removed ranges are cut and comments dropped."""
    for start, end, _ in sorted(removed, reverse=True):
        text = text[:start - offset] + text[end - offset:]
    return re.sub(r'/\*.*?\*/', '', text, flags=re.S).strip()


def prune_css(html, names, selectors_out=None):
    uni = universe(html)
    dead = {n for n in names if not used(n, uni)}
    rest = BASE64.sub('base64,', html)
    stats = {'rules': 0, 'bytes': 0, 'blocks': 0, 'names': len(dead), 'still used': sorted(set(names) - dead)}
    for kind, attrs, start, body, body_end, end in reversed(blocks(html)):
        if kind != 'style':
            continue
        css = html[body:body_end]
        found = dead_rules(css, dead.__contains__)
        if not found:
            continue
        stats['rules'] += len(found)
        stats['bytes'] += sum(e - s for s, e, _ in found)
        if selectors_out is not None:
            selectors_out.extend(head for _, _, head in found)
        for s, e, _ in sorted(found, reverse=True):
            css = css[:s] + css[e:]
        block_id = re.search(r'\bid="([^"]+)"', attrs)
        looked_up = block_id and re.search(r'(getElementById\(\s*|#)["\'`]?' + re.escape(block_id.group(1)) + r'(?![\w-])', rest)
        if not re.sub(r'/\*.*?\*/', '', css, flags=re.S).strip() and not looked_up:
            html = html[:start] + html[end:]
            stats['blocks'] += 1
        else:
            html = html[:body] + css + html[body_end:]
    return html, stats


# ---- functions -----------------------------------------------------------------------------

NAME = re.compile(r'[A-Za-z_$\u0080-\uffff][\w$\u0080-\uffff]*')
NUMBER = re.compile(r'\d[\w.]*')
BEFORE_REGEX = frozenset('( , = : [ ! & | ? { } ; + - * % < > ^ ~ / return typeof case delete void throw new in of else do instanceof yield await'.split())


def tokens(src, i):
    """(start, end, text) of the meaningful tokens from i. Comments are skipped; strings,
    templates and regular expressions come out as one token 'S'."""
    n, previous = len(src), None
    while i < n:
        c = src[i]
        if c in ' \t\r\n\ufeff\u00a0\u2028\u2029':
            i += 1
            continue
        if src.startswith('//', i):
            j = src.find('\n', i)
            i = n if j < 0 else j
            continue
        if src.startswith('/*', i):
            j = src.find('*/', i + 2)
            i = n if j < 0 else j + 2
            continue
        start = i
        if c in '"\'':
            i += 1
            while i < n and src[i] != c:
                i += 2 if src[i] == '\\' else 1
            i += 1
            token = 'S'
        elif c == '`':
            i += 1
            while i < n and src[i] != '`':
                if src[i] == '\\':
                    i += 2
                elif src.startswith('${', i):
                    depth = 1
                    for _, b, t in tokens(src, i + 2):
                        depth += 1 if t == '{' else -1 if t == '}' else 0
                        if not depth:
                            i = b
                            break
                    else:
                        i = n
                else:
                    i += 1
            i += 1
            token = 'S'
        elif c == '/' and (previous is None or previous in BEFORE_REGEX):
            i += 1
            in_class = False
            while i < n and src[i] != '\n':
                if src[i] == '\\':
                    i += 2
                    continue
                if src[i] == '[':
                    in_class = True
                elif src[i] == ']':
                    in_class = False
                elif src[i] == '/' and not in_class:
                    break
                i += 1
            i += 1
            flags = NAME.match(src, i)
            i = flags.end() if flags else i
            token = 'S'
        else:
            m = NAME.match(src, i) or NUMBER.match(src, i)
            if m:
                i, token = m.end(), m.group(0)
            elif c in '+-' and src[i + 1:i + 2] == c:
                i, token = i + 2, 'x'
            else:
                i, token = i + 1, c
        yield start, i, token
        previous = token


def function_end(src, at):
    parens, depth = 0, 0
    for _, end, t in tokens(src, at):
        if not depth:
            if t == '(':
                parens += 1
            elif t == ')':
                parens -= 1
            elif t == '{' and not parens:
                depth = 1
        elif t == '{':
            depth += 1
        elif t == '}':
            depth -= 1
            if not depth:
                return end
    return None


def unused_functions(html):
    """(start, end, name) of function declarations whose name appears once in the whole file."""
    count = collections.Counter(re.findall(r'[A-Za-z_$][\w$]*', BASE64.sub('base64,', html)))
    out = []
    for kind, attrs, _, body, body_end, _ in blocks(html):
        if kind != 'script' or 'application/json' in attrs:
            continue
        src = html[body:body_end]
        if LIBRARY.search(src[:4000]):
            continue
        for m in re.finditer(r'(?:\basync[ \t]+)?\bfunction[ \t]+([A-Za-z_$][\w$]*)[ \t]*\(', src):
            name = m.group(1)
            if count[name] != 1 or KEEP_FN.search(name):
                continue
            before = src[:m.start()].rstrip()
            if before.endswith('*/'):
                before = before[:before.rfind('/*')].rstrip()
            # a declaration, not a function used as a value
            if before and before[-1] not in ';{}' and not before.rsplit('\n', 1)[-1].strip().startswith('//'):
                continue
            end = function_end(src, m.start())
            if end:
                out.append((body + m.start(), body + end, name))
    return out


def prune_functions(html, names):
    """Removing one function can leave another unused, so repeat until nothing changes."""
    wanted, removed, size = set(names), [], 0
    while True:
        found = [f for f in unused_functions(html) if f[2] in wanted]
        if not found:
            return html, {'functions': removed, 'bytes': size, 'kept': sorted(wanted - set(removed))}
        last = len(html)
        for start, end, name in sorted(found, reverse=True):
            if end > last:
                continue  # inside one already removed
            html = html[:start] + ';' + html[end:]
            removed.append(name)
            size += end - start
            last = start
