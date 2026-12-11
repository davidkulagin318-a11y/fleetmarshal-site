// Idle cost calculator for work trucks.
// Plain script, no network: nothing typed here leaves the page.
//
// Gallons burned per idle hour is typed in by the visitor on purpose. No burn
// rate is built in, because none has been checked against a public source yet.
// If presets are ever added, each one needs its source in the page's sources block.

// ---- The math. No page access, so it can be checked by itself. ----

const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const count = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
const trucksText = (n) => `${n} ${n === 1 ? 'truck' : 'trucks'}`;

// Example pump prices to start from. Not current averages.
const EXAMPLE_PRICE = { gas: '3.50', diesel: '4.00' };

// Turns what was typed into clean numbers. Returns null when trucks, minutes
// or days are missing. A missing burn rate is fine: hours still work.
function readIdle(raw) {
  const num = (v, fallback) => {
    const x = parseFloat(v);
    return Number.isFinite(x) && x >= 0 ? x : fallback;
  };
  const trucks = Math.min(999, Math.round(num(raw.trucks, NaN)));
  const minutes = Math.min(1440, num(raw.minutes, NaN));
  const days = Math.min(366, num(raw.days, NaN));
  if (!(trucks >= 1) || Number.isNaN(minutes) || Number.isNaN(days)) return null;
  const rate = num(raw.rate, 0);
  return { trucks, minutes, days, rate: rate > 0 ? rate : null, price: num(raw.price, 0) };
}

function idleCosts(c) {
  const hoursPerTruck = (c.minutes / 60) * c.days;
  const hoursFleet = hoursPerTruck * c.trucks;
  const out = {
    ...c, hoursPerTruck, hoursFleet,
    shiftsPerTruck: hoursPerTruck / 8, // the same engine time as this many 8-hour days
    perTenth: hoursFleet * 0.1 * c.price, // what each 0.1 gallon an hour of burn costs the fleet a year
    gallonsPerTruck: null, gallonsFleet: null, dollarsPerTruck: null, dollarsFleet: null,
  };
  if (c.rate !== null) {
    out.gallonsPerTruck = hoursPerTruck * c.rate;
    out.gallonsFleet = hoursFleet * c.rate;
    out.dollarsPerTruck = out.gallonsPerTruck * c.price;
    out.dollarsFleet = out.gallonsFleet * c.price;
  }
  return out;
}

// The working, one line per step, with the numbers that were typed.
function idleMath(r) {
  const lines = [
    `Idle hours per truck: ${count(r.minutes)} minutes ÷ 60 × ${count(r.days)} days = ${count(r.hoursPerTruck)} hours`,
    `Idle hours, fleet: ${count(r.hoursPerTruck)} × ${trucksText(r.trucks)} = ${count(r.hoursFleet)} hours`,
  ];
  if (r.rate === null) {
    lines.push('Gallons: idle hours × your gallons per idle hour');
    lines.push(`Dollars: gallons × ${usd(r.price)}`);
  } else {
    lines.push(`Gallons, fleet: ${count(r.hoursFleet)} hours × ${r.rate} = ${count(r.gallonsFleet)} gallons`);
    lines.push(`Dollars, fleet: ${count(r.gallonsFleet)} gallons × ${usd(r.price)} = ${usd(r.dollarsFleet)}`);
  }
  lines.push(`Each 0.1 gallon an hour: ${count(r.hoursFleet)} hours × 0.1 × ${usd(r.price)} = ${usd(r.perTenth)}`);
  return lines;
}

// ---- The page. ----

function startIdlePage() {
  const $ = (id) => document.getElementById(id);
  const put = (id, text) => { $(id).textContent = text.replace(/ /g, '\u00a0'); }; // a value in a result row stays on one line
  const say = (id, text) => { $(id).textContent = text; };
  let priceTyped = false; // once they type a price, switching fuel leaves it alone

  function render() {
    const typed = readIdle({
      trucks: $('trucks').value, minutes: $('minutes').value, days: $('days').value,
      rate: $('rate').value, price: $('price').value,
    });
    const math = $('math');
    math.textContent = '';
    const fuelRows = document.querySelectorAll('.needs-rate'); // gallons and dollars: nothing to show without a burn rate
    if (!typed) {
      say('big-label', 'Idle engine hours a year, whole fleet');
      say('big', 'Need your numbers');
      say('summary', 'Fill in trucks, idle minutes per day and working days.');
      for (const row of fuelRows) row.classList.add('hidden');
      for (const id of ['o-hours-fleet', 'o-hours-truck', 'o-tenth']) say(id, '');
      return;
    }

    const r = idleCosts(typed);
    const each = `${count(r.hoursPerTruck)} engine hours a truck, the same as ${count(r.shiftsPerTruck)} eight-hour days with the wheels stopped`;
    for (const row of fuelRows) row.classList.toggle('hidden', r.rate === null);
    if (r.rate === null) {
      say('big-label', 'Idle engine hours a year, whole fleet');
      say('big', `${count(r.hoursFleet)} hours`);
      say('summary', `That is ${each}. Type your truck's gallons per idle hour to see the fuel and the dollars.`);
    } else {
      say('big-label', 'Idle fuel cost a year, whole fleet');
      say('big', usd(r.dollarsFleet));
      say('summary', `That is ${count(r.gallonsFleet)} gallons burned parked, and ${each}.`);
      put('o-gal-fleet', `${count(r.gallonsFleet)} gallons`);
      put('o-gal-truck', `${count(r.gallonsPerTruck)} gallons`);
      put('o-usd-fleet', usd(r.dollarsFleet));
      put('o-usd-truck', usd(r.dollarsPerTruck));
    }
    put('o-hours-fleet', `${count(r.hoursFleet)} hours`);
    put('o-hours-truck', `${count(r.hoursPerTruck)} hours`);
    put('o-tenth', `${usd(r.perTenth)} a year`);
    for (const line of idleMath(r)) {
      const li = document.createElement('li');
      li.textContent = line;
      math.append(li);
    }
  }

  $('fuel').addEventListener('change', () => {
    if (!priceTyped) $('price').value = EXAMPLE_PRICE[$('fuel').value] || EXAMPLE_PRICE.gas;
    render();
  });
  $('price').addEventListener('input', () => { priceTyped = true; render(); });
  for (const id of ['trucks', 'minutes', 'days', 'rate']) $(id).addEventListener('input', render);
  render();
}

if (typeof document !== 'undefined') startIdlePage();
