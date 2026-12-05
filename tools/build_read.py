"""Build content/read.json from tools/read.txt.
Each panel gets a still from its episode: the line that shares the most words with the panel
(real stills preferred over replaced picture cards; never the same still twice in a text).
usage: python3 tools/build_read.py WORKDIR     (WORKDIR holds lines.json for ep 7 and eNN/lines.json, eNN/clips.json, flags/)"""
import json, os, re, sys, unicodedata
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = sys.argv[1] if len(sys.argv) > 1 else '/tmp/w'
lex = json.load(open(f'{ROOT}/content/lex.json')); forms = lex['forms']; lem = lex['lemmas']
STOP = {'le', 'la', 'les', 'un', 'une', 'de', 'des', 'du', 'et', 'à', 'a', 'est', 'il', 'elle', 'ce', 'que', 'qui', 'en', 'pas', 'ne', 'se', 'son', 'sa', 'ses', 'au', 'avec', 'pour', 'dans', 'sur', 'mais', 'ou', 'on', 'je', 'tu', 'vous', 'nous', 'ils', 'elles', 'être', 'avoir', 'faire', 'très', 'plus', 'aussi'}
ELIS = r"^(c|l|d|n|qu|j|s|m|t|puisqu|jusqu)'(.+)$"
TAIL = ('là', 'ci', 'il', 'elle', 'ils', 'elles', 'moi', 'toi', 'nous', 'vous', 'le', 'la', 'les', 'on', 'tu', 'je')
def toks(t):
    out = []
    for w in re.findall(r"aujourd'hui|quelqu'un|c'est-à-dire|[A-Za-zÀ-ÿœŒ]+(?:-[A-Za-zÀ-ÿœŒ]+)*'?", t.replace('’', "'"), flags=re.I):
        lw = w.lower()
        if lw in forms: out.append(lw); continue
        m = re.match(ELIS, lw)
        if m: out += [m.group(1) + "'", m.group(2)]; continue
        if '-' in lw and lw.split('-')[-1] in TAIL: out += ['-'.join(lw.split('-')[:-1]), lw.split('-')[-1]]; continue
        out.append(lw)
    return out
def lemmas_of(t): return {forms[w]['k'] for w in toks(t) if w in forms} - STOP

texts, cur, panel = [], None, None
for raw in open(f'{ROOT}/tools/read.txt', encoding='utf8'):
    l = raw.rstrip('\n')
    if l.startswith('# ') or l == '#': continue
    if l.startswith('#'):
        tid, kind, ep, fr, en = l[1:].split('|')
        cur = {'id': tid, 'kind': kind, 'ep': int(ep), 'fr': fr, 'en': en, 'panels': []}; texts.append(cur); panel = None; continue
    if not l.strip(): panel = None; continue
    if cur is None: continue
    p = [x.strip() for x in l.split('|')]
    s = {'sp': p[0], 'fr': p[1], 'en': p[2]} if cur['kind'] == 'conversation' else {'fr': p[0], 'en': p[1]}
    if panel is None: panel = {'s': []}; cur['panels'].append(panel)
    panel['s'].append(s)

missing = {}
for t in texts:
    for pnl in t['panels']:
        for s in pnl['s']:
            for w in toks(s['fr']):
                if w not in forms and not re.match(r'^\d', w): missing.setdefault(w, s['fr'])
for k, v in sorted(missing.items()): print('MISSING', k, '::', v)

# pictures
for t in texts:
    ep = t['ep']; d = W if ep == 7 else f'{W}/e{ep:02d}'
    try:
        lines = json.load(open(f'{d}/lines.json')); clips = json.load(open(f'{d}/clips.json' if ep != 7 else f'{W}/clips.json'))
    except FileNotFoundError:
        print('no private lines for episode', ep, '- pictures skipped'); continue
    where = {l['n']: c['id'] for c in clips for l in c['lines']}
    flagfile = f'{W}/flags/e{ep:02d}.txt' if ep != 7 else f'{W}/replaced.json'
    flagged = set()
    if os.path.exists(flagfile):
        txt = open(flagfile).read()
        flagged = {int(x) for x in (json.loads(txt).keys() if flagfile.endswith('.json') else txt.split())}
    L = [(l['n'], lemmas_of(l['fr'])) for l in lines]
    used = set()
    for pnl in t['panels']:
        want = set().union(*[lemmas_of(s['fr']) for s in pnl['s']])
        best = max((len(want & ls) - (0.5 if n in flagged else 0), -n, n) for n, ls in L if n not in used and n in where)
        n = best[2]; used.add(n)
        pnl['still'] = f"stills/{where[n]}_{n:03d}.jpg"
json.dump({'texts': texts}, open(f'{ROOT}/content/read.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(texts), 'texts,', sum(len(p['s']) for t in texts for p in t['panels']), 'sentences')
