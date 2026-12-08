// dashboard.html: the owner's billing page. Money only: what you pay, the
// trucks on your bill (add, pause, resume, remove), tracker shipments, and
// your records. Naming trucks, pairing trackers and inviting the crew happen
// in the app.
import { $, billing, config, download, el, fillSupport, membership, money, phoneSignIn, prettyPhone, setNote, show, signOutHere, supabase } from './shared.js';

const params = new URLSearchParams(location.search);
const returned = params.get('checkout'); // 'success' after signup, 'added' after adding a truck
if (returned) history.replaceState(null, '', 'dashboard.html');

let me = null;
let prices = null;
let justPaid = false;

const STATUS = {
  active: ['Active', 'good'],
  past_due: ['Payment failed, retrying', 'warn'],
  inactive: ['Inactive', 'bad'],
};
const TRACKER = { new: ['Waiting for its first signal', ''], online: ['Online', 'good'], offline: ['Asleep or out of range', ''], unplugged: ['Unplugged', 'bad'] };
const SHIPMENT = { pending: ['Getting ready', ''], shipped: ['Shipped', 'good'], delivered: ['Delivered', 'good'], cancelled: ['Cancelled', 'bad'] };

const tag = ([text, tone]) => el('span', { class: `tag ${tone}` }, text);
/** Fill a list. (Passing an empty entry straight to replaceChildren would print the word "null".) */
const fill = (node, ...children) => node.replaceChildren(...children.flat().filter(Boolean));
const day = (at) => new Date(at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
const shortDay = (at) => new Date(at).toLocaleDateString([], { month: 'short', day: 'numeric' });
const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;
const trucksWord = (n) => `${n} ${n === 1 ? 'truck' : 'trucks'}`;
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** A tracking number, linked to its carrier when we can tell which one it is. */
function trackingLink(number) {
  const n = String(number).replace(/\s+/g, '');
  const url = /^1Z[0-9A-Z]{16}$/i.test(n) ? `https://www.ups.com/track?tracknum=${n}`
    : /^9\d{15,25}$/.test(n) ? `https://tools.usps.com/go/TrackConfirmAction?tLabels=${n}`
    : /^\d{12}$|^\d{15}$/.test(n) ? `https://www.fedex.com/fedextrack/?trknbr=${n}`
    : null;
  return url ? el('a', { href: url, rel: 'noopener' }, number) : number;
}

// ── Which screen ───────────────────────────────────────────────────────────
function only(id) {
  for (const s of ['sign-in', 'finishing', 'no-access', 'dash']) show($(s), s === id);
}

async function route() {
  const { data } = await supabase.auth.getSession();
  show($('sign-out'), Boolean(data.session));
  if (!data.session) return only('sign-in');

  try {
    me = await membership();
  } catch (e) {
    only(null);
    return setNote($('banner'), e.message);
  }
  if (!me) return noAccess('No company on this number yet', 'Sign up your business to get started. If your boss invited you, use the app instead.', true);
  if (me.role !== 'owner') return noAccess(`You're on ${me.company.name}'s team`, 'Billing is for the owner. Your jobs are in the app.', false);
  fillSupport(me.settings?.support);

  if (returned === 'success' && me.company.status === 'inactive') return finishSetup();
  if (returned === 'success') justPaid = true;
  only('dash');
  await render();
  if (returned === 'added') await waitForAddedTruck();
}

function noAccess(title, body, signup) {
  $('no-access-title').textContent = title;
  $('no-access-body').textContent = body;
  show($('no-access-signup'), signup);
  show($('no-access-app'), !signup); // crew and office: their way forward is the app
  only('no-access');
}

// Back from paying: the webhook takes a few seconds to land.
async function finishSetup() {
  only('finishing');
  for (let i = 0; i < 30; i++) {
    await wait(1500);
    const now = await membership().catch(() => null);
    if (now && now.company.status !== 'inactive') {
      me = now;
      justPaid = true;
      only('dash');
      return render();
    }
  }
  $('finishing-text').textContent = 'Payment received. Setup is taking longer than usual. Refresh this page in a minute.';
}

async function waitForAddedTruck() {
  setNote($('banner'), 'Payment received. Adding your truck…', 'info');
  for (let i = 0; i < 20; i++) {
    const { data } = await supabase.from('shipments').select('created_at').order('created_at', { ascending: false }).limit(1);
    if (data?.[0] && Date.now() - new Date(data[0].created_at).getTime() < 5 * 60_000) {
      await wait(2500); // let the new truck count land too
      await render();
      return setNote($('banner'), 'Truck added. Its tracker is on the way.', 'good');
    }
    await wait(1500);
  }
  setNote($('banner'), 'Payment received. It is taking longer than usual; refresh this page in a minute.', 'info');
}

// ── The dashboard ──────────────────────────────────────────────────────────
async function render() {
  me = await membership();
  const co = me.company;
  const live = co.status !== 'inactive';
  $('company-name').textContent = co.name;

  const shipmentsQuery = () => supabase.from('shipments').select('id, quantity, status, tracking_number, created_at').order('created_at', { ascending: false });
  const [vehicles, devices, team, shipments, pauses, plan] = live
    ? await Promise.all([
        supabase.from('vehicles').select('id, name, status, paused_at, created_at').order('created_at'),
        supabase.from('devices').select('id, vehicle_id, status'),
        supabase.from('users').select('id, name, phone, role, title, status').neq('status', 'removed').order('created_at'),
        shipmentsQuery(),
        supabase.rpc('pause_status'),
        billing('summary').catch(() => null), // the plain line below stands in if Stripe can't be read
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, await shipmentsQuery(), { data: [] }, await billing('summary').catch(() => null)];

  const all = vehicles.data ?? [];
  const deviceFor = new Map((devices.data ?? []).filter((d) => d.vehicle_id).map((d) => [d.vehicle_id, d]));
  const paused = all.filter((v) => v.status === 'paused').sort(byName);
  const tracking = all.filter((v) => v.status !== 'paused' && deviceFor.has(v.id)).sort(byName);
  // Paid trucks with no tracker yet: the oldest trackerless trucks fill them.
  const openSlots = Math.max(0, co.truck_limit - tracking.length);
  const waiting = all.filter((v) => v.status !== 'paused' && !deviceFor.has(v.id)).slice(0, openSlots);
  const free = openSlots - waiting.length;
  const pendingShip = (shipments.data ?? []).some((s) => s.status === 'pending');

  renderNext(live, live && (justPaid || pendingShip), pendingShip);
  renderPlan(co, live, plan, paused.length);
  renderTrucks(co, live, plan, { tracking, paused, waiting, free, openSlots, pendingShip, deviceFor, pauses: pauses.data ?? [], count: all.length });
  renderShipments(shipments.data ?? []);
  renderTeam(team.data ?? [], live);
  renderRecords(co, live);
}

function renderNext(live, on, pendingShip) {
  show($('whats-next'), on);
  show($('open-app'), live && !on);
  show($('next-ship'), pendingShip);
  if (config.appStoreUrl) { $('ios-link').href = config.appStoreUrl; show($('ios-link')); }
  if (config.playStoreUrl) { $('android-link').href = config.playStoreUrl; show($('android-link')); }
  show($('next-store'), Boolean(config.appStoreUrl || config.playStoreUrl));
}

// The Subscription card: what you pay for, at what price, and when.
function renderPlan(co, live, plan, pausedCount) {
  const neverPaid = !live && plan && plan.returning === false;
  $('status-tag').replaceWith(Object.assign(tag(neverPaid ? ['Not started', ''] : STATUS[co.status]), { id: 'status-tag' }));
  const facts = live && plan?.active;
  show($('plan-facts'), Boolean(facts));
  show($('portal'), live || !neverPaid);
  show($('cancel'), live && !plan?.cancel_at);
  show($('resubscribe'), !live);
  $('resubscribe').textContent = neverPaid ? 'Start subscription' : 'Restart subscription';

  const until = plan?.next_charge?.at ?? plan?.period_end ?? null;
  show($('cancel-info'), live && !plan?.cancel_at);
  $('cancel-info').textContent = until
    ? `No fee. You keep access until ${day(until * 1000)}, keep the trackers, and can download your records for 12 months. No call, no email, no notice period.`
    : 'No fee. You keep access to the end of the month you paid for, keep the trackers, and can download your records for 12 months. No call, no email, no notice period.';

  if (!live) {
    show($('plan-line'));
    $('plan-line').textContent = neverPaid
      ? "Your subscription hasn't started. Nothing has been charged."
      : 'Your subscription has ended. Your trucks and crew access are locked until it restarts.';
    return;
  }
  const billed = facts ? plan.trucks_billed : co.truck_limit;
  // The facts already say it; the line stands in when Stripe can't be read, or says when it ends.
  show($('plan-line'), !facts || Boolean(plan?.cancel_at));
  $('plan-line').textContent = plan?.cancel_at
    ? `Your subscription ends on ${day(plan.cancel_at * 1000)}. You keep full access until then, and your records stay downloadable for 12 months after.`
    : `${trucksWord(billed)} on your bill${pausedCount ? ` · ${pausedCount} paused (free)` : ''}`;
  if (!facts) return;
  const small = (text) => el('small', {}, text);
  $('f-billed').replaceChildren(String(plan.trucks_billed), small(plan.trucks_billed === 1 ? 'truck' : 'trucks'));
  $('f-paused').replaceChildren(String(pausedCount), small(pausedCount ? 'free while paused' : 'none'));
  $('f-price').replaceChildren(plan.price.amount == null ? '—' : money(plan.price.amount, plan.price.currency), small(`each ${plan.price.interval}`));
  if (plan.cancel_at) $('f-next').replaceChildren('None', small(`ends ${shortDay(plan.cancel_at * 1000)}`));
  else if (plan.trucks_billed === 0) $('f-next').replaceChildren('Nothing', small('every truck is paused'));
  else $('f-next').replaceChildren(
    plan.next_charge.at ? shortDay(plan.next_charge.at * 1000) : '—',
    small(plan.next_charge.amount == null ? '' : `${money(plan.next_charge.amount, plan.price.currency)} plus any tax`));
}

/**
 * Ask in place: the row's buttons give way to one sentence and two buttons.
 * Red only here, never on the list itself.
 */
function askInline(slot, text, yes, tone, onYes) {
  const keep = [...slot.childNodes];
  const restore = () => slot.replaceChildren(...keep);
  const go = el('button', { class: tone, type: 'button' }, yes);
  const box = el('div', { class: 'confirm' },
    el('p', {}, text),
    el('div', { class: 'row' }, go, el('button', { type: 'button', class: 'quiet', onclick: restore }, 'Keep')));
  go.addEventListener('click', async () => {
    go.disabled = true;
    go.textContent = 'Working…';
    try {
      await onYes();
    } finally {
      if (box.isConnected) restore();
    }
  });
  slot.replaceChildren(box);
  go.focus();
}

function renderTrucks(co, live, plan, t) {
  show($('trucks-card'), live);
  if (!live) return;
  const active = co.status === 'active';
  const left = new Map(t.pauses.map((p) => [p.vehicle_id, p.days_left]));

  const row = (v, status, actions) => {
    const slot = el('div', { class: 'actions' }, ...actions);
    return el('div', { class: 'item' }, el('div', { class: 'who' }, el('strong', {}, v.name), status), slot);
  };

  const trackingRows = t.tracking.map((v) => {
    const d = t.deviceFor.get(v.id);
    const actions = [];
    if (active) {
      actions.push(el('button', { type: 'button', onclick: (e) => askPause(v, e.currentTarget.parentElement) }, 'Pause'));
      if (co.truck_limit > 1) actions.push(el('button', { type: 'button', class: 'quiet', 'aria-label': `Remove ${v.name} from your plan`, onclick: (e) => askRemove(v, false, e.currentTarget.parentElement) }, 'Remove'));
    }
    return row(v, tag(TRACKER[d.status] ?? TRACKER.new), actions);
  });
  const pausedRows = t.paused.map((v) => {
    const daysLeft = left.get(v.id);
    const status = el('span', { class: 'tag' }, `Paused, free${daysLeft == null ? '' : ` · ${days(daysLeft)} left this year`}`);
    const actions = active
      ? [el('button', { type: 'button', onclick: (e) => askResume(v, e.currentTarget.parentElement) }, 'Resume'),
         el('button', { type: 'button', class: 'quiet', 'aria-label': `Remove ${v.name} from your plan`, onclick: (e) => askRemove(v, true, e.currentTarget.parentElement) }, 'Remove')]
      : [];
    return row(v, status, actions);
  });
  const waitingRows = t.waiting.map((v) => row(v, el('span', { class: 'tag' }, t.pendingShip ? 'Tracker on the way' : 'No tracker yet. Pair one in the app.'), []));

  fill($('trucks'), trackingRows, waitingRows, pausedRows,
    trackingRows.length + waitingRows.length + pausedRows.length === 0 ? el('p', { class: 'dim' }, 'No trucks on your plan yet.') : null);

  // A paid truck with no tracker in it, and none on the way: it can come off the bill.
  const spare = t.pendingShip ? 0 : t.openSlots;
  show($('slot-line'), active && spare > 0 && co.truck_limit > 1);
  $('slot-text').textContent = `You pay for ${trucksWord(spare)} with no tracker in ${spare === 1 ? 'it' : 'them'}.`;

  // One way to add a truck: a paid slot that's free takes a name; otherwise pay for one.
  const canAdd = active && !plan?.cancel_at;
  show($('add'), canAdd);
  const payFor = t.free <= 0;
  show($('add-pay'), payFor);
  $('add-go').textContent = payFor ? 'Pay and add' : 'Add truck';
  $('add-name').value = $('add-name').value || `Truck ${t.count + 1}`;
  if (prices?.subscription?.amount != null && prices?.initiation?.amount != null) {
    $('add-cost').textContent = `Adds ${money(prices.subscription.amount)} a month. Tracker ${money(prices.initiation.amount)} once, shipped to you.`;
  }
  const ship = plan?.ship_to;
  const a = ship?.address ?? null;
  const lines = [ship?.name, a?.line1, a?.line2, [a?.city, a?.state, a?.postal_code].filter(Boolean).join(', ')].filter(Boolean);
  $('add-ship').textContent = lines.length ? `Ships to ${lines.join(', ')}.` : '';
  show($('add-ship'), lines.length > 0);
}

function renderShipments(rows) {
  show($('ship-card'), rows.length > 0);
  fill($('shipments'), rows.map((s) =>
    el('div', { class: 'item' },
      el('div', { class: 'who' },
        el('strong', {}, `${s.quantity} ${s.quantity === 1 ? 'tracker' : 'trackers'}`),
        el('span', { class: 'small' }, `Ordered ${day(s.created_at)}`, s.tracking_number ? [' · Tracking ', trackingLink(s.tracking_number)] : null)),
      tag(SHIPMENT[s.status] ?? SHIPMENT.pending))));
}

function renderTeam(people, live) {
  show($('team-card'), live);
  $('team-count').textContent = `· ${people.length}`;
  fill($('team'), people.map((p) => {
    const slot = el('div', { class: 'actions' },
      p.role === 'owner' ? null : el('button', { type: 'button', class: 'quiet', 'aria-label': `Remove ${p.name}`, onclick: (e) => askRemovePerson(p, e.currentTarget.parentElement) }, 'Remove'));
    return el('div', { class: 'item' },
      el('div', { class: 'who' }, el('strong', {}, p.name), el('span', { class: 'small' }, [p.title ?? p.role, p.phone ? prettyPhone(p.phone) : null].filter(Boolean).join(' · '))),
      tag(p.status === 'no_app' ? ['No app', ''] : p.status === 'invited' ? ['Not signed in yet', ''] : ['Active', 'good']),
      slot);
  }));
}

// Records: open while subscribed, and for 12 months after cancelling.
function renderRecords(co, live) {
  const until = co.cancelled_at ? new Date(co.cancelled_at) : null;
  if (until) until.setMonth(until.getMonth() + 12);
  const open = live || (until && until > new Date());
  show($('records'), Boolean(open));
  if (!live && open) {
    $('records').open = true;
    $('records-line').textContent = `Your subscription has ended, but your records are still yours. You can download them here until ${day(until)}.`;
  }
  if (!$('export-from').value) setRange('year');
}

function setRange(range) {
  const today = new Date();
  let from = new Date(today.getFullYear(), 0, 1);
  let to = today;
  if (range === 'last-year') { from = new Date(today.getFullYear() - 1, 0, 1); to = new Date(today.getFullYear() - 1, 11, 31); }
  if (range === 'last-month') { from = new Date(today.getFullYear(), today.getMonth() - 1, 1); to = new Date(today.getFullYear(), today.getMonth(), 0); }
  if (range === '30') from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29);
  $('export-from').value = isoDay(from);
  $('export-to').value = isoDay(to);
  for (const b of $('export-range').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.range === range));
}
$('export-range').addEventListener('click', (e) => { if (e.target.dataset.range) setRange(e.target.dataset.range); });
for (const id of ['export-from', 'export-to']) $(id).addEventListener('input', () => {
  for (const b of $('export-range').querySelectorAll('button')) b.setAttribute('aria-pressed', 'false');
});

