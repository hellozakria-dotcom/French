"""Build the public episode file (content/eNN.json) and the private clip pack (outside the repo).

  python3 tools/build.py 07 /path/to/work
    work/clips.json   cut plan with the French lines (private)
    work/pack/clips/*.mp4, work/pack/stills/*.jpg   (private)
  -> content/e07.json            public: titles, notes, questions, durations (no French lines)
  -> work/FIA-07-pack.zip        private: lines + clips + stills, imported once in the app
"""
import json, os, sys, zipfile, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ep, work = sys.argv[1], sys.argv[2]
PACK = sys.argv[3] if len(sys.argv) > 3 else work + '/pack'
clips = json.load(open(os.path.join(work, 'clips.json'), encoding='utf8'))
meta, cur = [], None
for raw in open(os.path.join(ROOT, 'tools', f'clips_e{ep}.txt'), encoding='utf8'):
    l = raw.rstrip('\n')
    if not l.strip() or l.startswith('#'): continue
    if l.startswith('@'):
        num, fr, en, key, note = l[1:].split('|', 4)
        cur = {'fr': fr, 'en': en, 'key': key, 'note': note, 'qs': []}; meta.append(cur)
    elif l.startswith('Q|'):
        q, a, *w = l[2:].split('|'); cur['qs'].append({'q': q, 'a': a, 'w': w})
assert len(meta) == len(clips), (len(meta), len(clips))
SPEAKERS = {'P': 'Le professeur', 'E': "L'étudiante", 'J': 'Le reporter', 'PA': 'Un monsieur', 'PE': 'Une dame', 'M': 'Mireille',
            'H': 'Hubert', 'ML': 'Marie-Laure', 'TG': 'Tonton Guillaume', 'R': 'Robert', 'AG': "L'agent de police",
            'GE': 'Tante Georgette', 'AM': 'Tante Amélie', 'JD': 'Jean-Denis', 'C': 'Cécile', 'MB': 'Madame Belleau', 'FB': 'Monsieur Belleau',
            'X': 'Une voix', 'JP': 'Jean-Pierre Bourdon', 'G': 'Georges', 'Y': 'Yvonne', 'CO': 'Colette', 'O': 'Ousmane',
            'VD': 'La vieille dame', 'GH': 'Ghislaine', 'CON': 'La concierge', 'AN': 'Annick', 'JL': 'Jean-Luc', 'PS': 'Un passant', 'GA': 'Le garçon', 'AV': 'Un avocat', 'TA': 'La buraliste'}
TITLES = {'07': ('Portraits II', 'Physical characteristics II — Robert'), '08': ('Généalogie', 'Kinship — Mireille\'s family'),
          '09': ('Vacances en Bretagne I', 'Describing others I'), '10': ('Vacances en Bretagne II', 'Describing others II'),
          '11': ('Rencontres I', 'Encounters I'),
          '12': ('Rencontres II', 'Encounters II'), '13': ('Rencontres III', 'Encounters III'), '14': ('Rencontres IV', 'Encounters IV'),
          '15': ('Métiers I', 'Occupations I'), '16': ('Métiers II', 'Occupations II')}
used = sorted({l['spk'] for c in clips for l in c['lines']})
pub = {'id': int(ep), 'title': TITLES[ep][0], 'en': TITLES[ep][1], 'speakers': {k: SPEAKERS[k] for k in used}, 'clips': []}
priv = {'episode': int(ep), 'clips': {}}
for c, m in zip(clips, meta):
    ns = [l['n'] for l in c['lines']]
    if not str(m['key']).lstrip('-').isdigit():
        hit = [l['n'] for l in c['lines'] if m['key'].lower() in l['fr'].lower()]
        assert hit, (c['id'], 'key text not found', m['key']); m['key'] = hit[0]
    m['key'] = int(m['key'])
    assert m['key'] in ns, (c['id'], m['key'], ns)
    pub['clips'].append({'id': c['id'], 'fr': m['fr'], 'en': m['en'], 'dur': round(c['e'] - c['s'], 1), 'lines': len(ns),
                         'key': m['key'], 'note': m['note'], 'qs': m['qs'], 'spk': sorted({l['spk'] for l in c['lines']})})
    priv['clips'][c['id']] = [{'n': l['n'], 'spk': l['spk'], 'fr': l['fr'], 'en': l['en'], 's': l['s'], 'e': l['e']} for l in c['lines']]
os.makedirs(ROOT + '/content', exist_ok=True)
json.dump(pub, open(f'{ROOT}/content/e{ep}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
out = os.path.join(work, f'FIA-{ep}-pack.zip')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_STORED) as z:
    z.writestr(f'e{ep}.private.json', json.dumps(priv, ensure_ascii=False))
    for c in clips:
        z.write(f"{PACK}/clips/{c['id']}.mp4", f"clips/{c['id']}.mp4")
        for l in c['lines']:
            z.write(f"{PACK}/stills/{c['id']}_{l['n']:03d}.jpg", f"stills/{c['id']}_{l['n']:03d}.jpg")
print('public', f'content/e{ep}.json', len(pub['clips']), 'clips; pack', out, round(os.path.getsize(out) / 1e6, 1), 'MB')
