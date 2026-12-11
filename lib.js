(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.BalanceLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Exact fractions on BigInt, so a balance is exact and never a rounded guess.
  function gcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { var t = a % b; a = b; b = t; } return a; }
  function frac(n, d) { d = d === undefined ? 1n : d; if (d === 0n) throw new Error('divide by zero'); if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; }
  function fadd(a, b) { return frac(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fsub(a, b) { return frac(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fmul(a, b) { return frac(a.n * b.n, a.d * b.d); }
  function fdiv(a, b) { return frac(a.n * b.d, a.d * b.n); }
  function fzero(a) { return a.n === 0n; }

  var ATOMS = { H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20, Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, K: 39, Ca: 40, Fe: 56, Cu: 63.5, Zn: 65, Br: 80, Ag: 108, I: 127, Ba: 137, Pb: 207, Mn: 55, Cr: 52, Ni: 59 };

  // Element counts for one species, e.g. Ca(OH)2 -> {Ca:1, O:2, H:2}
  function counts(formula) {
    var s = String(formula).replace(/\s+/g, '');
    if (!s) return { ok: false, reason: 'There is an empty species in the equation.' };
    var pos = 0;
    function readNumber() { var st = pos; while (pos < s.length && /[0-9]/.test(s.charAt(pos))) pos++; return pos > st ? Number(s.slice(st, pos)) : 1; }
    function group() {
      var local = {};
      while (pos < s.length && s.charAt(pos) !== ')') {
        var ch = s.charAt(pos);
        if (ch === '(') {
          pos++;
          var inner = group();
          if (!inner.ok) return inner;
          if (s.charAt(pos) !== ')') return { ok: false, reason: 'A bracket is never closed in ' + s + '.' };
          pos++;
          var mult = readNumber();
          Object.keys(inner.counts).forEach(function (k) { local[k] = (local[k] || 0) + inner.counts[k] * mult; });
          continue;
        }
        var m = /^([A-Z][a-z]?)/.exec(s.slice(pos));
        if (!m) return { ok: false, reason: 'I cannot read "' + ch + '" in ' + s + '.' };
        if (!ATOMS[m[1]]) return { ok: false, reason: 'The element ' + m[1] + ' is not in my table.' };
        pos += m[1].length;
        local[m[1]] = (local[m[1]] || 0) + readNumber();
      }
      return { ok: true, counts: local };
    }
    var r = group();
    if (!r.ok) return r;
    if (pos !== s.length) return { ok: false, reason: 'Something is left over at "' + s.slice(pos) + '".' };
    return { ok: true, counts: r.counts, formula: s };
  }

  function species(text) {
    var t = String(text).trim().replace(/^\d+\s*/, ''); // a coefficient typed by hand is ignored
    return counts(t);
  }

  // Balance an equation written as "H2 + O2 -> H2O".
  function balance(equation) {
    var eq = String(equation).replace(/[→⇌]/g, '->').replace(/\s+/g, ' ');
    var sides = eq.split('->');
    if (sides.length !== 2) return { ok: false, reason: 'Write the equation with one arrow, as H2 + O2 -> H2O.' };
    function list(side) { return side.split('+').map(function (s) { return s.trim(); }).filter(function (s) { return s !== ''; }); }
    var left = list(sides[0]), right = list(sides[1]);
    if (!left.length || !right.length) return { ok: false, reason: 'Both sides of the arrow need at least one substance.' };
    var leftCounts = [], rightCounts = [], i;
    var leftNames = [], rightNames = [];
    for (i = 0; i < left.length; i++) { var a = species(left[i]); if (!a.ok) return { ok: false, reason: 'Left side, ' + left[i] + ': ' + a.reason }; leftCounts.push(a.counts); leftNames.push(a.formula); }
    for (i = 0; i < right.length; i++) { var b = species(right[i]); if (!b.ok) return { ok: false, reason: 'Right side, ' + right[i] + ': ' + b.reason }; rightCounts.push(b.counts); rightNames.push(b.formula); }
    var elements = [];
    leftCounts.concat(rightCounts).forEach(function (c) { Object.keys(c).forEach(function (k) { if (elements.indexOf(k) < 0) elements.push(k); }); });
    var cols = left.length + right.length;
    // rows: one per element; left species positive, right species negative
    var M = elements.map(function (el) {
      var row = [];
      leftCounts.forEach(function (c) { row.push(frac(BigInt(c[el] || 0))); });
      rightCounts.forEach(function (c) { row.push(frac(BigInt(-(c[el] || 0)))); });
      return row;
    });
    // Gaussian elimination to reduced row echelon form
    var pivots = [], r = 0;
    for (var c = 0; c < cols && r < M.length; c++) {
      var p = -1;
      for (var k = r; k < M.length; k++) if (!fzero(M[k][c])) { p = k; break; }
      if (p < 0) continue;
      var tmp = M[r]; M[r] = M[p]; M[p] = tmp;
      var pv = M[r][c];
      for (var j = c; j < cols; j++) M[r][j] = fdiv(M[r][j], pv);
      for (var k2 = 0; k2 < M.length; k2++) {
        if (k2 === r || fzero(M[k2][c])) continue;
        var f = M[k2][c];
        for (var j2 = c; j2 < cols; j2++) M[k2][j2] = fsub(M[k2][j2], fmul(f, M[r][j2]));
      }
      pivots.push(c); r++;
    }
    var free = [];
    for (c = 0; c < cols; c++) if (pivots.indexOf(c) < 0) free.push(c);
    if (free.length !== 1) {
      return { ok: false, reason: free.length === 0 ? 'That equation only balances with every coefficient zero, so it is not a reaction.' : 'That equation has more than one way to balance it, so I cannot choose for you.' };
    }
    var f0 = free[0], sol = [];
    for (i = 0; i < cols; i++) sol.push(frac(0n));
    sol[f0] = frac(1n);
    for (i = 0; i < pivots.length; i++) sol[pivots[i]] = fsub(frac(0n), M[i][f0]);
    // scale to the smallest whole numbers
    var lcm = 1n;
    sol.forEach(function (x) { lcm = lcm * x.d / (gcd(lcm, x.d) || 1n); });
    var ints = sol.map(function (x) { return (x.n * lcm) / x.d; });
    var g = ints.reduce(function (acc, v) { return gcd(acc, v); }, 0n);
    if (g !== 0n && g !== 1n) ints = ints.map(function (v) { return v / g; });
    if (ints.some(function (v) { return v <= 0n; })) return { ok: false, reason: 'Those substances do not balance with positive coefficients; check the formulas.' };
    var leftCo = ints.slice(0, left.length).map(function (v) { return v.toString(); });
    var rightCo = ints.slice(left.length).map(function (v) { return v.toString(); });
    function show(list, co) {
      return list.map(function (s, idx) { return (co[idx] === '1' ? '' : co[idx]) + s; }).join(' + ');
    }
    return { ok: true, left: leftCo, right: rightCo, elements: elements, text: show(leftNames, leftCo) + ' -> ' + show(rightNames, rightCo), coefficients: ints.map(function (v) { return v.toString(); }) };
  }

  return { counts: counts, balance: balance, ATOMS: ATOMS };
});