// ── Actions ────────────────────────────────────────────────────────────────
async function act(noteId, fn) {
  setNote($(noteId), '');
  try {
    await fn();
  } catch (e) {
    setNote($(noteId), e.message || 'Something went wrong. Try again.');
  }
}
const check = ({ error }) => {
  if (error) {
    console.warn(error.message);
    throw new Error("That didn't work. Try again.");
  }
};

$('portal').addEventListener('click', () => act('plan-note', async () => { location.href = (await billing('portal')).url; }));
$('cancel').addEventListener('click', () => act('plan-note', async () => { location.href = (await billing('cancel')).url; }));

function askPause(v, slot) {
  askInline(slot, `Pause ${v.name}? It comes off your bill now and stops tracking. No refund for the rest of this month. Resume any time, no setup fee.`, 'Pause', 'primary',
    () => act('trucks-note', async () => { await billing('pause_truck', { vehicle_id: v.id }); await render(); }));
}
function askResume(v, slot) {
  askInline(slot, `Resume ${v.name}? It starts tracking and goes back on your bill. No setup fee.`, 'Resume', 'primary',
    () => act('trucks-note', async () => { await billing('resume_truck', { vehicle_id: v.id }); await render(); }));
}
function askRemove(v, isPaused, slot) {
  const text = isPaused
    ? `Remove ${v.name} from your plan? It's paused, so it's already off your bill. Its tracker is unpaired.`
    : `Remove ${v.name} from your plan? Its tracker is unpaired and your next bill is one truck less. No refund for the rest of this month. Only parking it? Pause it instead.`;
  askInline(slot, text, 'Remove', 'bad',
    () => act('trucks-note', async () => { await billing('remove_truck', { vehicle_id: v.id }); await render(); }));
}
function askRemovePerson(p, slot) {
  askInline(slot, `Remove ${p.name}? They lose access right away.`, 'Remove', 'bad',
    () => act('team-note', async () => { check(await supabase.rpc('remove_user', { p_user_id: p.id })); await render(); }));
}
$('slot-drop').addEventListener('click', (e) => {
  askInline(e.currentTarget.parentElement, 'Take one truck off your bill? Your next bill is one truck less. No refund for the rest of this month.', 'Take it off', 'bad',
    () => act('trucks-note', async () => { await billing('remove_truck', {}); await render(); }));
});

