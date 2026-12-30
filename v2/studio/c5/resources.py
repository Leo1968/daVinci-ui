"""Static resource contract for the current four-file C3 profile."""
from html.parser import HTMLParser
import re

INPUTS = frozenset({'index.html', 'DESIGN.md', 'design/base.css', 'design/tokens.css'})
STYLES = INPUTS - {'index.html', 'DESIGN.md'}
FRAGMENT = re.compile(r'#[\w:.\-]+\Z')
CSS_REF = re.compile(r'url\s*\(([^)]*)\)', re.I)
CSS_OTHER = re.compile(r'@import\b|(?:-webkit-)?image-set\s*\(|@font-face\b|\\', re.I)
REFERENCE = {'href', 'xlink:href', 'src', 'srcset', 'action', 'formaction', 'poster',
             'background', 'data', 'manifest', 'ping', 'srcdoc', 'archive', 'codebase'}


def css_references(text, found):
    # The current renderer accepts inline fragments. Isolate other references
    # until C3 can validate the referenced resource itself in every state.
    text = re.sub(r'/\*.*?\*/', '', text, flags=re.S)
    if CSS_OTHER.search(text):
        raise ValueError('unsupported CSS resource syntax')
    for value in CSS_REF.findall(text):
        value = value.strip().strip('"\'')
        if not FRAGMENT.fullmatch(value):
            raise ValueError('external or unverified CSS dependency')
        found.add(value)


class References(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.local = set()
        self.inline = set()
        self.in_style = False

    def handle_starttag(self, tag, attrs):
        if tag in ('base', 'object', 'embed', 'iframe', 'frame'):
            raise ValueError('unsupported embedded or base resource')
        values = dict(attrs)
        if tag == 'meta' and 'http-equiv' in values:
            raise ValueError('unsupported meta http-equiv')
        if tag == 'style':
            self.in_style = True
        for name, value in attrs:
            if not value:
                continue
            value = value.strip()
            if name in REFERENCE:
                if tag == 'link' and name == 'href' and values.get('rel') == 'stylesheet' and value in STYLES:
                    self.local.add(value)
                elif name in ('href', 'xlink:href') and FRAGMENT.fullmatch(value):
                    self.inline.add(value)
                else:
                    raise ValueError('external or unverified HTML dependency')
            elif name == 'style' or CSS_REF.search(value):
                css_references(value, self.inline)

    def handle_endtag(self, tag):
        if tag == 'style':
            self.in_style = False

    def handle_data(self, data):
        if self.in_style:
            css_references(data, self.inline)


def dependencies(files):
    if set(files) != INPUTS:
        raise ValueError('source differs from four-file C3 resource scope')
    parser = References()
    parser.feed(files['index.html'].decode('utf-8'))
    parser.close()
    if parser.local != STYLES:
        raise ValueError('missing verified stylesheet reference')
    for name in STYLES:
        css_references(files[name].decode('utf-8'), parser.inline)
    return {'entry': 'index.html', 'local': sorted(parser.local),
            'inlineFragments': sorted(parser.inline), 'dynamic': 'C3 offline checks'}
