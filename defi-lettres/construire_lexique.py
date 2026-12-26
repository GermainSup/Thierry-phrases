#!/usr/bin/env python3
"""Extraction reproductible de Grammalecte v7.7 (MPL-2.0).

Usage : python construire_lexique.py lexique-grammalecte-fr-v7.7.txt Liste-orthographique-document-reference.pdf
Le PDF du ministère (2019, ISBN 978-2-550-84882-0) est disponible à :
https://cdn-contenu.quebec.ca/cdn-contenu/education/pfeq/primaire/Liste-orthographique-document-reference.pdf
Dépendance pour la lecture du PDF : PyMuPDF. Aucun texte du PDF n'est redistribué.
"""
import json, re, sys, unicodedata as ud
from collections import Counter, defaultdict
from pathlib import Path

def fold(word):
    return ''.join(c for c in ud.normalize('NFD', word) if not ud.combining(c)).replace('œ','oe').replace('æ','ae')

def liste_primaire(pdf):
    import fitz
    source = fitz.open(pdf)
    assert len(source) == 154 and 'Liste orthographique' in source.metadata['title'], "Utiliser le document de référence de 2019."
    school = set()
    # Pages imprimées 11 à 48 : tableau alphabétique des six années.
    # Isoler les colonnes Mot (hors classe grammaticale et année), en gardant
    # les variantes orthographiques, genres et formes verbales explicitement listées.
    for page in source[15:53]:
        for x0,x1 in [(94.7,199.5),(328.5,433.5)]:
            rows = []
            for w in sorted(page.get_text('words'),key=lambda w:(round(w[1],1),w[0])):
                if not (x0 <= w[0] < x1 and (135 if page.number == 15 else 101) < w[1] < 730):
                    continue
                if rows and abs(w[1]-rows[-1][0]) < 1.6:
                    rows[-1][1].append(w)
                else:
                    rows.append((w[1],[w]))
            for _,items in rows:
                s = ' '.join(w[4] for w in sorted(items,key=lambda w:w[0]))
                s = s.replace(' OR','').strip().strip('()')
                if re.fullmatch(r"(?:j['’]|je |tu |(?:il|ils)\s*/\s*(?:elle|elles) |il |elle |nous |vous |ils |elles )[^\W\d_]+",s):
                    s = re.split(r"[ '’]",s)[-1]
                s = re.sub(r", s['’]$", "", s)
                for v in re.split(r'\s*/\s*',s):
                    v = ud.normalize('NFC', v.strip().strip('()'))
                    if v.isalpha() and v.islower():
                        school.add(v)
    # Dans la liste, « no » est une abréviation de numéro, pas le nom du théâtre.
    school.discard('no')
    assert len(school) > 2750 and {'chat','manger','rat','tarte','pomme','aimer','être','vais','étude','maître','ile','île'} <= school
    assert not {'réât','aimât','épar','are'} & school
    return school

school = liste_primaire(sys.argv[2])
words = {}
lemma_forms = defaultdict(set)
lemma_scores = defaultdict(dict)
rows = []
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
    try: freq = int(p[19])
    except ValueError: freq = 0
    try: score = float(p[18])
    except ValueError: score = 0
    lemma_scores[lemma][w] = max(lemma_scores[lemma].get(w,0),score)
    if not 2 <= len(base) <= 7: continue
    words[w] = max(words.get(w, 0),freq)
    lemma_forms[lemma].add(w)
    rows.append((w,lemma,tags,freq))
result = sorted(words)
seeds = {str(n): sorted(w for w in words if len(fold(w)) == n and words[w] >= 5 and fold(w) == w) for n in range(4,8)}
rank = sorted(lemma_forms,key=lambda lemma:(-sum(lemma_scores[lemma].values()),lemma))
common, enriched = set(rank[:4000]),set(rank[:10000])
minimum = {w:5 for w in result}
lemmas_admitted = {n:set() for n in range(2,6)}
basic_tenses = {'infi','ipre','iimp','ifut','cond','impe','ppas','ppre'}
for w,lemma,tags,freq in rows:
    verb = any(t.startswith('v') and len(t)>1 and t[1].isdigit() for t in tags)
    classic = bool(tags & {'ipsi','simp'}) and not bool(tags & basic_tenses)
    # Niveau 2 : mots réellement listés, ou flexions scolaires d'un lemme listé.
    # Les pluriels/féminins sont admis ; les verbes sont limités aux temps
    # usuels et à des formes attestées suffisamment souvent dans le corpus.
    if w in school or (lemma in school and not classic and
                        (not verb or (tags & basic_tenses and freq >= 4))):
        lv = 2
    # Niveau 3 : les 4 000 lemmes les plus courants du lexique ayant des
    # formes jouables, ET une fréquence propre de forme >= 5. Les temps
    # littéraires ne montent ici que si la forme est très fréquente.
    elif lemma in common and freq >= 5 and (not classic or freq >= 7):
        lv = 3
    # Niveau 4 : 10 000 lemmes, formes plus rares, dont temps littéraires.
    elif lemma in enriched and freq >= 3:
        lv = 4
    else:
        lv = 5
    minimum[w] = min(minimum[w],lv)
    for n in range(lv,6): lemmas_admitted[n].add(lemma)
levels = [{'level':n,'lemmas':len(lemmas_admitted[n]),'forms':sum(v<=n for v in minimum.values())} for n in range(2,6)]
assert set(minimum)==set(result) and len(result)==64366
out = Path(__file__).parent
out.joinpath('lexique.js').write_text('/* Lexique dérivé de Grammalecte 7.7, © Olivier R., MPL-2.0. Voir LICENCE-LEXIQUE.txt. */\nwindow.LEXIQUE = '+json.dumps(result, ensure_ascii=False,separators=(',',':'))+';\nwindow.TIRAGES = '+json.dumps(seeds,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
out.joinpath('niveaux.js').write_text('/* Classement pédagogique dérivé de Grammalecte 7.7 et inspiré de la liste orthographique québécoise 2019. MPL-2.0. Même ordre que LEXIQUE. */\nwindow.NIVEAUX = '+json.dumps({'levels':levels,'minimum':''.join(str(minimum[w]) for w in result)},ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print('Mots:',len(result),'par longueur:',dict(sorted(Counter(map(lambda w:len(fold(w)),result)).items())),'tirages:',{n:len(v) for n,v in seeds.items()})
print('Mots extraits de la liste primaire (toutes longueurs):',len(school))
print('Niveaux:',levels)
print('Exemples:',{w:minimum.get(w) for w in ['rat','râpe','part','pare','pré','près','épar','prêt','chat','manger','pomme','aimât','art','are','tarte','pâte','taper','réât','prêta','aime','aimais','aimera']})
