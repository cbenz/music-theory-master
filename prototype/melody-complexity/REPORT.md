# Rapport de prototype : la difficulté mélodique comme un terrain

Ce dossier est un prototype jetable. Il répond à une question de design : comment complexifier progressivement les mélodies de dictée de notes sans s'appuyer uniquement sur leur longueur. Aucun générateur, template de question ou composant de dictée de production n'a été modifié.

## Fichiers et utilisation

- `index.html` s'ouvre directement dans un navigateur (fichier autonome, aucune étape de build). Il contient le module de logique pure dans `<script id="terrain-module">` et une petite coque de page dans `<script id="demo-shell">`.
- `run-demo.cjs` exécute le même module de logique extrait de `index.html` dans Node, affiche la courbe de difficulté, la comparaison à longueur fixe, les exemples de mélodies, les lignes du piano roll et la matrice d'enharmonie, puis vérifie les invariants. À lancer depuis la racine du dépôt :

  ```sh
  node prototype/melody-complexity/run-demo.cjs
  ```

- Ce rapport résume la formule, les paramètres, les exemples, les limites et les décisions ouvertes.

## Métrique de difficulté

Une mélodie est une séquence d'événements de note, avec une note par temps dans ce prototype pour coller au contrat existant de la dictée de notes (`NOTE_DICTATION_TEMPO = 80`, une note de mélodie par temps). La métrique se calcule à partir des hauteurs MIDI et de la longueur en temps ; elle est donc indépendante de la politique d'orthographe.

Caractéristiques :

| Caractéristique | Mesure brute |
| --- | --- |
| Longueur | total en temps |
| Coût d'intervalle | coût moyen des transitions en demi-tons absolus : répétition 0, 1-2 dt 0,12, 3-4 dt 0,38, 5-6 dt 0,62, 7 dt 0,72, 8-9 dt 0,88, 10+ dt 1,0 |
| Sauts | moyenne sur les transitions de la taille du saut / 12 quand l'intervalle dépasse 2 demi-tons |
| Ambitus | MIDI le plus haut moins MIDI le plus bas |
| Virages | changements de direction divisés par le nombre de mouvements non nuls moins un |
| Charge chromatique | ratio de notes sur touche noire plus deux fois le ratio de notes hors gamme |
| Facilité de répétition | ratio de hauteurs consécutives répétées |

Termes normalisés, chacun borné à 0..1 :

- `lengthScore = (beats - 2) / 14`
- `intervalScore = meanIntervalCost / 0.45`
- `leapScore = leapWeight / 0.20`
- `ambitusScore = (ambitus - 2) / (registerSpan - 2)`, avec `registerSpan = 12 * octaves - 1`
- `turnScore = turnRatio / 0.45`
- `chromaticScore = blackKeyRatio + 2 * outOfScaleRatio`
- `repeatEase = repeatRatio / 0.5`

Score :

```
100 * clamp(
  0.18 * lengthScore
+ 0.24 * intervalScore
+ 0.14 * leapScore
+ 0.16 * ambitusScore
+ 0.14 * turnScore
+ 0.14 * chromaticScore
- 0.05 * repeatEase,
  0, 1)
```

Les notes répétées retirent jusqu'à 5 points, parce qu'un plateau se retient facilement. Les poids sont une première estimation ; le prototype expose le détail du calcul pour faciliter la discussion.

## Générateur

Le générateur lit une hauteur cible `t = target / 100` et tire une mélodie par marche aléatoire pondérée et contrainte sur les notes du registre :

