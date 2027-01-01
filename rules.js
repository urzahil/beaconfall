// Beaconfall rules: map, economy, combat maths and rival lords. No DOM in here, so Node can test it.
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const COST = { m: 1, r: 6, e: 14, keep: 25, tilt: 5 };
const MONTHS = ['Thaw', 'Seedtime', 'Lambing', 'Highwater', 'Haymaking', 'Longlight', 'Reaping', 'Cider', 'Leaf-fall', 'Firstfrost', 'Deepdark', 'Wolfmoon'];
const HEROES = [
  { name: 'Maren Oske', tag: 'Tide-warden. Learned the blade on slick decks.', command: 3, lance: 2, blade: 4, gold: 20, skin: '#c98d66', hair: '#2b1c1a', cloak: '#2f7f86', cut: 1 },
  { name: 'Tobias Fenn', tag: 'Quarry foreman. Crews follow him anywhere.', command: 5, lance: 1, blade: 2, gold: 20, skin: '#e8b995', hair: '#a5502c', cloak: '#6a4a3a', cut: 2 },
  { name: 'Sunniva Karr', tag: 'Horse-breeder. Nobody has unseated her yet.', command: 2, lance: 5, blade: 3, gold: 20, skin: '#f0cdb0', hair: '#e9c46a', cloak: '#8c3b4a', cut: 3 },
  { name: 'Brannoch Iden', tag: 'Ledger-keeper. Starts with a fuller chest.', command: 3, lance: 3, blade: 1, gold: 50, skin: '#8a5a3c', hair: '#15110f', cloak: '#4f5b36', cut: 4 },
];
const HOUSES = [
  { name: 'Lowmere', lord: '', color: '#f2c14e', people: 'Shore' },
  { name: 'Skail', lord: 'Ingrith Skail', color: '#4f9fd0', people: 'Shore', skill: 3 },
  { name: 'Ostrand', lord: 'Jory Ostrand', color: '#ee93a6', people: 'Shore', skill: 2 },
  { name: 'Varrow', lord: 'Corvane Varrow', color: '#d8432b', people: 'Hill', skill: 4 },
  { name: 'Dunmarrow', lord: 'Bettrys Dunmarrow', color: '#8f5fa8', people: 'Hill', skill: 3 },
  { name: 'Pellgrave', lord: 'Aldous Pellgrave', color: '#7d9440', people: 'Hill', skill: 2 },
];
const HEIRS = [['Liesl Skail', 1], ['Ansel Skail', 1], ['Petra Ostrand', 2], ['Rafe Ostrand', 2]];
const WILDS = ['Saltreach', 'Gannet Fell', 'Bittern Moss', 'Cold Anchor', 'Tarnfold', 'Rookhythe', 'Wether Hill', 'Sparwood', 'Long Shingle', 'Grieve Pass', 'Owlbarrow', 'Merrowdown', 'Kelder Bay', 'Mirefield', 'Quern Hollow', 'Pikewater', 'Sallow End', 'Dovecrag', 'Elverstone'];

// skill shifts every rival's rating, gold scales their income, rest is their chance to sit a month out,
// grace is how many months they leave you alone, guard scales keep guards' health and blows.
const LEVELS = {
  easy: { name: 'Gentle', skill: -1, gold: .75, rest: .65, grace: 7, guard: .8 },
  normal: { name: 'Fair', skill: 0, gold: 1, rest: .5, grace: 4, guard: 1 },
  hard: { name: 'Ruthless', skill: 1, gold: 1.4, rest: .3, grace: 6, guard: 1.25 },
};
// outer and inner count the cells in each ring, one of which is sea; seats are the cells that start with a keep.
const SIZES = {
  small: { name: 'Small', outer: 12, inner: 4, seats: [1, 3, 5, 7, 9, 11] },
  medium: { name: 'Medium', outer: 13, inner: 7, seats: [1, 3, 5, 7, 9, 11] },
  large: { name: 'Large', outer: 16, inner: 11, seats: [1, 4, 7, 10, 13, 15] },
};
const landsIn = z => SIZES[z].outer + SIZES[z].inner - 2;

