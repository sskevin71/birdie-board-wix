// Birdie Board Solutions — Sterling MGA board plan P1 item 7 (Dec 5 2026): the members' budget view in MGA Business.
// A year's budget (MoneyBook kind 'budget', newest saved version) and actual against budget from the monthly P&L
// figures the Treasurer loaded (MoneyBook kind 'pnl': income and expenses per month). Plain totals only: the budget's
// lines are the board's own labels and the P&L's accounts are the bank's, so they are not matched line by line.
// The detailed monthly statement (the P&L lines) stays board-only: only month totals are added up here.
// Pure helpers (no Wix imports) so tests/local/budget-view.mjs can run them in node.
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
/** Latest 'budget-show' row per year → { 2027: true, ... } (rows newest first). */
export function shownYears(showRows) {
  const out = {};
  for (const r of showRows || []) { const y = Number(r.year); if (y && !(y in out)) out[y] = !!r.on; }
  return out;
}
/** The newest budget per year (rows newest first). */
export function latestBudgets(rows) {
  const seen = new Set(), out = [];
  for (const r of rows || []) { if (r.type === 'plan' || !r.year || seen.has(r.year)) continue; seen.add(r.year); out.push(r); }
  return out;
}
/** One year for members: budget lines, money in / out / left over, and actual so far from the P&L months of that year. */
export function memberBudget(b, pnlRows) {
  const lines = (b.lines || []).map(l => ({ label: String(l.label || ''), amount: r2(l.amount), note: String(l.note || '') }));
  const bin = r2(lines.filter(l => l.amount >= 0).reduce((s, l) => s + l.amount, 0));
  const bout = r2(-lines.filter(l => l.amount < 0).reduce((s, l) => s + l.amount, 0));
  const opening = b.opening == null ? null : r2(b.opening);
  const seen = new Set(), months = [];
  for (const p of pnlRows || []) {
    const per = String(p.period || '');
    if (!per.startsWith(String(b.year) + '-') || seen.has(per)) continue;
    seen.add(per); const s = p.summary || {};
    months.push({ period: per, income: s.income == null ? null : r2(s.income), expenses: s.expenses == null ? null : r2(Math.abs(s.expenses)), balance: s.balance == null ? null : r2(s.balance) });
  }
  months.sort((a, c) => (a.period < c.period ? -1 : 1));
  const has = k => months.some(m => m[k] != null);
  const actual = months.length ? {
    months: months.length, first: months[0].period, last: months[months.length - 1].period,
    income: has('income') ? r2(months.reduce((s, m) => s + (m.income || 0), 0)) : null,
    expenses: has('expenses') ? r2(months.reduce((s, m) => s + (m.expenses || 0), 0)) : null,
    balance: months[months.length - 1].balance
  } : null;
  return { year: Number(b.year), title: String(b.title || ''), note: String(b.note || ''), opening, lines, budgetIn: bin, budgetOut: bout,
    carryover: r2((opening || 0) + bin - bout), actual };
}