- Longueur : le mode auto utilise 4 temps sous la cible 18, 8 temps sous la cible 62 et 16 temps à partir de 62. Une longueur fixe de 4, 8 ou 16 temps permet d'isoler la complexité du contour de la longueur.
- `maxLeap = round(2 + 9t)` demi-tons.
- `maxAmbitus = round(3 + (12 * octaves - 4) t)` demi-tons.
- Probabilité de répétition `pRepeat` : de 0,28 à la cible 0 à 0,05 à la cible 100.
- Persistance de direction `pContinue` : de 0,62 à 0,42, donc les mélodies faciles tendent vers de longues pentes lisses et les difficile tournent plus souvent.
- Suite directionnelle maximale : 3 mouvements (facile), 4 (moyen), 5 (difficile).
- Les poids des candidats passent surtout par des pas à cible basse, puis ajoutent des tierces, quartes/quintes et grands sauts à cible haute.
- Chaque appel essaie jusqu'à 64 candidats déterministes (RNG avec graine) et garde le candidat réaliste dont le score mesuré est le plus proche de la cible.

Règles de réalisme appliquées à chaque mélodie retenue :

1. Une note par temps, dans le registre choisi et dans la gamme tirée.
2. Aucun intervalle supérieur à une octave.
3. Retour après saut : après un saut de 4 à 6 demi-tons, le mouvement suivant doit être un pas d'au plus 3 demi-tons en sens inverse ; après un saut de 7 demi-tons ou plus, ce doit être un pas d'au plus 2 demi-tons en sens inverse.
4. Au plus deux notes identiques consécutives (plateau de longueur 2).
5. Au plus cinq mouvements dans la même direction (suite directionnelle de longueur 5).
6. Les mélodies de 6 temps ou plus changent au moins une fois de direction, donc contiennent un sommet ou un creux.
7. La première et la dernière note tombent sur un degré stable (1, 3 ou 5 de la gamme).
8. La génération est déterministe pour une graine, une graine de gamme et des options données.

Les formes de terrain détectées sont attachées à chaque mélodie pour l'affichage : plateau, pente douce/modérée/raide montante ou descendante, saut, montée/descente, sommet et creux.

## Exemple de sortie

Depuis `node prototype/melody-complexity/run-demo.cjs` en mode gamme, graine de mélodie 7, graine de gamme 3 (gamme tirée : Ab majeur) :

| Cible | Mesuré | Temps | Intervalle moyen | Notes | Formes |
| --- | --- | --- | --- | --- | --- |
| 10 | 12,3 | 4 | 1,0 dt | Eb4 Db4 C4 C4 | pente douce descendante, plateau |
| 30 | 30,3 | 8 | 1,4 dt | Eb4 F4 G4 Ab4 G4 F4 Eb4 Eb4 | pente douce montante, pente douce descendante, plateau, sommet |
| 50 | 48,7 | 8 | 1,9 dt | C4 Db4 C4 C4 Db4 G4 F4 Eb4 | plateau, pente modérée montante, pente douce descendante, sommet |
| 70 | 68,9 | 16 | 2,3 dt | Eb4 F4 F4 Eb4 Db4 F4 Eb4 F4 G4 Db4 Eb4 Bb4 Ab4 G4 Ab4 Ab4 | courtes pentes, montée, descente, pentes raides, sommet, creux |
| 90 | 88,1 | 16 | 3,7 dt | C4 G4 F4 C4 Eb4 Bb4 Ab4 Bb4 Ab4 Eb4 F4 Bb4 G4 C4 Db4 Eb4 | sauts, pentes raides, sommet, creux |

Comparaison à longueur fixe de 8 temps (même graine, cible 10 à cible 90) : le score passe de 24,5 à 79,8 en mode gamme, ce qui confirme que la longueur ne porte pas toute la variation. En mode notes naturelles, la même comparaison passe de 19,2 à 66,9.

Le runner vérifie 1056 mélodies générées sur les modes, les étendues d'octaves, les longueurs, les cibles et les graines ; toutes respectent les règles de réalisme.

## Variante gamme et piano roll

