// Plays full games of the real index.html with simple bots, and checks rules and balance.
//   node tests/balance.js [games per bot, default 400]
// To try a number without editing balance.js:
//   TUNE='BALANCE.growth.baseline = 1' node tests/balance.js
// No packages needed: the page's scripts run against a minimal stand-in for the browser.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const os = require('os');
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const root = path.join(__dirname, '..');
const GAMES = Number(process.argv[2]) || 400;

// ---- Load the game
const elements = {};
function element() {
  const classes = new Set();
  return {
    style: {}, dataset: {}, value: '', textContent: '', innerHTML: '', onclick: null,
    classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) },
    appendChild() {}, addEventListener() {}, focus() {}, querySelectorAll: () => []
  };
}
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const screens = [...html.matchAll(/id="([\w-]+)" class="screen/g)].map(m => m[1]);
const get = id => elements[id] || (elements[id] = element());
const document = {
  getElementById: id => { assert(html.includes(`id="${id}"`), `no element with id ${id}`); return get(id); },
  createElement: element,
  querySelectorAll: sel => (sel === '.screen' ? screens.map(get) : [])
};
let seed = 1;
const random = () => { // mulberry32: the same games on every run
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const ctx = vm.createContext({ document, setTimeout() {}, location: {}, console });
ctx.seededRandom = random;
vm.runInContext('Math.random = seededRandom', ctx);
for (const m of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g))
  vm.runInContext(m[1] ? fs.readFileSync(path.join(root, m[1]), 'utf8') : m[2], ctx, { filename: m[1] || 'index.html' });
if (process.env.TUNE) vm.runInContext(process.env.TUNE, ctx);

// ---- Bots (run inside the game's own scope)
vm.runInContext(`
const START = JSON.stringify(gameState);
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const overLimit = () => { const i = getIncomeForTax(budgetDraft.taxPolicy); return sum(budgetDraft.portfolios) - i > Math.round(i * BALANCE.maxDeficitShare); };
function trimTo(limit) {
  while (sum(budgetDraft.portfolios) > limit()) {
    const k = Object.keys(PORTFOLIOS).sort((a, b) => budgetDraft.portfolios[b] - budgetDraft.portfolios[a])[0];
    budgetDraft.portfolios[k] -= BUDGET_STEP;
  }
}
const income = () => getIncomeForTax(budgetDraft.taxPolicy);
const spendingCap = () => income() + Math.round(income() * BALANCE.maxDeficitShare);
const scaleTo = total => { const t = sum(budgetDraft.portfolios); for (const k in PORTFOLIOS) budgetDraft.portfolios[k] = Math.floor(budgetDraft.portfolios[k] / t * total / BUDGET_STEP) * BUDGET_STEP; };
const pickRandom = e => Math.floor(Math.random() * e.options.length);
// Weighs cash, growth and the approval of each faction by its size
function pickWell(e) {
  const score = o => { const f = o.effects; let s = (f.growth || 0) * 1.5 + (f.lastingGrowth || 0) * 20 + (f.treasury || 0) / 1e6 * (gameState.treasury < 15e6 ? 3 : 0.8) - (f.imfLoan ? 6 : 0);
    for (const k in f.approval || {}) s += f.approval[k] * gameState.factions[k].size / 25; return s; };
  return e.options.map(score).reduce((best, s, i, all) => (s > all[best] ? i : best), 0);
}
// Tries small budget changes and keeps those that help most
function planBudget() {
  const value = () => {
    const a = policyApproval(budgetDraft.portfolios, budgetDraft.taxPolicy); let v = targetGrowth(budgetDraft.portfolios, budgetDraft.taxPolicy) * 4;
    for (const k in a) v += a[k] * gameState.factions[k].size / 25;
    const balance = income() - sum(budgetDraft.portfolios);
    return v - (balance < 0 ? -balance / 1e6 * (gameState.treasury > 30e6 ? 0.3 : 5) : 0) - (overLimit() ? 1e6 : 0);
  };
  let best = null;
  for (const tax in BALANCE.tax) {
    budgetDraft.taxPolicy = tax; budgetDraft.portfolios = { ...gameState.portfolios }; trimTo(income);
    for (let improved = true; improved;) {
      improved = false; let v = value(), move = null;
      for (const k in PORTFOLIOS) for (const d of [-BUDGET_STEP, BUDGET_STEP]) {
        if (budgetDraft.portfolios[k] + d < 0) continue;
        budgetDraft.portfolios[k] += d; const n = value(); budgetDraft.portfolios[k] -= d;
        if (n > v + 1e-9) { v = n; move = [k, d]; }
      }
      if (move) { budgetDraft.portfolios[move[0]] += move[1]; improved = true; }
    }
    const v = value(); if (!best || v > best.v) best = { v, tax, p: { ...budgetDraft.portfolios } };
  }
  budgetDraft.taxPolicy = best.tax; budgetDraft.portfolios = best.p;
}
const BOTS = {
  careless:    [pickRandom, () => { trimTo(spendingCap); }],
  sensible:    [pickWell,   () => { scaleTo(income()); }],
  planner:     [pickWell,   planBudget],
  spendthrift: [pickWell,   () => { scaleTo(spendingCap()); }],
  pump:        [pickWell,   () => { scaleTo(gameState.pumped ? income() * 0.6 : spendingCap()); gameState.pumped = !gameState.pumped; }],
  miser:       [pickWell,   () => { scaleTo(income() * 0.5); }]
};
function playGame(bot) {
  const [pick, budget] = BOTS[bot];
  gameState = JSON.parse(START); initFactions(); showScreen('main-screen');
  const on = id => document.getElementById(id).classList.contains('active');
  for (let step = 0; step < 2000; step++) {
    if (on('main-screen')) nextTurn();
    else if (on('election-screen')) document.getElementById('election-continue-btn').onclick();
    else if (on('coalition-screen')) {
      const will = getCoalitionWillingness(), seats = k => gameState.parliament[k].seats;
      const willing = Object.keys(will).filter(k => will[k].willing);
      for (let m = 1; m < 1 << willing.length; m++) {
        const c = willing.filter((_, i) => m >> i & 1);
        if (c.some(a => c.some(b => will[a].incompatible.includes(b)))) continue;
        if (seats('workers') + c.reduce((s, k) => s + seats(k), 0) >= MAJORITY) { coalitionSelection = c; break; }
      }
      confirmCoalition();
    }
    else if (on('budget-screen')) { budget(); updateBudgetSummary(); if (document.getElementById('budget-confirm-btn').disabled) throw new Error(bot + ' made an illegal budget'); confirmBudget(); }
    else if (on('event-screen')) resolveEvent(pick(gameState.pendingEvent));
    else if (on('gameover-screen')) {
      const msg = document.getElementById('gameover-msg').textContent;
      const won = document.getElementById('gameover-title').textContent !== 'GAME OVER';
      return { won, turn: gameState.turn, score: won ? calculateScore() : null, sizes: Object.values(gameState.factions).reduce((s, f) => s + f.size, 0),
        end: won ? 'won' : /TREASURY/.test(msg) ? 'bankrupt' : /PALACE/.test(msg) ? 'overthrown' : 'voted out', growth: gameState.economicGrowth, approval: averageApproval() };
    }
  }
  throw new Error('game never ended');
}`, ctx);

// ---- Play: one thread per batch of games
if (!isMainThread) {
  seed = workerData.seed;
  parentPort.postMessage(Array.from({ length: workerData.games }, () => vm.runInContext(`playGame('${workerData.bot}')`, ctx)));
  return;
}

async function playAll() {
  const BATCH = 50, jobs = [], results = {};
  for (const bot of vm.runInContext('Object.keys(BOTS)', ctx)) {
    results[bot] = [];
    for (let n = 0; n < GAMES; n += BATCH) jobs.push({ bot, games: Math.min(BATCH, GAMES - n), seed: n + 1 });
  }
  const next = async () => {
    for (let job; (job = jobs.shift());) {
      results[job.bot].push(...await new Promise((resolve, reject) => {
        new Worker(__filename, { workerData: job }).once('message', resolve).once('error', reject);
      }));
    }
  };
  await Promise.all(Array.from({ length: os.cpus().length }, next));
  return results;
}

function report(results) {
  const rate = {};
  console.log(`${GAMES} games per bot`);
  for (const bot in results) {
    const games = results[bot];
    const median = a => a.sort((x, y) => x - y)[a.length >> 1];
    const ends = {}, exits = {};
    games.forEach(g => { ends[g.end] = (ends[g.end] || 0) + 1; if (!g.won) { const y = Math.ceil(g.turn / 12); exits[y] = (exits[y] || 0) + 1; } });
    rate[bot] = games.filter(g => g.won).length / games.length;
    games.forEach(g => { assert.equal(g.sizes, 100); assert(g.turn <= 240); assert(Number.isFinite(g.growth)); });
    const scores = games.filter(g => g.won).map(g => g.score);
    console.log(bot.padEnd(12), `won ${Math.round(rate[bot] * 100)}%`.padEnd(9),
      `score ${scores.length ? `${Math.min(...scores)}/${median(scores)}/${Math.max(...scores)}` : '-'}`.padEnd(16), JSON.stringify(ends), 'lost by year', JSON.stringify(exits));
  }
  return rate;
}

// ---- Rules
const run = code => vm.runInContext(code, ctx);
run(`gameState = JSON.parse(START); initFactions(); budgetDraft = { taxPolicy: 'normal', portfolios: { ...gameState.portfolios } };`);
const swing = run(`(() => {
  const before = targetGrowth(); const approval = JSON.stringify(gameState.factions);
  for (const [k, tax] of [[1.2, 'high'], [1, 'normal']]) { for (const pk in PORTFOLIOS) budgetDraft.portfolios[pk] = PORTFOLIOS[pk].default * k; budgetDraft.taxPolicy = tax; confirmBudget(); }
  return [before, targetGrowth(), approval, JSON.stringify(gameState.factions)]; })()`);
assert.equal(swing[0], swing[1], 'raising then cutting spending must not change growth');
JSON.parse(swing[2]).liberals && Object.entries(JSON.parse(swing[2])).forEach(([k, f]) => {
  if (f.approval > 15 && f.approval < 85) assert(Math.abs(f.approval - JSON.parse(swing[3])[k].approval) < 1e-6, `${k} approval must return`);
});
run(`gameState = JSON.parse(START); initFactions(); gameState.budgetSet = true; gameState.turn = 36; gameState.nextElectionTurn = 37; gameState.treasury = -5e7; showScreen('main-screen'); nextTurn();`);
assert(get('election-screen').classList.contains('active'), 'a bankrupt government must still face the voters');
assert.equal(run('formatMoney(999999)'), '$1.0M');

// ---- Balance targets
playAll().then(report).then(rate => {
assert(rate.careless <= 0.25, 'careless play should usually lose');
assert(rate.sensible >= 0.35 && rate.sensible <= 0.65, 'good play should win about half the time');
assert(rate.planner > rate.sensible, 'planning the budget should pay off');
for (const bot of ['spendthrift', 'pump', 'miser']) assert(rate[bot] < rate.sensible, `${bot} should not beat sensible play`);
console.log('All checks passed');
}).catch(e => { console.error(e.message); process.exitCode = 1; });
