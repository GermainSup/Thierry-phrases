#!/usr/bin/env python3
"""Extraction reproductible de Grammalecte v7.7 (MPL-2.0).
Usage : python construire_lexique.py lexique-grammalecte-fr-v7.7.txt
"""
import json, re, sys, unicodedata as ud
from collections import Counter
from pathlib import Path

def fold(word):
    return ''.join(c for c in ud.normalize('NFD', word) if not ud.combining(c)).replace('œ','oe').replace('æ','ae')

words = {}
for line in open(sys.argv[1], encoding='utf-8'):
    p = line.rstrip('\n').split('\t')
    if len(p) != 20 or not p[0].isdigit(): continue
    w = ud.normalize('NFC', p[2])
    base = fold(w)
    tags, notes = set(p[4].split()), set(p[7].split())
    if len(w) < 2 or not 2 <= len(base) <= 7 or not re.fullmatch('[a-z]+', base) or not w.islower() or not w.isalpha(): continue
    if tags & {'npr','prn','patr','titr','nbro','pfx','sfx','loc.patr'} or notes & {'sig','symb','abty'} or '1isg' in tags: continue
    if 'abr' in notes and not re.search('[aeiouy]',base): continue
    # Les abréviations lexicalisées (photo, vélo, etc.) sont des mots.
    try: freq = int(p[19])
    except ValueError: freq = 0
    words[w] = max(words.get(w, 0),freq)
result = sorted(words)
seeds = {str(n): sorted(w for w in words if len(fold(w)) == n and words[w] >= 5 and fold(w) == w) for n in range(4,8)}
out = Path(__file__).parent/'lexique.js'
out.write_text('/* Lexique dérivé de Grammalecte 7.7, © Olivier R., MPL-2.0. Voir LICENCE-LEXIQUE.txt. */\nwindow.LEXIQUE = '+json.dumps(result, ensure_ascii=False,separators=(',',':'))+';\nwindow.TIRAGES = '+json.dumps(seeds,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print('Mots:',len(result),'par longueur:',dict(sorted(Counter(map(lambda w:len(fold(w)),result)).items())),'tirages:',{n:len(v) for n,v in seeds.items()})
