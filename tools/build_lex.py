"""Build content/lex.json from tools/lex_*.txt, and check every word of the private lines has an entry.
usage: python3 tools/build_lex.py [lines.json ...]"""
import json, re, sys, glob, os, unicodedata
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lemmas, forms, conj = {}, {}, {}
for f in sorted(glob.glob(ROOT + '/tools/lex_*.txt')):
    sec = None
    for raw in open(f, encoding='utf8'):
        l = raw.rstrip('\n')
        if not l.strip() or l.startswith('#'): continue
        if l.startswith('='): sec = l[1:].strip(); continue
        p = l.split('|')
        if sec == 'LEMMAS':
            lem, pos, g, en, pr, extra = (p + [''] * 6)[:6]
            e = {'l': lem, 'p': pos, 'en': en, 'pr': pr}
            if g: e['g'] = g
            for kv in [x.strip() for x in extra.split(';') if x.strip()]:
                k, v = kv.split('='); e[k] = v
            key = lem.lower()
            if key in lemmas and lemmas[key]['p'] != pos: key = key + '#' + pos
            lemmas[key] = e
        elif sec == 'FORMS':
            form, lem, info = (p + [''] * 3)[:3]
            forms[form.lower()] = {'k': lem.lower(), 'i': info}
        elif sec == 'CONJ':
            conj[p[0]] = p[1:]
# everyday examples and notes: tools/ex_*.txt  (@lemma, then 'French | English' lines, '! note')
for f in sorted(glob.glob(ROOT + '/tools/ex_*.txt')):
    cur = None
    for raw in open(f, encoding='utf8'):
        l = raw.strip()
        if not l or l.startswith('#'): continue
        if l.startswith('@'):
            k = l[1:].strip()
            cur = lemmas.get(k) or lemmas.get(k.lower())
            if cur is None: print('examples for unknown word:', k)
            continue
        if cur is None: continue
        if l.startswith('!'): cur['nb'] = (cur.get('nb', '') + ' ' + l[1:].strip()).strip()
        elif '|' in l: fr, en = [x.strip() for x in l.split('|', 1)]; cur.setdefault('ex', []).append([fr, en])
# every lemma is its own form; derived forms (f=, pl=) map back to the lemma
for k, e in lemmas.items():
    base = k.split('#')[0]
    forms.setdefault(base, {'k': k, 'i': ''})
    for fk, lab in (('f', 'feminine'), ('pl', 'plural'), ('fpl', 'feminine plural')):
        if fk in e:
            forms.setdefault(e[fk].lower(), {'k': k, 'i': lab})
for f, v in forms.items():
    if v['k'] not in lemmas:
        cand = [k for k in lemmas if k.split('#')[0] == v['k']]
        if cand: v['k'] = cand[0]
        else: print('form with unknown lemma:', f, v['k'])

SPLIT_TAIL = ('là', 'ci', 'il', 'elle', 'ils', 'elles', 'moi', 'toi', 'nous', 'vous', 'le', 'la', 'les', 'on', 'tu', 'je')
ELIS = r"(c|l|d|n|qu|j|s|m|t|puisqu|jusqu)'"
WORD = r"[A-Za-zÀ-ÿœŒ]+(?:-[A-Za-zÀ-ÿœŒ]+)*'?"
def tokens(t):
    t = t.replace('’', "'")
    out = []
    for w in re.findall(r"aujourd'hui|quelqu'un|c'est-à-dire|" + WORD, t, flags=re.I):
        lw = w.lower()
        m = re.match('^' + ELIS + '(.+)$', lw)
        if lw == "aujourd'hui" or lw in forms: out.append(lw); continue
        if m: out += [m.group(1) + "'", m.group(2)]; continue
        if '-' in lw:
            parts = lw.split('-')
            if parts[-1] in SPLIT_TAIL: out += ['-'.join(parts[:-1]), parts[-1]]; continue
        out.append(lw)
    return out
missing = {}
for lf in sys.argv[1:]:
    for l in json.load(open(lf)):
        for t in tokens(l['fr']):
            if t not in forms and not re.match(r'^\d', t): missing.setdefault(t, l['fr'])
for k, v in sorted(missing.items()): print('MISSING', k, '::', v)
os.makedirs(ROOT + '/content', exist_ok=True)
json.dump({'lemmas': lemmas, 'forms': forms, 'conj': conj}, open(ROOT + '/content/lex.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(lemmas), 'lemmas', len(forms), 'forms', len(conj), 'verbs')
