// Стенд: N партий, убийца и детектив — из старой (baseline) или новой сборки.
// node scripts/bot-bench.mjs N [killer=old|new] [det=old|new] [json]
// «old» — сборка shared, скопированная в папку из BASELINE (по умолчанию ./bench-baseline/dist).
// Перед запуском: npm run build:shared
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const NEW = require(new URL('../packages/shared/dist/index.js', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const wantsOld = process.argv[3] === 'old' || process.argv[4] === 'old';
const OLD = wantsOld ? require(require('node:path').resolve(process.env.BASELINE ?? 'bench-baseline/dist', 'index.js')) : NEW;

const N = +process.argv[2] || 500;
const ks = process.argv[3] === 'old' ? OLD : NEW;
const ds = process.argv[4] === 'old' ? OLD : NEW;
const E = NEW;

const tot = { n: 0, det: 0, job: 0, mot: 0, open: 0, one: 0, tok: 0, q: 0, diner: 0, hosp: 0, fire: 0, early: 0, sixRounds: 0, decline: 0, ms: 0 };
const by = {};
for (let g = 0; g < N; g++) {
  let st = E.createGame('b' + g);
  let steps = 0, open = null;
  const cnt = { tok: 0, q: 0, diner: 0, hosp: 0, fire: 0 };
  while (st.phase !== 'finished' && steps++ < 4000) {
    let moved = false;
    for (const role of ['killer', 'detective']) {
      const t0 = performance.now();
      const cmd = (role === 'killer' ? ks : ds).decideBotCommand(st, role);
      tot.ms += performance.now() - t0;
      if (!cmd) continue;
      if (cmd.type === 'detective:accuse') open = NEW.detectiveBot.motiveScores(st).filter(s => s.consistent).length;
      const r = E.applyCommand(st, role, cmd);
      if (r.ok === false) { console.error('REJECT', role, cmd.type, r.error); continue; }
      if (cmd.type === 'detective:useBuilding') {
        const k = cmd.payload.kind; if (k === 'police') cnt.tok++; else if (k === 'diner') cnt.diner++; else if (k === 'hospital') cnt.hosp++; else if (k === 'fire') cnt.fire++;
      }
      if (cmd.type === 'detective:question') cnt.q++;
      st = r.state; moved = true; break;
    }
    if (!moved) { console.error('STUCK', st.phase); break; }
  }
  if (st.phase !== 'finished') continue;
  const m = st.killer.motiveId;
  const b = (by[m] ??= { n: 0, det: 0, mot: 0 });
  tot.n++; b.n++;
  if (st.winner === 'detective') { tot.det++; b.det++; }
  if (st.accusation?.jobCorrect) tot.job++;
  if (st.accusation?.motiveCorrect) { tot.mot++; b.mot++; }
  if (st.accusation && st.killsCount < 5) tot.early++;
  if (!st.accusation) tot.sixRounds++;
  if (st.declinedKillUsed) tot.decline++;
  if (open != null) { tot.open += open; if (open === 1) tot.one++; }
  tot.tok += cnt.tok; tot.q += cnt.q; tot.diner += cnt.diner; tot.hosp += cnt.hosp; tot.fire += cnt.fire;
}
const p = (x, n = tot.n) => (100 * x / n).toFixed(1);
const out = {
  label: `killer=${process.argv[3] ?? 'new'} det=${process.argv[4] ?? 'new'}`,
  n: tot.n, detWin: +p(tot.det), job: +p(tot.job), motive: +p(tot.mot),
  openAtAccuse: +(tot.open / tot.n).toFixed(2), oneMotiveLeft: +p(tot.one),
  perGame: { tokens: +(tot.tok / tot.n).toFixed(2), questions: +(tot.q / tot.n).toFixed(2), diner: +(tot.diner / tot.n).toFixed(2), hospital: +(tot.hosp / tot.n).toFixed(2), fire: +(tot.fire / tot.n).toFixed(2) },
  early: tot.early, sixRounds: tot.sixRounds, declined: tot.decline,
  msPerGame: +(tot.ms / tot.n).toFixed(1),
  byMotive: Object.fromEntries(Object.entries(by).sort((a, b) => a[1].det / a[1].n - b[1].det / b[1].n).map(([k, v]) => [k, `${(100 * v.det / v.n).toFixed(0)}% (мотив ${(100 * v.mot / v.n).toFixed(0)}%, n=${v.n})`]))
};
console.log(JSON.stringify(out, null, process.argv[5] === 'json' ? 0 : 1));
