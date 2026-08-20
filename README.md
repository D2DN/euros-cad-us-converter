# Convertisseur CAD · USD · EUR

Application web d'un seul fichier — [index.html](index.html) — qui affiche simultanément un montant
en **dollars canadiens**, **dollars américains** et **euros**. Chaque champ accepte un vrai calcul
(`+ - * /`, parenthèses) et met à jour les deux autres devises à chaque frappe.

## Utilisation

Ouvrez `index.html` dans un navigateur : double-clic, ou glissez le fichier dans une fenêtre.
Aucune installation, aucune dépendance, aucune étape de build.

Pour le servir en local (utile si votre navigateur restreint les requêtes réseau depuis `file://`) :

```bash
python3 -m http.server 8000   # puis http://localhost:8000
```

## Fonctionnalités

- **Conversion bidirectionnelle instantanée** — saisissez dans n'importe quelle case, les deux
  autres suivent. La devise éditée devient la source du calcul.
- **Calculs dans les champs** — `12,5 * 3`, `(100 + 20) / 2`, `45.90 - 9`, `-5 + 2`… Le champ
  conserve votre expression tant que vous y êtes, puis affiche le résultat quand vous en sortez.
- **Notation française** — la virgule est acceptée comme séparateur décimal (`12,5`), tout comme
  les symboles `×`, `÷`, `x` et `:`.
- **Saisie chiffres et opérateurs uniquement** — les champs déclarent `inputmode="decimal"`, donc
  le pavé numérique s'ouvre sur mobile, et tout caractère hors `0-9 . , + - * / % ( )` est refusé,
  à la frappe comme au collage.
- **Barre d'opérateurs sur mobile** — le pavé numérique n'offre ni opérateurs ni parenthèses : une
  barre de verre flottante (`( ) + − × ÷ ⌫`) apparaît au-dessus du clavier logiciel quand un champ
  est actif. La touche Entrée valide le calcul et referme le clavier.
- **Taux du jour** — récupérés auprès de l'API [Frankfurter](https://frankfurter.app) (données BCE,
  gratuite et sans clé). Hors ligne, l'app bascule sur des taux de secours et le signale.
- **Montants formatés** — sous chaque champ, la valeur dans la locale de la devise
  (`1 234,56 $`, `$1,234.56`, `1 234,56 €`).
- **Design « liquid glass »** — surfaces translucides floutées (`backdrop-filter`), bordures
  spéculaires, coins très arrondis et dégradés animés en arrière-plan, en clair comme en sombre.
- **Thème clair / sombre** automatique selon les préférences système.

## Structure du fichier

`index.html` contient tout : le balisage, le `<style>` et le `<script>`. Le script est découpé en
cinq sections commentées.

| Section          | Rôle                                                     |
| ---------------- | -------------------------------------------------------- |
| 1. Devises       | Liste des devises (son ordre pilote l'affichage), taux   |
| 2. Évaluateur    | Tokenizer + parseur d'expressions arithmétiques          |
| 3. Formatage     | Valeurs réinjectables dans un champ, montants localisés  |
| 4. Interface     | Filtrage de la saisie, cartes, propagation               |
| 5. Taux du jour  | Appel réseau, repli hors ligne, recalcul                 |
| 6. Barre mobile  | Insertion des opérateurs au-dessus du clavier logiciel   |

### L'évaluateur

Il n'utilise **pas `eval()`** ni `new Function()` : c'est un tokenizer suivi d'une descente
récursive sur cette grammaire, ce qui exclut toute exécution de code arbitraire depuis un champ de
saisie.

```
expression := terme (('+' | '-') terme)*
terme      := unaire (('*' | '/' | '%') unaire)*
unaire     := ('+' | '-') unaire | primaire
primaire   := nombre | '(' expression ')'
```

Il renvoie un résultat explicite plutôt que de lever une exception :

```js
evaluate('(2 + 3) * 4') // { ok: true,  value: 20 }
evaluate('   ')         // { ok: true,  value: null }
evaluate('2 +')         // { ok: false, error: 'Expression incomplète' }
evaluate('1 / 0')       // { ok: false, error: 'Résultat non fini (division par zéro ?)' }
```

Une expression invalide laisse les autres champs inchangés et affiche le message sous la grille —
la saisie n'est jamais bloquée en cours de frappe.

### Les taux

Tous les taux sont stockés en base EUR (`{ EUR: 1, CAD: …, USD: … }`) et les conversions passent par
cette base : `convert(montant, de, vers)`. Un rafraîchissement des taux relance le calcul depuis le
dernier champ saisi, pas depuis les valeurs affichées.

### La saisie sur mobile

`inputmode="decimal"` ouvre le pavé numérique, mais celui-ci ne propose aucun opérateur : la barre
`.opbar` les insère au curseur via `setRangeText`. Elle réagit à `pointerdown` avec un
`preventDefault()`, sinon le champ perdrait le focus et l'expression serait évaluée en cours de
saisie. Sur iOS le clavier recouvre le bas de la fenêtre, donc la barre est remontée de la hauteur
mesurée avec `visualViewport`. Elle ne s'affiche que sous `(hover: none)` ou en dessous de 640px de
large — inutile avec un vrai clavier.

Le filtrage, lui, ne dépend pas du clavier : `enforce()` nettoie la valeur à chaque événement
`input` et restaure la position du curseur, ce qui couvre aussi le collage et le glisser-déposer.

### Changer l'ordre des cartes

C'est l'ordre du tableau `CURRENCIES`, en tête du script, qui détermine l'ordre d'affichage — et
la première entrée est la carte sélectionnée au démarrage.

## Limite connue

Les montants propagés d'un champ à l'autre sont **arrondis à 2 décimales**. Si vous éditez ensuite
un champ ainsi arrondi, le calcul repart de la valeur affichée : un aller-retour CAD → EUR → CAD
peut donc décaler d'un centime.
