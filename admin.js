// admin.html: yours only (platform admins). Tracker orders with "Mark shipped"
// (each tracker's IMEI, paired to the customer's trucks before it ships),
// whether the checks and the tracker feed are running, trackers worth a look,
// one tracker's last 50 reports for the road test, and billing notes.
// Each section says "not available yet" if its database function isn't there.
import { $, el, phoneSignIn, setNote, show, signOutHere, supabase } from './shared.js';

const STATUS = { pending: ['To ship', 'warn'], shipped: ['Shipped', 'good'], delivered: ['Delivered', 'good'], cancelled: ['Cancelled', 'bad'] };
const REFUSED = {
  bad_imei: "That isn't a 15-digit IMEI",
  other_company: 'Already on another customer',
  no_truck: 'No truck left without a tracker',
  duplicate: 'Typed twice',
};
const day = (iso) => new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
const when = (iso) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' });

/** "2 min ago" */
function ago(iso) {
  if (!iso) return 'never';
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s} sec ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400 * 2) return `${Math.round(s / 3600)} h ago`;
  return day(iso);
}

/** An IMEI: 15 digits whose last one is the Luhn check digit (catches most typos). */
export function imeiOk(value) {
  const d = String(value).replace(/\D/g, '');
  if (d.length !== 15) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let n = Number(d[14 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

const notYet = (node, what) => node.replaceChildren(el('p', { class: 'dim' }, `${what}: not available yet.`));

async function load() {
  const { data: session } = await supabase.auth.getSession();
  show($('sign-in'), !session.session);
  show($('sign-out'), Boolean(session.session));
  show($('admin'), false);
  if (!session.session) return;

  const { data: orders, error } = await supabase.rpc('admin_shipments');
  if (error) {
    return setNote($('banner'), /not allowed/i.test(error.message)
      ? "This number isn't set up as an admin. See README, \"Filling tracker orders\"."
      : "Couldn't load the admin page. Refresh to try again.");
  }
  setNote($('banner'), '');
  show($('admin'));
  renderOrders(orders ?? []);
  await Promise.all([loadHealth(), loadOverview(), loadIssues()]);
}

// ── Health ─────────────────────────────────────────────────────────────────
async function loadHealth() {
  const { data, error } = await supabase.rpc('admin_health');
  if (error || !data) return $('health').replaceChildren(el('span', { class: 'dim' }, 'Health: not available yet.'));
  const parts = [
    `Checks last ran ${ago(data.checks_last_run_at)}`,
    `last tracker report ${ago(data.last_report_at)}`,
  ];
  if (data.heard_30m != null) parts.push(`${data.heard_30m} heard in 30 min`);
  if (data.heard_24h != null) parts.push(`${data.heard_24h} in 24 h`);
  if (data.quiet_parked_gt06_min != null) parts.push(`parked quiet after ${data.quiet_parked_gt06_min} min`);
  if (data.sleepers) parts.push(`${data.sleepers} sleep when parked`);
  const nodes = [parts.join(' · ')];
  if (data.feed_direct === false) nodes.push(el('span', { class: 'bad', style: 'display:block' }, 'Feed: fallback (function). Fine for up to 10 trackers. Run the tracker server update to switch to direct.'));
  if (data.checks_last_error) nodes.push(el('span', { class: 'bad', style: 'display:block' }, `Last error ${ago(data.checks_last_error_at)}: ${data.checks_last_error}`));
  $('health').replaceChildren(...nodes);
}

// ── Orders ─────────────────────────────────────────────────────────────────
function addressLines(order) {
  const a = order.ship_to ?? {};
  return [order.ship_to_name, a.line1, a.line2, [a.city, a.state, a.postal_code].filter(Boolean).join(', ')].filter(Boolean);
}

async function setStatus(order, status, tracking) {
  setNote($('banner'), '');
  const { error } = await supabase.rpc('admin_update_shipment', { p_id: order.id, p_status: status, p_tracking: tracking });
  if (error) return setNote($('banner'), "Couldn't save that. Try again.");
  await load();
}

function mailTracking(order, tracking) {
  if (!order.billing_email || !tracking) return null;
  const subject = encodeURIComponent('Your Fleet Marshal trackers shipped');
  const body = encodeURIComponent(`Hi,\n\nYour ${order.quantity === 1 ? 'tracker is' : `${order.quantity} trackers are`} on the way. Tracking number: ${tracking}\n\nEach one is already set up for its truck: plug it into the port under the dash and it shows up on your map.\n\nFleet Marshal`);
  return el('a', { class: 'button', href: `mailto:${order.billing_email}?subject=${subject}&body=${body}` }, 'Email the tracking number');
}

/** "Mark shipped": one IMEI per tracker, checked as you type, paired before it ships. */
function shipForm(order, slot) {
  const fields = Array.from({ length: order.quantity }, (_, i) => {
    const input = el('input', { inputmode: 'numeric', autocomplete: 'off', maxlength: '20', 'aria-label': `Tracker ${i + 1} IMEI`, placeholder: `Tracker ${i + 1} IMEI` });
    input.addEventListener('input', () => {
      const v = input.value.replace(/\D/g, '');
      input.classList.toggle('ok', imeiOk(v));
      input.classList.toggle('bad', v.length >= 15 && !imeiOk(v));
    });
    return input;
  });
  const tracking = el('input', { placeholder: 'Tracking number', 'aria-label': 'Tracking number', value: order.tracking_number ?? '' });
  const note = el('p', { class: 'note hidden' });
  const results = el('div', { class: 'results' });
  const go = el('button', { class: 'primary', type: 'button' }, 'Pair and mark shipped');
  const anyway = el('button', { type: 'button', class: 'hidden' }, 'Mark shipped anyway');

  go.addEventListener('click', async () => {
    setNote(note, '');
    const imeis = fields.map((f) => f.value.replace(/\D/g, ''));
    const wrong = imeis.findIndex((v) => !imeiOk(v));
    if (wrong >= 0) return setNote(note, `Tracker ${wrong + 1}: that isn't a valid 15-digit IMEI. Check the sticker.`);
    if (new Set(imeis).size !== imeis.length) return setNote(note, 'The same IMEI is typed twice.');
    if (!tracking.value.trim()) return setNote(note, 'Type the tracking number.');
    go.disabled = true;
    const { data, error } = await supabase.rpc('admin_ship_trackers', { p_shipment: order.id, p_imeis: imeis });
    go.disabled = false;
    if (error) return setNote(note, /does not exist|not find/i.test(error.message) ? 'Pairing trackers: not available yet.' : "Couldn't pair them. Try again.");
    const paired = data?.paired ?? [];
    const refused = data?.refused ?? [];
    results.replaceChildren(
      ...paired.map((p) => el('span', {}, `${p.imei} → ${p.truck}`)),
      ...refused.map((r) => el('span', { class: 'bad' }, `${r.imei}: ${REFUSED[r.reason] ?? r.reason}`)));
    if (refused.length === 0) return setStatus(order, 'shipped', tracking.value);
    show(anyway);
  });
  anyway.addEventListener('click', () => setStatus(order, 'shipped', tracking.value));

  slot.replaceChildren(el('div', { class: 'ship-form' },
    el('strong', {}, `Scan or type each tracker's IMEI (${order.quantity})`),
    el('div', { class: 'imeis' }, fields),
    tracking,
    results,
    note,
    el('div', { class: 'row' }, go, anyway, el('button', { type: 'button', class: 'quiet', onclick: () => load() }, 'Cancel'))));
  fields[0]?.focus();
}

function renderOrders(orders) {
  $('orders').replaceChildren(
    ...orders.map((order) => {
      const slot = el('div', { class: 'row' });
      if (order.status === 'pending') slot.append(el('button', { class: 'primary', onclick: () => shipForm(order, slot) }, 'Mark shipped'));
      if (order.status === 'shipped') slot.append(
        mailTracking(order, order.tracking_number) ?? '',
        el('button', { onclick: () => setStatus(order, 'delivered', order.tracking_number) }, 'Mark delivered'));
      if (order.status !== 'pending') slot.append(el('button', { class: 'quiet', onclick: () => setStatus(order, 'pending', order.tracking_number) }, 'Back to "to ship"'));
      return el('div', { class: 'item' },
        el('div', { class: 'who' },
          el('strong', {}, `${order.quantity} ${order.quantity === 1 ? 'tracker' : 'trackers'} · ${order.company_name}`),
          ...addressLines(order).map((line) => el('span', { class: 'dim', style: 'display:block' }, line)),
          el('span', { class: 'small' }, `Ordered ${day(order.created_at)}${order.billing_email ? ` · ${order.billing_email}` : ''}${order.tracking_number ? ` · ${order.tracking_number}` : ''}`)),
        el('span', { class: `tag ${STATUS[order.status][1]}` }, STATUS[order.status][0]),
        slot);
    }),
    orders.length === 0 ? el('p', { class: 'dim' }, 'No orders yet.') : '');
}

// ── Trackers worth a look ─────────────────────────────────────────────────
/** One row from any of the lists: the IMEI first, then whatever else it says. */
function trackerLine(row) {
  const imei = row.imei ?? row.unique_id ?? '';
  const rest = Object.entries(row)
    .filter(([k, v]) => k !== 'imei' && v != null && v !== '' && typeof v !== 'object')
    .map(([k, v]) => (/(_at|time|seen)$/.test(k) && typeof v === 'string' ? `${k.replace(/_/g, ' ')} ${ago(v)}` : `${k.replace(/_/g, ' ')} ${v}`));
  const line = el('div', { class: 'item' }, el('div', { class: 'who' }, el('strong', {}, imei || '—'), el('span', { class: 'small' }, rest.join(' · '))));
  if (imei) line.append(el('button', { class: 'quiet', onclick: () => { $('log-imei').value = imei; showLog(imei); } }, 'Log'));
  return line;
}

async function loadOverview() {
  const { data, error } = await supabase.rpc('admin_tracker_overview');
  if (error || !data) return notYet($('overview'), 'Tracker overview');
  const groups = [
    ['Paired, never heard from (24 h)', data.never_heard],
    ['Heard from, but not on any account', data.unheard],
    ['Quiet now (over 30 min)', data.quiet_now],
  ];
  $('overview').replaceChildren(el('div', { class: 'overview' },
    ...groups.map(([title, rows]) => el('div', {},
      el('h3', {}, `${title} · ${Array.isArray(rows) ? rows.length : 0}`),
      Array.isArray(rows) && rows.length ? el('div', { class: 'list' }, rows.slice(0, 50).map(trackerLine)) : el('p', { class: 'dim' }, 'None.')))));
}

// ── One tracker's last 50 reports ─────────────────────────────────────────
const ORDER = ['received_at', 'type', 'fix_time', 'server_time', 'valid', 'lat', 'lng', 'speed', 'ignition', 'power_v', 'charge', 'sats', 'rssi', 'alarms', 'result', 'reason'];
const LABEL = { valid: 'GPS fix', sats: 'satellites', rssi: 'signal', power_v: 'power', reason: 'result' };

async function showLog(imei) {
  const digits = String(imei).trim();
  if (!digits) return;
  $('log').replaceChildren(el('p', { class: 'dim' }, 'Loading…'));
  const { data, error } = await supabase.rpc('admin_tracker_log', { p_imei: digits });
  if (error) return notYet($('log'), 'Tracker log');
  const rows = Array.isArray(data) ? data : Array.isArray(data?.reports) ? data.reports : [];
  if (rows.length === 0) return $('log').replaceChildren(el('p', { class: 'dim' }, `Nothing heard from ${digits} in the last 7 days.`));
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))].sort((a, b) => {
    const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const cell = (k, v) => (v == null ? '' : /(_at|_time)$/.test(k) && typeof v === 'string' ? when(v) : typeof v === 'object' ? JSON.stringify(v) : String(v));
  $('log').replaceChildren(el('table', {},
    el('thead', {}, el('tr', {}, keys.map((k) => el('th', {}, LABEL[k] ?? k.replace(/_/g, ' '))))),
    el('tbody', {}, rows.slice(0, 50).map((r) => el('tr', {}, keys.map((k) => el('td', {}, cell(k, r[k]))))))));
}
$('log-form').addEventListener('submit', (e) => { e.preventDefault(); showLog($('log-imei').value); });

// ── Billing notes ─────────────────────────────────────────────────────────
const ISSUE = {
  duplicate_checkout: 'Paid twice: the second subscription was cancelled',
  over_limit_unpaired: 'More trucks tracking than paid for: extras unpaired',
};
async function loadIssues() {
  const { data, error } = await supabase.rpc('admin_billing_issues');
  if (error) {
    $('issues-count').textContent = '';
    return notYet($('issues'), 'Billing notes');
  }
  $('issues-count').textContent = `· ${data.length}`;
  $('issues').replaceChildren(
    ...data.map((i) => el('div', { class: 'item' },
      el('div', { class: 'who' },
        el('strong', {}, `${ISSUE[i.kind] ?? i.kind} · ${i.company_name ?? 'deleted company'}`),
        el('span', { class: 'small' }, `${day(i.created_at)}${i.billing_email ? ` · ${i.billing_email}` : ''}`),
        i.detail?.refund_needed_by_hand ? el('span', { class: 'bad', style: 'display:block' }, 'Refund it by hand in Stripe.') : null,
        el('pre', { class: 'detail' }, JSON.stringify(i.detail))))),
    data.length === 0 ? el('p', { class: 'dim' }, 'Nothing to look at.') : '');
}

$('refresh').addEventListener('click', () => load());
$('sign-out').addEventListener('click', async () => { await signOutHere(); location.reload(); });
phoneSignIn($('sign-in'), load);
await load();