// The isle is a broken ring around a lagoon: a Voronoi diagram where some cells are sea.
function makeMap({ outer, inner, seats }) {
  const jit = i => { const s = Math.sin(i * 91.7 + 4.1) * 4375.5; return (s - Math.floor(s)) - .5; };
  const pts = [], gap = 2.35, ring = (n, rx, ry, j, water, off) => {
    for (let i = 0; i < n; i++) {
      const a = gap + off + i * 2 * Math.PI / n, k = pts.length;
      pts.push({ x: 500 + Math.cos(a) * rx + jit(k) * j, y: 345 + Math.sin(a) * ry + jit(k + 50) * j, sea: water(i) });
    }
  };
  ring(outer, 335, 225, 44, i => i === 0, 0);
  ring(inner, 178, 122, 30, i => i === 0, 0);
  ring(22, 480, 340, 50, () => true, .1);
  pts.push({ x: 495, y: 348, sea: true });
  const cell = i => {
    let poly = [[-80, -80], [1080, -80], [1080, 780], [-80, 780]].map(([x, y]) => ({ x, y, n: -1 }));
    pts.forEach((q, j) => {
      if (j === i) return;
      const p = pts[i], nx = q.x - p.x, ny = q.y - p.y, c = (q.x * q.x + q.y * q.y - p.x * p.x - p.y * p.y) / 2;
      const d = v => v.x * nx + v.y * ny - c, out = [];
      poly.forEach((a, k) => {
        const b = poly[(k + 1) % poly.length], da = d(a), db = d(b);
        const cut = () => { const t = da / (da - db); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; };
        if (da <= 0) out.push(a);
        if (da <= 0 && db > 0) out.push({ ...cut(), n: j });
        if (da > 0 && db <= 0) out.push({ ...cut(), n: a.n });
      });
      poly = out;
    });
    return poly;
  };
  const ids = pts.map((p, i) => p.sea ? -1 : i).filter(i => i >= 0), at = i => ids.indexOf(i);
  return ids.map(i => {
    const poly = cell(i), adj = [];
    let path = '';
    poly.forEach((a, k) => {
      const b = poly[(k + 1) % poly.length], len = Math.hypot(b.x - a.x, b.y - a.y);
      if (at(a.n) >= 0 && len > 14) adj.push(at(a.n));
      // Bend each border at its midpoint; the offset depends only on the pair, so both sides agree.
      const lo = Math.min(i, a.n), hi = Math.max(i, a.n), w = jit(lo * 31 + hi) * Math.min(len * .55, 34), sg = i < a.n ? 1 : -1;
      const mx = (a.x + b.x) / 2 - (b.y - a.y) / (len || 1) * w * sg, my = (a.y + b.y) / 2 + (b.x - a.x) / (len || 1) * w * sg;
      path += `${k ? '' : `M${a.x.toFixed(1)} ${a.y.toFixed(1)}`}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    });
    return { x: pts[i].x, y: pts[i].y, adj, path: path + 'Z', seat: seats.includes(i) };
  });
}
let MAP = makeMap(SIZES.medium);
const useMap = size => { MAP = makeMap(SIZES[size]); };

const host = (m = 0, r = 0, e = 0) => ({ m, r, e });
const power = h => h.m + h.r * 5;
const might = c => .8 + c * .1;

function newGame(hero, level = 'normal', size = 'medium') {
  useMap(size);
  const seats = MAP.map((c, i) => i).filter(i => MAP[i].seat), order = HOUSES.map((h, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); // every house, yours included, gets a random keep
  const wild = [...WILDS];
  const lands = MAP.map((c, i) => {
    const s = seats.indexOf(i), o = s < 0 ? -1 : order[s];
    return { id: i, name: o < 0 ? wild.pop() : HOUSES[o].name + ' Keep', owner: o, seat: o >= 0, keep: o >= 0, inc: o < 0 ? ri(3, 6) : 8, g: o < 0 ? host(ri(5, 13), ri(0, 1)) : host(12, 1) };
  });
  const H = HEROES[hero];
  const houses = HOUSES.map((h, i) => {
    const seat = lands.find(l => l.owner === i).id;
    return { alive: true, seat, loc: seat, gold: i ? 15 : H.gold, host: host(20, 2, 0), command: i ? h.skill + LEVELS[level].skill : H.command };
  });
  return { v: 1, level, size, turn: 0, hero, lance: H.lance, blade: H.blade, lands, houses, favours: 3, spouse: null, captive: null, log: ['The High Steward is dead and the six beacons are dark.'] };
}

const owned = (S, h) => S.lands.filter(l => l.owner === h);
const income = (S, h) => owned(S, h).reduce((n, l) => n + l.inc, 0);
const frontier = (S, h) => S.lands.filter(l => l.owner !== h && MAP[l.id].adj.some(n => S.lands[n].owner === h));
const seatsOf = (S, h) => S.lands.filter(l => l.seat && l.owner === h).length;
const won = S => seatsOf(S, 0) === 6;
const say = (S, t) => { S.log.unshift(t); S.log.length = Math.min(S.log.length, 40); };

// Everyone defending a land: its garrison, plus the owner's host if camped there.
function defenders(S, l) {
  const h = S.houses[l.owner], H = h && h.loc === l.id ? h.host : host();
  return { m: l.g.m + H.m, r: l.g.r + H.r, e: l.g.e + H.e };
}
function settleDefenders(S, l, D) {
  const h = S.houses[l.owner];
  if (!h || h.loc !== l.id) { l.g = { ...D }; return; }
  for (const k of ['m', 'r', 'e']) {
    const all = l.g[k] + h.host[k], g = all ? Math.round(D[k] * l.g[k] / all) : 0;
    l.g[k] = g; h.host[k] = D[k] - g;
  }
}

const BEATS = { charge: 'flank', hold: 'charge', flank: 'hold' };
function edge(a, b) {
  if (b === 'volley') return a === 'charge' ? 1.35 : 1;
  if (a === 'volley') return .7;
  return BEATS[a] === b ? 1.5 : BEATS[b] === a ? .6 : 1;
}
function hurt(h, d) {
  d = Math.round(d);
  const k = Math.min(h.r, Math.floor(d * .35 / 5)); h.r -= k; d -= k * 5;
  const m = Math.min(h.m, d); h.m -= m; d -= m;
  const r = Math.min(h.r, Math.ceil(d / 5)); h.r -= r;
  return { m, r: k + r };
}
// One exchange. Both blows are worked out before either lands.
function exchange(A, B, ta, tb, ma, mb) {
  const blow = (x, y, tx, ty, mx) => Math.max(1, (power(x) * .2 * edge(tx, ty) + (tx === 'volley' ? x.e * 5 : 0)) * mx * rnd(.85, 1.15));
  const a = blow(A, B, ta, tb, ma), b = blow(B, A, tb, ta, mb);
  return { lostB: hurt(B, a), lostA: hurt(A, b) };
}
const broken = (h, start) => power(h) <= start * .2;
function autoBattle(A, B, ma, mb) {
  const a = power(A), b = power(B), T = Object.keys(BEATS);
  while (!broken(A, a) && !broken(B, b)) exchange(A, B, pick(T), pick(T), ma, mb);
  return broken(B, b) ? 'win' : 'lose';
}

// Hand a land to house h. Returns the index of a house that fell because of it, or -1.
function conquer(S, l, h) {
  const prev = l.owner, P = S.houses[prev];
  l.owner = h; l.g = host();
  if (!P) return -1;
  const refuge = owned(S, prev).find(x => x.keep) || (prev === 0 ? null : undefined);
  if (P.seat === l.id) {
    if (prev === 0 && refuge) { P.seat = refuge.id; }
    else {
      P.alive = false; if (h >= 0) S.houses[h].gold += P.gold; P.gold = 0; P.host = host();
      owned(S, prev).forEach(x => { x.owner = -1; if (!x.g.m) x.g.m = 4; });
      return prev;
    }
  }
  if (P.loc === l.id) P.loc = P.seat;
  return -1;
}

const wallBonus = blocks => 1 + .12 * blocks;

// hooks.defend(h, land, A, D, bonus) lets the player fight; it resolves to 'win' when the attacker wins.
async function rivalTurn(S, h, hooks) {
  const H = S.houses[h]; if (!H.alive) return;
  const V = LEVELS[S.level];
  H.gold += Math.round(income(S, h) * V.gold);
  if (H.host.e < 2 && H.gold >= COST.e + 6 && Math.random() < .4) { H.host.e++; H.gold -= COST.e; }
  // A house can only feed so large a host; gold past that piles up and is worth raiding.
  const room = Math.max(0, Math.round((45 + income(S, h) * 4) * V.gold) - power(H.host));
  const r = Math.min(Math.floor(H.gold * .4 / COST.r), Math.floor(room / 10)); H.host.r += r; H.gold -= r * COST.r;
  const m = Math.min(Math.floor(H.gold * .7), room - r * 5); H.host.m += m; H.gold -= m;
  const home = S.lands[H.seat];
  if (home.g.m < 12 + S.turn) { const k = Math.min(4, H.host.m, 12 + S.turn - home.g.m); home.g.m += k; H.host.m -= k; }

  const kin = o => o >= 0 && HOUSES[o].people === HOUSES[h].people;
  const T = frontier(S, h).filter(l => (!l.keep || H.host.e) && (l.owner !== 0 || S.turn >= V.grace))
    .map(l => ({ l, w: power(defenders(S, l)) * (l.keep ? 1.35 : 1) * (kin(l.owner) ? 1.7 : 1) * rnd(.8, 1.3) })).sort((a, b) => a.w - b.w)[0];
  if (!T || power(H.host) * might(H.command) < T.w * 1.2 + 4 || Math.random() < V.rest) return;
  const l = T.l, old = l.owner, D = defenders(S, l), bonus = l.keep ? wallBonus(ri(1, 4)) : 1, B = S.houses[old];
  let res = 'win';
  if (power(D)) {
    res = old === 0 ? await hooks.defend(h, l, H.host, D, bonus)
      : autoBattle(H.host, D, might(H.command), might(B ? B.command : 1) * bonus);
  }
  if (res === 'win') {
    if (B && B.loc === l.id) B.host = old === 0 ? D : host();
    const fell = conquer(S, l, h), k = Math.floor(H.host.m / 5); l.g.m = k; H.host.m -= k;
    say(S, `${HOUSES[h].name} takes ${l.name}${old >= 0 ? ' from ' + HOUSES[old].name : ''}.` + (fell > 0 ? ` House ${HOUSES[fell].name} is broken.` : ''));
  } else { settleDefenders(S, l, D); if (old >= 0) say(S, `${HOUSES[old].name} throws ${HOUSES[h].name} back from ${l.name}.`); }
}

function levies(S) { S.lands.forEach(l => { if (l.g.m < (l.keep ? 14 : 8)) l.g.m++; }); }

if (typeof module !== 'undefined') module.exports = { get MAP() { return MAP; }, SIZES, LEVELS, landsIn, HEROES, HOUSES, newGame, power, host, hurt, exchange, edge, autoBattle, conquer, rivalTurn, levies, frontier, owned, seatsOf, won, defenders, settleDefenders, might, income };
