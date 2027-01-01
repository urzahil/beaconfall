// Run: node rules.test.js
const assert = require('assert'), R = require('./rules.js');

for (const size in R.SIZES) {
R.newGame(0, 'normal', size);
assert.equal(R.MAP.length, R.landsIn(size)); assert.equal(R.MAP.filter(c => c.seat).length, 6);
R.MAP.forEach(c => c.seat && c.adj.forEach(n => assert(!R.MAP[n].seat, size + ': two keeps share a border')));
R.MAP.forEach((c, i) => { assert(c.adj.length, 'land ' + i + ' is cut off'); c.adj.forEach(n => assert(R.MAP[n].adj.includes(i), 'one-way border')); });
const seen = new Set([0]); for (const i of seen) R.MAP[i].adj.forEach(n => seen.add(n));
assert.equal(seen.size, R.MAP.length, 'map is not connected');
}

assert.equal(new Set(Array.from({ length: 300 }, () => R.newGame(0).houses[0].seat)).size, 6, 'the player can start at any keep');

const h = R.host(10, 3); R.hurt(h, 9999); assert.deepEqual(h, R.host(0, 0));
assert(R.edge('charge', 'flank') > 1 && R.edge('flank', 'charge') < 1 && R.edge('hold', 'charge') > 1 && R.edge('flank', 'hold') > 1);

{ // garrison + host split back without losing anyone
  const S = R.newGame(0), l = S.lands[S.houses[0].seat]; R.settleDefenders(S, l, R.host(9, 1, 0));
  assert.equal(l.g.m + S.houses[0].host.m, 9); assert.equal(l.g.r + S.houses[0].host.r, 1);
}
{ // losing the only keep ends a house; a second keep saves the player
  const S = R.newGame(0); assert.equal(R.conquer(S, S.lands[S.houses[0].seat], 3), 0); assert(!S.houses[0].alive);
  const T = R.newGame(0), x = T.lands.find(l => l.owner < 0); x.owner = 0; x.keep = true;
  assert.equal(R.conquer(T, T.lands[T.houses[0].seat], 3), -1); assert.equal(T.houses[0].seat, x.id); assert(T.houses[0].alive);
}
(async () => {
  let lost = 0; const N = 300, free = [];
  for (let g = 0; g < N; g++) {
    const S = R.newGame(g % 4, Object.keys(R.LEVELS)[g % 3], Object.keys(R.SIZES)[Math.floor(g / 3) % 3]);
    for (S.turn = 0; S.turn < 60 && S.houses[0].alive; S.turn++) {
      for (let i = 1; i < 6; i++) if (S.houses[0].alive) await R.rivalTurn(S, i, { defend: async (k, l, A, D, b) => R.autoBattle(A, D, 1, b) });
      R.levies(S);
      for (const l of S.lands) { assert(['m', 'r', 'e'].every(k => Number.isInteger(l.g[k]) && l.g[k] >= 0), JSON.stringify(l)); assert(l.owner < 0 || S.houses[l.owner].alive, 'dead house owns land'); }
      S.houses.forEach(x => assert(x.gold >= 0 && ['m', 'r', 'e'].every(k => Number.isInteger(x.host[k]) && x.host[k] >= 0)));
      if (S.turn === 8) free.push(R.owned(S, -1).length);
    }
    if (!S.houses[0].alive) lost++;
  }
  console.log(`ok. Idle player falls in ${lost}/${N} games; free lands left at month 9: ${(free.reduce((a, b) => a + b, 0) / free.length).toFixed(1)}`);
})();
