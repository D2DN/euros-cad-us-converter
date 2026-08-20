# Convertisseur CAD · USD · EUR

Application React qui affiche simultanément un montant en **dollars canadiens**, **dollars
américains** et **euros**. Chaque champ accepte un vrai calcul (`+ - * /`, parenthèses) et met à jour
les deux autres devises à chaque frappe.

![Aperçu : trois cartes CAD / USD / EUR côte à côte](https://placehold.co/960x260/f6f7fb/6b7280?text=CAD+%C2%B7+USD+%C2%B7+EUR)

## Démarrage

```bash
npm install
npm run dev     # http://localhost:5173
```

| Script            | Rôle                                          |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Serveur de développement Vite (HMR)           |
| `npm run build`   | Build de production dans `dist/`              |
| `npm run preview` | Sert le build de production en local          |
| `npm test`        | Tests unitaires de l'évaluateur (Vitest)      |

## Fonctionnalités

- **Conversion bidirectionnelle instantanée** — saisissez dans n'importe quelle case, les deux
  autres suivent. La devise éditée devient la source du calcul.
- **Calculs dans les champs** — `12,5 * 3`, `(100 + 20) / 2`, `45.90 - 9`, `-5 + 2`… Le champ
  conserve votre expression tant que vous y êtes, puis affiche le résultat quand vous en sortez.
- **Notation française** — la virgule est acceptée comme séparateur décimal (`12,5`), tout comme
  les symboles `×`, `÷`, `x` et `:`.
- **Taux du jour** — récupérés auprès de l'API [Frankfurter](https://frankfurter.app) (données BCE,
  gratuite et sans clé). Hors ligne, l'app bascule sur des taux de secours et le signale.
- **Montants formatés** — sous chaque champ, la valeur dans la locale de la devise
  (`1 234,56 $`, `$1,234.56`, `1 234,56 €`).
- **Design « liquid glass »** — surfaces translucides floutées (`backdrop-filter`), bordures
  spéculaires, coins très arrondis et dégradés animés en arrière-plan, en clair comme en sombre.
- **Thème clair / sombre** automatique selon les préférences système.

## Architecture

```
src/
├── evaluate.js       Parseur d'expressions arithmétiques (sans eval)
├── evaluate.test.js  Tests unitaires du parseur
├── rates.js          Devises, appel API, conversion via la base EUR
├── App.jsx           Interface et propagation entre les trois champs
├── index.css         Styles « liquid glass » et thèmes clair / sombre
└── main.jsx          Point d'entrée React
```

### L'évaluateur

`src/evaluate.js` n'utilise **pas `eval()`** ni `new Function()` : c'est un tokenizer suivi d'une
descente récursive sur cette grammaire, ce qui exclut toute exécution de code arbitraire depuis un
champ de saisie.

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

Une expression invalide laisse simplement les autres champs inchangés et affiche le message sous la
grille — la saisie n'est jamais bloquée en cours de frappe.

### Les taux

Tous les taux sont stockés en base EUR (`{ EUR: 1, CAD: …, USD: … }`) et les conversions passent par
cette base : `convert(montant, de, vers, taux)`. Un rafraîchissement des taux relance le calcul
depuis le dernier champ saisi, pas depuis les valeurs affichées.

## Limite connue

Les montants propagés d'un champ à l'autre sont **arrondis à 2 décimales**. Si vous éditez ensuite
un champ ainsi arrondi, le calcul repart de la valeur affichée : un aller-retour EUR → USD → EUR
peut donc décaler d'un centime.

## Stack

React 19 · Vite 7 · Vitest 3 — aucune dépendance d'exécution en dehors de React.
