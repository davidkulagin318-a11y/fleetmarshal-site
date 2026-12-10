// Stay-or-switch calculator for a tracking contract.
// Plain script, no network: nothing typed here leaves the page.

// ---- The math. No page access, so it can be checked by itself. ----

const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const monthsText = (n) => `${n} ${n === 1 ? 'month' : 'months'}`;
const trucksText = (n) => `${n} ${n === 1 ? 'truck' : 'trucks'}`;
const CENT = 0.005; // two totals closer than this are the same money

// Turns what was typed into clean numbers. Returns null when a box that the
// answer depends on is empty or makes no sense.
function readBuyout(raw) {
  const num = (v, fallback) => {
    const x = parseFloat(v);
    return Number.isFinite(x) && x >= 0 ? x : fallback;
  };
  const trucks = Math.min(999, Math.round(num(raw.trucks, NaN)));
  const current = num(raw.current, NaN);
  const months = Math.min(120, Math.round(num(raw.months, NaN)));
  const newMonthly = num(raw.newMonthly, NaN);
  if (!(trucks >= 1) || Number.isNaN(current) || Number.isNaN(months) || Number.isNaN(newMonthly)) return null;
  return {
    trucks, current, months, newMonthly,
    newHardware: num(raw.newHardware, 0),
    feeKind: ['all', 'percent', 'flat', 'none'].includes(raw.feeKind) ? raw.feeKind : 'all',
    feePercent: Math.min(100, num(raw.feePercent, 0)),
    feeFlat: num(raw.feeFlat, 0),
    increase: num(raw.increase, 0), // percent added to today's price if the contract renews
    after: [12, 24, 36].includes(Number(raw.after)) ? Number(raw.after) : 12, // months compared past the contract's end
  };
}

function buyoutCosts(c) {
  const renewPrice = c.current * (1 + c.increase / 100);
  const finish = c.trucks * c.current * c.months; // what is still owed on the contract
  // No months left means the contract is over, so there is nothing to buy out.
  const fee = c.months === 0 ? 0
    : c.feeKind === 'all' ? finish
    : c.feeKind === 'percent' ? finish * c.feePercent / 100
    : c.feeKind === 'flat' ? c.trucks * c.feeFlat
    : 0;
  const hardware = c.trucks * c.newHardware;
  const newPerMonth = c.trucks * c.newMonthly;
  const renewPerMonth = c.trucks * renewPrice;
  const horizon = c.months + c.after;

  // Total paid by the end of month m, counting from today.
  const stayAt = (m) => c.trucks * c.current * Math.min(m, c.months) + renewPerMonth * Math.max(0, m - c.months);
  const leaveAt = (m) => fee + hardware + newPerMonth * m;
  const waitAt = (m) => (m <= c.months ? stayAt(m) : finish + hardware + newPerMonth * (m - c.months));

  // First month where leaving now has cost no more than staying. 600 months is 50 years.
  let breakEven = null;
  for (let m = 1; m <= 600; m++) {
    if (leaveAt(m) <= stayAt(m) + CENT) { breakEven = m; break; }
  }

  return {
    ...c, renewPrice, finish, fee, hardware, newPerMonth, renewPerMonth, horizon, breakEven,
    leaveSame: leaveAt(c.months), // leaving now, over the months the contract had left
    stayAll: stayAt(horizon), leaveAll: leaveAt(horizon), waitAll: waitAt(horizon),
  };
}

// The headline and the one plain sentence. On a tie, staying is listed first:
// it is the choice that needs no work.
function buyoutVerdict(r) {
  const words = {
    stay: { title: 'Stay where you are', subject: 'Staying where you are', object: 'staying' },
    leave: { title: 'Leave now', subject: 'Leaving now', object: 'leaving now' },
    wait: { title: 'Wait it out, then switch', subject: 'Waiting out the contract and switching at the end', object: 'waiting it out' },
  };
  const [a, b, c] = [['stay', r.stayAll], ['leave', r.leaveAll], ['wait', r.waitAll]].sort((x, y) => x[1] - y[1]);
  const over = `over the next ${monthsText(r.horizon)}`;
  if (c[1] - a[1] < CENT) {
    return { winner: 'tie', title: 'No difference', sentence: `All three cost the same ${over}: ${usd(a[1])}.` };
  }
  if (b[1] - a[1] < CENT) {
    return {
      winner: 'tie', title: 'A tie',
      sentence: `${words[a[0]].subject} and ${words[b[0]].object} cost the same, ${usd(c[1] - a[1])} less than ${words[c[0]].object}, ${over}.`,
    };
  }
  const rest = c[1] - b[1] < CENT
    ? `${usd(b[1] - a[1])} less than ${words[b[0]].object} or ${words[c[0]].object}`
    : `${usd(b[1] - a[1])} less than ${words[b[0]].object} and ${usd(c[1] - a[1])} less than ${words[c[0]].object}`;
  return { winner: a[0], title: words[a[0]].title, sentence: `${words[a[0]].subject} is cheapest: ${rest}, ${over}.` };
}

