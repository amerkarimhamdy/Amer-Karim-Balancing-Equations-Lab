import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const B = require("../lib.js");

test("element counts for a species", () => {
  assert.deepEqual(B.counts("H2O").counts, { H: 2, O: 1 });
  assert.deepEqual(B.counts("Ca(OH)2").counts, { Ca: 1, O: 2, H: 2 });
  assert.deepEqual(B.counts("Al2(SO4)3").counts, { Al: 2, S: 3, O: 12 });
  assert.equal(B.counts("Xx2").ok, false);
});

test("simple balances", () => {
  assert.equal(B.balance("H2 + O2 -> H2O").text, "2H2 + O2 -> 2H2O");
  assert.equal(B.balance("H2 + O2 -> H2O").left.join(","), "2,1");
  assert.equal(B.balance("Na + Cl2 -> NaCl").text, "2Na + Cl2 -> 2NaCl");
  assert.equal(B.balance("Mg + O2 -> MgO").text, "2Mg + O2 -> 2MgO");
});

test("balances with three substances and brackets", () => {
  assert.equal(B.balance("Al + H2SO4 -> Al2(SO4)3 + H2").text, "2Al + 3H2SO4 -> Al2(SO4)3 + 3H2");
  assert.equal(B.balance("Ca(OH)2 + HCl -> CaCl2 + H2O").text, "Ca(OH)2 + 2HCl -> CaCl2 + 2H2O");
});

test("combustion balances", () => {
  assert.equal(B.balance("CH4 + O2 -> CO2 + H2O").text, "CH4 + 2O2 -> CO2 + 2H2O");
  assert.equal(B.balance("C3H8 + O2 -> CO2 + H2O").text, "C3H8 + 5O2 -> 3CO2 + 4H2O");
});

test("a coefficient typed by hand is ignored and the balance is recomputed", () => {
  assert.equal(B.balance("2H2 + O2 -> 2H2O").text, "2H2 + O2 -> 2H2O");
  assert.equal(B.balance("1H2 + 1O2 -> 1H2O").text, "2H2 + O2 -> 2H2O");
});

test("the unicode arrow and extra spaces work too", () => {
  assert.equal(B.balance("H2  +  O2  →  H2O").text, "2H2 + O2 -> 2H2O");
});

test("an equation that cannot be balanced is refused with a reason", () => {
  const r = B.balance("H2 + O2 -> CO2");
  assert.equal(r.ok, false);
  assert.match(r.reason, /every coefficient zero|positive coefficients|more than one way/);
  assert.equal(B.balance("H2O").ok, false, "no arrow");
  assert.equal(B.balance("-> H2O").ok, false, "nothing on the left");
  assert.equal(B.balance("H2 + -> H2O").ok, false);
  assert.match(B.balance("Xx -> H2").reason, /not in my table/);
});

test("the coefficients really do conserve every element", () => {
  const cases = ["Fe + O2 -> Fe2O3", "KClO3 -> KCl + O2", "N2 + H2 -> NH3", "C2H6 + O2 -> CO2 + H2O", "Zn + HCl -> ZnCl2 + H2"];
  for (const eq of cases) {
    const r = B.balance(eq);
    assert.equal(r.ok, true, eq + ': ' + r.reason);
    const [lhs, rhs] = eq.split("->").map((s) => s.split("+").map((x) => x.trim()));
    const totals = (side, co) => side.reduce((acc, f, i) => {
      const c = B.counts(f).counts;
      Object.keys(c).forEach((k) => { acc[k] = (acc[k] || 0) + c[k] * Number(co[i]); });
      return acc;
    }, {});
    assert.deepEqual(totals(lhs, r.left), totals(rhs, r.right), eq + ' does not conserve');
  }
});

test("the page loads the same library the tests run", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const lib = readFileSync(new URL("../lib.js", import.meta.url), "utf8");
  assert.match(html, /<script src="lib\.js"><\/script>/);
  assert.match(lib, /root\.BalanceLib = api/);
  assert.match(html, /BalanceLib\.balance\(/);
  assert.match(html, /Amer Karim/);
});