Pour tirer une gamme, le prototype choisit une des 12 armures majeures (de C à F#/Db) et un des 6 modes (majeur, dorien, phrygien, lydien, mixolydien, éolien). L'ensemble des hauteurs est l'ensemble diatonique de l'armure, et le mode détermine la tonique, les noms des degrés et les degrés stables de départ et de fin. Une graine rend le tirage reproductible. Le mode gamme limite les notes de la mélodie à cet ensemble, tandis que le piano roll de réponse affiche 12 lignes chromatiques par octave, triées du MIDI le plus haut au plus bas. Les notes de la gamme sont surlignées et les lignes chromatiques hors gamme restent visibles. Le mode notes naturelles conserve la base en do majeur et affiche 7 lignes naturelles.

L'affichage à 12 lignes est la principale raison de séparer le monde de hauteurs de la métrique de hauteurs : une mélodie en Ab majeur n'utilise que 7 classes de hauteur, mais l'apprenant doit tout de même repérer la bonne ligne blanche ou noire parmi 12.

## Orthographe enharmonique et évaluation de la réponse

Trois politiques d'orthographe sont exposées :

| Politique | Comportement | Compromis |
| --- | --- | --- |
| `sharp` | Noms dièses canoniques pour les 12 classes de hauteur | Identifiants stables indépendants de la tonalité, mais orthographe fausse dans les tonalités bémols (A# au lieu de Bb en Ab majeur) |
| `flat` | Noms bémols canoniques pour les 12 classes de hauteur | Identifiants stables et lecture naturelle dans les tonalités bémols, mais orthographe fausse dans les tonalités dièses (Gb au lieu de F# en F# majeur) |
| `key` | Notes diatoniques de la gamme orthographiées depuis l'armure ; notes chromatiques hors gamme en dièses dans les tonalités dièses et en do, bémols dans les tonalités bémols | Colle à la tonalité tirée sur les notes de la gamme (F# majeur affiche E# et non F), mais les identifiants dépendent de la tonalité et l'orthographe des notes chromatiques hors gamme reste un choix de politique |

Le prototype conserve des identifiants de type `SpelledNote` sous la forme `name + octave` (`Eb4`, `F#4`, `E#4`), et calcule l'octave depuis la lettre, l'altération et le MIDI, pour que `E#4` reste MIDI 65 en octave 4. Une ligne par hauteur sonnante signifie qu'un clic sur la ligne E# en F# majeur produit l'identifiant `E#4`.

Trois stratégies d'évaluation sont comparées dans la démo :

| Stratégie | Même orthographe | Réécriture enharmonique (Bb vs A#) | Mauvaise octave |
| --- | --- | --- | --- |
| Identifiant d'orthographe stricte | accepte | refuse | refuse |
| Hauteur sonnante + octave (MIDI) | accepte | accepte | refuse |
| Classe de hauteur seulement | accepte | accepte | accepte |

Recommandation :

- Afficher avec l'orthographe selon la tonalité pour que les 12 lignes se lisent correctement dans la tonalité tirée.
- Évaluer la réponse sur la hauteur sonnante et l'octave (séquence MIDI), sans tenir compte de l'orthographe enharmonique. La dictée de notes sur un piano roll demande la hauteur sonnante et le registre ; ce n'est pas une question d'orthographe. Cela garde aussi la justesse indépendante de la politique d'affichage.
- L'évaluation par classe de hauteur seule est trop permissive ici, parce que l'octave fait partie d'une réponse au piano roll. Elle conviendrait à une question de type sélecteur qui ignore explicitement le registre.
- Si une future question de dictée sur partition évalue l'orthographe, c'est là qu'il faudra comparer l'orthographe à la tonalité ; inutile de rendre l'évaluateur de dictée strict sur l'orthographe.

L'évaluation de production actuelle `evaluateNoteDictation` compare les identifiants orthographiés à l'identique (`expected.every(id === actual[index])`). Passer à l'affichage selon la tonalité sans changer l'évaluation rendrait la justesse dépendante de l'orthographe ; une adoption en production demanderait la comparaison MIDI ou une identité de hauteur canonique sur les événements de réponse. Le prototype ne touche pas à la production.

## Limites

- Une note par temps seulement : pas de rythme, durée, silences, liaisons ni syncopes pour l'instant. La dictée de notes de production est aussi à une note par temps aujourd'hui, donc le prototype s'y aligne.
- La difficulté est heuristique, pas calibrée sur des apprenants. Les poids et normalisations sont des hypothèses ; les seuils facile/moyen/difficile ne découlent pas encore de ce score.
- Le monde des notes naturelles ne peut pas dépasser le poids des termes non chromatiques (environ 86 points), car son terme chromatique reste toujours nul ; le plafond naturel observé tourne autour de 80 en 1 octave, les contraintes de réalisme limitant aussi les termes d'intervalle et d'ambitus. Les gammes aléatoires avec touches noires atteignent environ 90. La cible 100 n'est pas atteinte par le générateur réaliste actuel.
- La cible 0 a un plancher autour de 11-12 en mode gamme aléatoire et 4-5 en mode notes naturelles, à cause de la longueur minimale, du mouvement dans le registre et des touches noires de la gamme tirée.
- Le générateur utilise un échantillonnage par rejet (jusqu'à 64 candidats) pour viser une bande de cible. Un générateur de production demanderait une construction en un passage moins coûteuse ou un cache de candidats.
- Le réalisme est fondé sur des règles et reste subjectif. Il ne vérifie pas la répétition de motif, les séquences, l'équilibre de phrase, les implications harmoniques ni la facilité à chanter.
- L'orthographe selon la tonalité couvre les dièses et bémols simples des 12 armures majeures ; elle ne couvre pas les doubles altérations, le mineur harmonique, le mineur mélodique ni les pentatoniques.
- Le piano roll de la démo est une grille HTML simple, pas le composant `PianoRoll` de production. Il montre les données de lignes et les identifiants qu'un piano roll de production devrait fournir.

## Décisions ouvertes à trancher en grilling

1. Un score unique affiché à l'apprenant, ou plusieurs axes (longueur, intervalle, contour, chromatisme) exposés séparément ? Un score unique simplifie la progression ; des axes séparés expliquent pourquoi une mélodie est difficile.
2. La charge chromatique des touches noires compte-t-elle dans la difficulté mélodique ? Elle crée le plafond du mode notes naturelles et fait sauter le score des gammes aléatoires, alors que l'ensemble de hauteurs ne contient que 7 notes.
3. Comment la difficulté cible se traduit-elle dans les profils existants `easy` / `medium` / `hard` et leurs budgets de temps ? La longueur auto doit-elle suivre la difficulté, ou rester un réglage indépendant ?
4. Faut-il passer l'évaluation des réponses à la hauteur sonnante plus l'octave (MIDI) pour la dictée de notes ? Si oui, comment migrer les réponses persistées et les identifiants `SpelledNote`, et quelle identité stocker sur les événements de note ?
5. En mode gamme, le piano roll doit-il toujours montrer 12 lignes chromatiques par octave, ou seulement les lignes de la gamme avec un moyen de révéler les notes chromatiques ? Faut-il montrer la gamme et la tonalité à l'apprenant ou les cacher pour en faire une partie du défi ?
6. Le tirage de gamme est-il uniforme sur 12 tonalités et 6 modes, ou pondéré vers les tonalités majeures et mineures naturelles courantes ? La gamme se tire-t-elle par question, par session ou par palier de difficulté ?
7. Les règles de réalisme sont-elles bonnes, en particulier le retour après saut, le degré final stable, le plateau maximal de deux notes et la suite directionnelle maximale de cinq ? Les notes répétées doivent-elles faciliter la difficulté ou compter comme une caractéristique de contour de plus ?
8. Les longues suites conjointes rendent-elles la dictée plus facile (pente prévisible) ou plus difficile (longueur de mémoire) ? Le score actuel traite les virages comme de la difficulté et reproduit de longues suites à cible basse.
9. Le générateur doit-il ajouter la répétition de motif ou les séquences (par exemple une phrase répétée un degré plus haut), réalistes et porteuses de charge mémoire sans augmenter la taille des intervalles ?
10. Comment valider le score ? Une progression destinée aux apprenants demande des données de précision à la première tentative et de temps de réponse par caractéristique, pas seulement une vérification de cohérence interne.