function breakEvenText(r) {
  if (r.breakEven === null) return { value: 'Never', note: 'At these prices, leaving now never catches up with staying.' };
  if (r.breakEven < r.months) return { value: `Month ${r.breakEven}`, note: 'That is before the contract ends.' };
  if (r.breakEven === r.months) return { value: `Month ${r.breakEven}`, note: 'That is when the contract ends.' };
  return { value: `Month ${r.breakEven}`, note: `That is ${monthsText(r.breakEven - r.months)} after the contract ends.` };
}

// The working, one line per step, with the numbers that were typed.
function buyoutMath(r) {
  const feeLine = {
    all: `Charge for leaving early: all of it = ${usd(r.fee)}`,
    percent: `Charge for leaving early: ${r.feePercent}% of ${usd(r.finish)} = ${usd(r.fee)}`,
    flat: `Charge for leaving early: ${trucksText(r.trucks)} × ${usd(r.feeFlat)} = ${usd(r.fee)}`,
    none: 'Charge for leaving early: none',
  }[r.feeKind];
  const renewLine = r.increase > 0
    ? `Old service after it renews: ${trucksText(r.trucks)} × ${usd(r.current)} + ${r.increase}% = ${usd(r.renewPerMonth)} a month`
    : `Old service after it renews: ${trucksText(r.trucks)} × ${usd(r.current)} = ${usd(r.renewPerMonth)} a month`;
  return [
    `Left on the contract: ${trucksText(r.trucks)} × ${usd(r.current)} × ${monthsText(r.months)} = ${usd(r.finish)}`,
    feeLine,
    `New trackers: ${trucksText(r.trucks)} × ${usd(r.newHardware)} = ${usd(r.hardware)}`,
    `New service: ${trucksText(r.trucks)} × ${usd(r.newMonthly)} = ${usd(r.newPerMonth)} a month`,
    renewLine,
    `Leave now, first ${monthsText(r.months)}: ${usd(r.fee)} + ${usd(r.hardware)} + ${r.months} × ${usd(r.newPerMonth)} = ${usd(r.leaveSame)}`,
    `Stay, ${monthsText(r.horizon)}: ${usd(r.finish)} + ${r.after} × ${usd(r.renewPerMonth)} = ${usd(r.stayAll)}`,
    `Leave now, ${monthsText(r.horizon)}: ${usd(r.fee)} + ${usd(r.hardware)} + ${r.horizon} × ${usd(r.newPerMonth)} = ${usd(r.leaveAll)}`,
    `Wait, then switch, ${monthsText(r.horizon)}: ${usd(r.finish)} + ${usd(r.hardware)} + ${r.after} × ${usd(r.newPerMonth)} = ${usd(r.waitAll)}`,
  ];
}

// ---- The page. ----

function startBuyoutPage() {
  const $ = (id) => document.getElementById(id);
  const put = (id, text) => { $(id).textContent = text; };
  const whole = (text) => text.replace(/ /g, '\u00a0'); // a value in a result row stays on one line
  const hints = {
    all: 'You owe every month that is left, whether you stay or go.',
    percent: 'You owe this share of the months that are left.',
    flat: 'One charge per truck to get out.',
    none: 'Nothing to pay to get out. Months left is how long you would wait before switching.',
  };

  function render() {
    const kind = $('fee').value;
    $('wrap-percent').classList.toggle('hidden', kind !== 'percent');
    $('wrap-flat').classList.toggle('hidden', kind !== 'flat');
    put('fee-hint', hints[kind] || '');

    const typed = readBuyout({
      trucks: $('trucks').value, current: $('current').value, months: $('months').value,
      feeKind: kind, feePercent: $('fee-percent').value, feeFlat: $('fee-flat').value,
      newMonthly: $('new-monthly').value, newHardware: $('new-hardware').value,
      increase: $('increase').value, after: $('after').value,
    });
    const math = $('math');
    math.textContent = '';
    if (!typed) {
      put('winner', 'Need your numbers');
      put('verdict', 'Fill in trucks, what you pay now, months left and the new price.');
      for (const id of ['o-finish', 'o-leave-same', 'o-stay', 'o-leave', 'o-wait', 'o-even']) put(id, '');
      put('even-note', '');
      return;
    }

    const r = buyoutCosts(typed);
    const v = buyoutVerdict(r);
    const even = breakEvenText(r);
    put('winner', v.title);
    put('verdict', v.sentence);
    put('t-rest', r.months === 0 ? 'Your contract is up' : `The ${monthsText(r.months)} left on your contract`);
    put('o-finish', usd(r.finish));
    put('o-leave-same', usd(r.leaveSame));
    put('t-all', `The next ${monthsText(r.horizon)}: the contract plus ${r.after} after`);
    put('o-stay', usd(r.stayAll));
    put('o-leave', usd(r.leaveAll));
    put('o-wait', usd(r.waitAll));
    put('o-even', whole(even.value));
    put('even-note', even.note);
    for (const line of buyoutMath(r)) {
      const li = document.createElement('li');
      li.textContent = line;
      math.append(li);
    }
  }

  for (const id of ['trucks', 'current', 'months', 'fee', 'fee-percent', 'fee-flat', 'new-monthly', 'new-hardware', 'increase', 'after']) {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', render);
  }
  render();
}

if (typeof document !== 'undefined') startBuyoutPage();
