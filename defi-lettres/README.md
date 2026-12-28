# Le défi des lettres — V1.9 (essai)

Module HTML, CSS et JavaScript pour le portail éducatif de Thierry.
Aucun serveur, compte, abonnement ni API n'est requis pour jouer après téléchargement. Les définitions facultatives utilisent le Wiktionnaire français via Internet.
Le lexique est distribué avec le jeu.

## Fonctionnement technique et navigation privée
Le lexique (64 366 formes), son classement par niveau et les fichiers du jeu sont chargés dans le navigateur. Les deux fichiers de données représentent environ 830 Ko. Le calcul des combinaisons et la validation des mots ne nécessitent pas de réseau après chargement. La consultation de nouvelles définitions exige Internet. Le cache du navigateur ne garantit pas que la page GitHub pourra être ouverte ou rechargée hors connexion ; aucune installation hors connexion n'est prévue.
L'historique et les cycles de tirage utilisent le stockage local du navigateur, sans synchronisation entre appareils ou profils. La navigation normale est recommandée pour les exercices suivis : la navigation privée peut limiter le stockage local et efface généralement ces données à la fermeture de la session privée. Les données peuvent aussi être perdues si le stockage du site est effacé ou libéré. Ces précisions figurent à la section 11 du Rappel des règles.

## Essai sous Windows
1. Extraire **tout** le fichier ZIP dans un dossier.
2. Ouvrir `index.html` dans Edge ou Chrome, puis choisir le jeu.
3. Pour reproduire la première manche : régler 5 lettres, cocher 2, 3, 4 et 5,
   choisir 3 minutes, tirage manuel PARTE, niveau 5 et accents facultatifs.
4. Fournir part, pare, tare, par, râpe, art, prêt, rapt, raté.
   Les neuf sont valides. Le moteur calcule 37 combinaisons possibles (44
   graphies strictes), donc 24,3 % en mode facultatif.
5. Ouvrir le Rappel des règles pendant une partie : le chronomètre se met en
   pause. Fermer le rappel pour reprendre.
6. Cliquer sur un mot réussi ou manqué : la définition française est consultée dans une fenêtre, avec les variantes accentuées et le lien source. La consultation met le chronomètre en pause et ne modifie pas le score.
7. Revenir aux paramètres depuis la partie ou les résultats. Une partie en cours est abandonnée seulement après confirmation, sans enregistrer de nouveau résultat.

8. Choisir un niveau (2 à 5 ; niveau 1 retiré). Les niveaux cumulatifs représentent 2 205 / 4 385 / 10 104 / 20 902 lemmes, avec 5 800 / 11 424 / 31 972 / 64 366 formes admissibles de 2 à 7 lettres. Le niveau 2 s'inspire de la liste orthographique du primaire québécois (six années, ministère, 2019) : entrées attestées et formes de genre, nombre et conjugaison usuelles. Les niveaux 3 et 4 ajoutent les formes selon la fréquence de chaque graphie et du lemme dans Grammalecte ; le niveau 5 conserve le lexique complet. Voir construire_lexique.py pour les critères précis. Il s'agit d'un classement pédagogique adapté au jeu, non d'une liste scolaire officielle.
9. L'objectif (total et par longueur) est calculé avant le départ pour le tirage réservé. En mode automatique, Autre tirage crée un nouvel objectif sans révéler les lettres.

10. Au niveau 2, avec PARTE, 12 mots ciblés sont disponibles. Un mot du lexique complet respectant les règles, comme réât ou râpe, qui est hors de ce niveau, est reconnu comme bonus. Le bonus est affiché séparément, sans affecter le pourcentage. Après 100 % du niveau, il est possible de continuer jusqu'à la fin du temps ou de trouver tous les mots du lexique complet.
11. Le tirage automatique utilise les ensembles distincts du lexique complet qui donnent au moins deux mots du niveau choisi, toutes les longueurs sélectionnées confondues, sans compter les bonus. Chaque ensemble est proposé une seule fois par cycle, dans un ordre aléatoire. Le nombre d’ensembles disponibles s’affiche; la réserve est mémorisée par navigateur si le stockage local est disponible. Les tirages réservés (y compris Autre tirage) sont comptés dans le cycle. Seuls 5, 6 ou 7 lettres sont proposées. Certaines longueurs cochées peuvent n’avoir aucun mot ciblé, mais le total est toujours d’au moins deux. Le tirage manuel est bloqué si ce minimum n’est pas atteint. Les réserves sont distinctes selon le mode d’accents, qui peut changer le nombre de graphies admissibles.
12. Le bouton Retour au portail est désactivé tant que le paramètre `integrated` de la fiche du module dans version.json n'est pas vrai. Il sera activé lors de l'intégration au portail éducatif.

13. Aucun indice n’est proposé. En cas de refus lié au tirage, le jeu précise quelle lettre est absente ou utilisée trop de fois.

## Hébergement
Le dossier `defi-lettres/` doit être conservé tel quel à la racine du portail.
Le lien du portail cible `defi-lettres/defi-lettres.html`. Les modifications du
portail (index.html et version.json) sont préparées à part sur une branche d'essai.
Les données d'historique sont stockées uniquement dans le navigateur (localStorage),
si ce dernier le permet. Les anciens résultats restent affichés, mais ne sont pas comparés aux résultats du nouveau barème. Les cycles de tirage sont renouvelés. L’historique peut être effacé depuis les paramètres.

## Dictionnaire et référence pédagogique

Liste orthographique, Document de référence, Ministère de l’Éducation et de l’Enseignement supérieur du Québec, 2019, ISBN 978-2-550-84882-0, pages imprimées 11 à 48. [Document source](https://cdn-contenu.quebec.ca/cdn-contenu/education/pfeq/primaire/Liste-orthographique-document-reference.pdf). Le script de construction utilise les entrées pour sélectionner les formes Grammalecte ; il ne distribue pas le document.

Grammalecte 7.7, © Olivier R. / Dicollecte, MPL-2.0. Voir LICENCE-LEXIQUE.txt
et MPL-2.0.txt. Le lexique représente un extrait de 64 366 formes graphiques
de 2 à 7 lettres (ligatures comptées comme deux), filtrées pour les règles du jeu.
Plusieurs mots rares, techniques, anciens, familiers et régionaux sont possibles.
La couverture québécoise n'est pas garantie exhaustive. Le score est calculé
sur cet extrait, et non sur la totalité de la langue française.
Toutes les graphies affichées comme réussies, manquées ou bonus sont référencées dans cet extrait. En accents facultatifs, une saisie sans accents affiche la graphie attestée et ne certifie pas la saisie non accentuée comme orthographe correcte. L’absence de définition dans le Wiktionnaire est explicitement indiquée ; ce service n’est pas la source de validation du score.
Les mots à suffixe interrogatif obligatoire et les abréviations typographiques
sont exclus. Les abréviations lexicalisées sont conservées.

## Tests
`node test-moteur.cjs` vérifie le tirage PARTE, les accents, doublons,
longueurs, répétitions de lettres, ligature et tirages automatiques.
`test-ui.cjs` est le scénario d'essai du navigateur (Playwright + Chromium).
