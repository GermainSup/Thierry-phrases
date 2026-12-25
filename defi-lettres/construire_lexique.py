#!/usr/bin/env python3
"""Extraction reproductible de Grammalecte v7.7 (MPL-2.0).
Usage : python construire_lexique.py lexique-grammalecte-fr-v7.7.txt
"""
import json, re, sys, unicodedata as ud
from collections import Counter, defaultdict
from pathlib import Path

def fold(word):
    return ''.join(c for c in ud.normalize('NFD', word) if not ud.combining(c)).replace('œ','oe').replace('æ','ae')

words = {}
lemma_forms = defaultdict(set)
lemma_scores = defaultdict(dict)
for line in open(sys.argv[1], encoding='utf-8'):
    p = line.rstrip('\n').split('\t')
    if len(p) != 20 or not p[0].isdigit(): continue
    w = ud.normalize('NFC', p[2])
    lemma = ud.normalize('NFC', p[3])
    base = fold(w)
    tags, notes = set(p[4].split()), set(p[7].split())
    if len(w) < 2 or not re.fullmatch('[a-z]+', base) or not w.islower() or not w.isalpha(): continue
    if tags & {'npr','prn','patr','titr','nbro','pfx','sfx','loc.patr'} or notes & {'sig','symb','abty'} or '1isg' in tags: continue
    if 'abr' in notes and not re.search('[aeiouy]',base): continue
    # Classement statistique : fréquence cumulée des flexions du lemme,
    # sans doubler les lignes morphologiques d'une même graphie.
    try: freq = int(p[19])
    except ValueError: freq = 0
    try: score = float(p[18])
    except ValueError: score = 0
    lemma_scores[lemma][w] = max(lemma_scores[lemma].get(w,0),score)
    if not 2 <= len(base) <= 7: continue
    words[w] = max(words.get(w, 0),freq)
    lemma_forms[lemma].add(w)
result = sorted(words)
seeds = {str(n): sorted(w for w in words if len(fold(w)) == n and words[w] >= 5 and fold(w) == w) for n in range(4,8)}
rank = sorted(lemma_forms,key=lambda lemma:(-sum(lemma_scores[lemma].values()),lemma))
thresholds = [500,1500,4000,10000,len(rank)]
minimum = {}
levels = []
for level,count in enumerate(thresholds,1):
    forms = {w for lemma in rank[:count] for w in lemma_forms[lemma]}
    for w in forms: minimum.setdefault(w,level)
    levels.append({'level':level,'lemmas':count,'forms':len(forms)})
assert set(minimum)==set(result)
out = Path(__file__).parent
out.joinpath('lexique.js').write_text('/* Lexique dérivé de Grammalecte 7.7, © Olivier R., MPL-2.0. Voir LICENCE-LEXIQUE.txt. */\nwindow.LEXIQUE = '+json.dumps(result, ensure_ascii=False,separators=(',',':'))+';\nwindow.TIRAGES = '+json.dumps(seeds,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
out.joinpath('niveaux.js').write_text('/* Classement dérivé de Grammalecte 7.7, © Olivier R., MPL-2.0. Même ordre que LEXIQUE. */\nwindow.NIVEAUX = '+json.dumps({'levels':levels,'minimum':''.join(str(minimum[w]) for w in result)},ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print('Mots:',len(result),'par longueur:',dict(sorted(Counter(map(lambda w:len(fold(w)),result)).items())),'tirages:',{n:len(v) for n,v in seeds.items()})
print('Niveaux:',levels)
