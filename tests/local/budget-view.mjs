// Checks src/backend/budgetView.js (P1 item 7, Dec 5 2026). usage: node tests/local/budget-view.mjs
import { shownYears, latestBudgets, memberBudget } from '../../src/backend/budgetView.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
ok(JSON.stringify(shownYears([{ year: 2027, on: false }, { year: 2027, on: true }, { year: 2026, on: true }])) === '{"2026":true,"2027":false}', 'newest switch per year wins');
const L = latestBudgets([{ type: 'budget', year: 2027, title: 'new' }, { type: 'plan', period: '2026-12' }, { type: 'budget', year: 2027, title: 'old' }, { type: 'budget', year: 2026 }]);
ok(L.length === 2 && L[0].title === 'new', 'newest version of each year, plans left out');
const b = memberBudget({ year: 2027, opening: 5000, lines: [{ label: 'Dues', amount: 11400 }, { label: 'Prizes', amount: -9000 }, { label: 'Food', amount: -1500.5 }] },
  [{ period: '2027-02', summary: { income: 300, expenses: 200, balance: 6100 } }, { period: '2027-01', summary: { income: 8000, expenses: 1000, balance: 6000 } }, { period: '2027-01', summary: { income: 1, expenses: 1 } }, { period: '2026-12', summary: { income: 9, expenses: 9 } }]);
ok(b.budgetIn === 11400 && b.budgetOut === 10500.5 && b.carryover === 5899.5, 'budget totals: in, out, left over');
ok(b.actual && b.actual.months === 2 && b.actual.income === 8300 && b.actual.expenses === 1200 && b.actual.last === '2027-02' && b.actual.balance === 6100, 'actual so far adds the newest copy of each month of that year only');
ok(memberBudget({ year: 2028, lines: [] }, []).actual === null, 'no months loaded: no actual');
ok(!('summary' in b) && !JSON.stringify(b).includes('account'), 'no statement lines are passed on');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
