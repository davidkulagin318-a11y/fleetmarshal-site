// index.html: live prices, the truck stepper on the pricing card, and the
// rival picker on the comparison table (phones). The page reads complete
// without any of it.
import { $, billing, fillSupport, money } from './shared.js';

const MAX = 50;
let sub = 1999; // cents, replaced by the live prices
let fee = 2499;
let currency = 'usd';
let trucks = Math.max(1, Math.min(MAX, Number(new URLSearchParams(location.search).get('trucks')) || 4));

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function drawPlan() {
  $('count').textContent = String(trucks);
  $('count-word').textContent = trucks === 1 ? 'truck' : 'trucks';
  $('total-month').textContent = money(sub * trucks, currency);
  $('total-once').textContent = money(fee * trucks, currency);
  $('count-trackers').textContent = plural(trucks, 'tracker', 'trackers');
  $('plan-go').href = `signup.html?trucks=${trucks}`;
  $('fewer').disabled = trucks <= 1;
  $('more').disabled = trucks >= MAX;
}

$('fewer').addEventListener('click', () => { trucks = Math.max(1, trucks - 1); drawPlan(); });
$('more').addEventListener('click', () => { trucks = Math.min(MAX, trucks + 1); drawPlan(); });
drawPlan();

// Phones show Fleet Marshal against one rival at a time.
const vs = $('vs');
document.querySelector('.rivals').addEventListener('click', (e) => {
  const rival = e.target.closest('button')?.dataset.rival;
  if (!rival) return;
  vs.dataset.rival = rival;
  for (const b of document.querySelectorAll('.rivals button')) b.setAttribute('aria-pressed', String(b.dataset.rival === rival));
});

try {
  const p = await billing('prices');
  if (p.subscription.amount != null && p.initiation.amount != null) {
    sub = p.subscription.amount;
    fee = p.initiation.amount;
    currency = p.subscription.currency;
    for (const n of document.querySelectorAll('[data-price-sub]')) n.textContent = money(sub, currency);
    for (const n of document.querySelectorAll('[data-price-fee]')) n.textContent = money(fee, currency);
    drawPlan();
  }
  fillSupport(p.support);
} catch {
  // The prices written into the page stand.
}