// Add a truck: open the small form, then name only (free slot) or pay.
$('add-open').addEventListener('click', () => {
  show($('add-open'), false);
  show($('add-form'));
  $('add-name').focus();
  $('add-name').select();
});
$('add-cancel').addEventListener('click', () => { show($('add-form'), false); show($('add-open')); });
$('add-form').addEventListener('submit', (e) => {
  e.preventDefault();
  act('trucks-note', async () => {
    const name = $('add-name').value.trim().slice(0, 60);
    if (!name) throw new Error('Give the truck a name.');
    $('add-go').disabled = true;
    try {
      if ($('add-go').textContent === 'Pay and add') {
        location.href = (await billing('add_trucks', { count: 1, name })).url;
        return;
      }
      check(await supabase.from('vehicles').insert({ name }));
      $('add-name').value = '';
      show($('add-form'), false);
      show($('add-open'));
      await render();
    } finally {
      $('add-go').disabled = false;
    }
  });
});

$('export').addEventListener('submit', (e) => {
  e.preventDefault();
  act('records-note', async () => {
    $('export-go').disabled = true;
    try {
      const kind = $('export-kind').value;
      const from = $('export-from').value;
      const to = $('export-to').value;
      const { data, error } = await supabase.rpc('export_records', { p_kind: kind, p_from: from, p_to: to });
      if (error) {
        console.warn(error.message);
        throw new Error("Couldn't make the file. Check the dates and try again.");
      }
      if (data.trim().split('\n').length < 2 || (kind === 'mileage' && /\nTotal miles,0\.0\s*$/.test(data))) {
        return setNote($('records-note'), 'Nothing was recorded in that period.', 'info');
      }
      download(`${kind.replace('_', '-')}-${from}-to-${to}.csv`, data);
    } finally {
      $('export-go').disabled = false;
    }
  });
});

$('sign-out').addEventListener('click', async () => { await signOutHere(); location.replace('dashboard.html'); });

// ── Start ──────────────────────────────────────────────────────────────────
billing('prices').then((p) => { prices = p; fillSupport(p.support); }).catch(() => {});
phoneSignIn($('sign-in'), route);
await route();
