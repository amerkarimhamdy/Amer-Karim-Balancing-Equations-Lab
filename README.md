# Amer Karim — Balancing Equations Lab

The page is Arabic throughout: heading, labels, hints, the result rows, the example buttons and every
refusal message. Formulas and the arrow stay Latin, inside left-to-right spans.

Type a chemical equation and the page finds the smallest whole-number
coefficients that conserve every element, exactly.

Live page: <https://amerkarimhamdy.github.io/Amer-Karim-Balancing-Equations-Lab/>

## What it does

- reads formulas the way they are written, brackets included: Al2(SO4)3,
  Ca(OH)2;
- turns the equation into one equation per element and solves them in exact
  fractions, then scales the answer to the smallest whole numbers;
- shows the balanced equation, the coefficients and the elements it checked;
- refuses an equation that has no single balance, with a reason, instead of
  printing something that only nearly works.

Examples it handles: `H2 + O2 -> H2O`, `CH4 + O2 -> CO2 + H2O`,
`Al + H2SO4 -> Al2(SO4)3 + H2`, `Ca(OH)2 + HCl -> CaCl2 + H2O`,
`KClO3 -> KCl + O2`, `Fe + O2 -> Fe2O3`. The unicode arrow works too.

## What it does not do

It does not know whether a reaction actually happens, or what the products
should be: you type both sides. It does not do ionic equations, charges, or
states. It knows the 30 elements on the Thanawiya sheet, and refuses any other
element by name.

## Why the numbers can be trusted

`lib.js` holds the parser and the exact solver and is loaded by both the page and
the test suite. The suite checks the element counts including brackets, six
balances against their expected coefficients, combustion equations, that a
coefficient typed by hand is ignored and recomputed, the unicode arrow, the
refusals (no arrow, nothing on one side, an unknown element, an equation with no
balance), and, for five equations, that the coefficients it produced really do
conserve every element, counted independently from the formulas.

## Run it

```sh
git clone https://github.com/amerkarimhamdy/Amer-Karim-Balancing-Equations-Lab.git
cd Amer-Karim-Balancing-Equations-Lab
node --test        # 9 tests, Node 18 or newer
```

Open `index.html` in a browser. No build step, no network calls.

## Files

- `lib.js` — the formula parser and the exact balancing (UMD: `require("./lib.js")` in Node, `BalanceLib` in the browser).
- `index.html` — the page with worked examples.
- `test/balance.test.mjs` — chemistry tests and page wiring.
- `.github/workflows/ci.yml` — runs the suite on Node 18, 20 and 22.

## Licence

MIT. See `LICENSE`.

Built by Amer Karim.
