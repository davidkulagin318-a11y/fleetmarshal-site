// signup.html: phone sign-in, the business, then Stripe Checkout. The running
// total at the top follows the truck count from the pricing card (?trucks=).
import { $, billing, fillSupport, membership, money, phoneSignIn, setNote, show, supabase } from './shared.js';

const MAX = 50;
const params = new URLSearchParams(location.search);
if (params.get('checkout') === 'cancelled') show($('cancelled'));

let trucks = Math.max(1, Math.min(MAX, Number(params.get('trucks')) || 2));
let sub = 1999; // cents; replaced by the live prices
let fee = 2499;
let currency = 'usd';
// A company coming back keeps its trackers (no fee for those) and every truck that is tracking.
let quote = { returning: false, trackers_owned: 0, min_trucks: 1 };

function draw() {
  const min = quote.min_trucks;
  if (trucks < min) trucks = min;
  const trackers = quote.returning ? Math.max(0, trucks - quote.trackers_owned) : trucks;
  $('count').textContent = String(trucks);
  $('count-word').textContent = trucks === 1 ? 'truck' : 'trucks';
  $('today').textContent = `${money(sub * trucks + fee * trackers, currency)} today`;
  $('monthly').textContent = `then ${money(sub * trucks, currency)}/mo`;
  $('fewer').disabled = trucks <= min;
  $('more').disabled = trucks >= MAX;
  $('next-step').textContent = trackers > 0
    ? "Next: your card and where to ship the trackers, on Stripe's secure checkout. We never see your card."
    : "Next: your card, on Stripe's secure checkout. We never see your card.";
  const url = new URL(location.href);
  url.searchParams.set('trucks', String(trucks));
  url.searchParams.delete('checkout');
  history.replaceState(null, '', url);
}

$('fewer').addEventListener('click', () => { trucks = Math.max(quote.min_trucks, trucks - 1); draw(); });
$('more').addEventListener('click', () => { trucks = Math.min(MAX, trucks + 1); draw(); });
draw();

billing('prices')
  .then((p) => {
    if (p.subscription.amount != null && p.initiation.amount != null) {
      sub = p.subscription.amount;
      fee = p.initiation.amount;
      currency = p.subscription.currency;
      draw();
    }
    fillSupport(p.support);
  })
  .catch(() => {});

async function afterSignIn() {
  const me = await membership().catch(() => null);
  if (me && me.company.status !== 'inactive') return location.replace('dashboard.html');
  if (me && me.role !== 'owner') {
    show($('step-phone'), true);
    return setNote(document.querySelector('[data-note]'), 'This number is already on a team as crew. Use a different number to sign up a business.');
  }
  if (me) { $('company').value = me.company.name; $('name').value = me.name; }
  quote = await billing('quote').catch(() => quote);
  if (quote.returning) {
    $('returning').textContent = `Welcome back. You keep your ${quote.trackers_owned === 1 ? 'tracker' : `${quote.trackers_owned} trackers`}: no tracker fee for ${quote.trackers_owned === 1 ? 'it' : 'those'}.`;
    show($('returning'));
  }
  draw();
  show($('step-phone'), false);
  show($('step-business'));
}

phoneSignIn($('step-phone'), afterSignIn);
const { data } = await supabase.auth.getSession();
if (data.session) afterSignIn();

$('step-business').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('pay').disabled = true;
  setNote($('form-note'), '');
  try {
    const { url } = await billing('signup', {
      company_name: $('company').value,
      your_name: $('name').value,
      email: $('email').value,
      trucks,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    location.href = url;
  } catch (err) {
    setNote($('form-note'), err.message);
    $('pay').disabled = false;
  }
});
