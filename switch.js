// Plain script, no network: this page works with nothing behind it.
const $ = (id) => document.getElementById(id);
const show = (node, on = true) => node.classList.toggle('hidden', !on);
const DAY = 86400000;
const long = (d) => d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const plain = (d) => d.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
const stamp = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const startOfToday = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };


let noticeDays = 60;
let letterEdited = false; // once they type in the letter, we stop rewriting it under them

function parts() {
  const value = $('renewal').value; // YYYY-MM-DD
  if (!value) return null;
  const [y, m, d] = value.split('-').map(Number);
  const renewal = new Date(y, m - 1, d);
  const last = new Date(y, m - 1, d - noticeDays);
  return { renewal, last, daysLeft: Math.round((last - startOfToday()) / DAY) };
}

function letter(p) {
  const provider = $('provider').value.trim() || '[Tracking company]';
  const business = $('business').value.trim() || '[Your business name]';
  const account = $('account').value.trim();
  const signer = $('signer').value.trim() || '[Your name]';
  const contact = $('contact').value.trim() || '[Your phone or email]';
  return [
    plain(new Date()),
    '',
    provider,
    'Attn: Cancellations',
    '',
    `Re: Notice of non-renewal, ${business}${account ? `, account ${account}` : ''}`,
    '',
    'To whom it may concern:',
    '',
    `This letter is written notice that ${business} will not renew its agreement with ${provider}. The current term ends on ${plain(p.renewal)}. Please cancel all services and stop all billing as of that date.`,
    '',
    `This notice is given ${Math.max(0, Math.round((p.renewal - startOfToday()) / DAY))} days before the end of the term. The agreement asks for ${noticeDays}.`,
    '',
    'Please confirm in writing that you have received this notice, the date service ends, and how any equipment should be returned.',
    '',
    'Sincerely,',
    '',
    '',
    signer,
    business,
    contact,
  ].join('\n');
}

function render() {
  const p = parts();
  show($('result'), Boolean(p));
  show($('letter-card'), Boolean(p));
  if (!p) return;

  const late = p.daysLeft < 0;
  $('last-day').textContent = long(p.last);
  $('last-day').classList.toggle('late', late);
  $('countdown').textContent = late
    ? `That was ${-p.daysLeft} ${p.daysLeft === -1 ? 'day' : 'days'} ago, so this term has probably renewed already. Send the letter anyway so the next renewal can't catch you, and ask them for the new end date in writing.`
    : p.daysLeft === 0 ? 'That is today. Send the letter now.'
    : `${p.daysLeft} ${p.daysLeft === 1 ? 'day' : 'days'} from today. Sending it earlier is fine, and safer.`;
  show($('ics'), !late);
  const remind = reminderDay(p);
  $('ics-note').textContent = late ? '' : `The reminder is set for ${plain(remind)}${remind.getTime() === startOfToday().getTime() + DAY ? ', tomorrow, because the deadline is close' : ', two weeks before the deadline'}.`;

  if (!letterEdited) $('letter').value = letter(p);
  const subject = `Notice of non-renewal${$('business').value.trim() ? `: ${$('business').value.trim()}` : ''}`;
  $('email').href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent($('letter').value)}`;
}

// Two weeks before the last day, or tomorrow if that has already gone by.
function reminderDay(p) {
  const twoWeeks = new Date(p.last.getFullYear(), p.last.getMonth(), p.last.getDate() - 14);
  const tomorrow = new Date(startOfToday().getTime() + DAY);
  return twoWeeks > tomorrow ? twoWeeks : tomorrow;
}

$('notice').addEventListener('click', (e) => {
  const picked = e.target.dataset.days;
  if (!picked) return;
  noticeDays = Number(picked);
  $('notice-other').value = '';
  for (const b of $('notice').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === e.target));
  render();
});
$('notice-other').addEventListener('input', () => {
  const n = Number($('notice-other').value);
  if ($('notice-other').value === '' || !Number.isFinite(n) || n < 0 || n > 365) return;
  noticeDays = Math.round(n);
  for (const b of $('notice').querySelectorAll('button')) b.setAttribute('aria-pressed', 'false');
  render();
});
for (const id of ['provider', 'renewal', 'business', 'account', 'signer', 'contact']) $(id).addEventListener('input', render);
$('letter').addEventListener('input', () => { letterEdited = true; render(); });

$('ics').addEventListener('click', () => {
  const p = parts();
  if (!p) return;
  const day = reminderDay(p);
  const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  const provider = $('provider').value.trim() || 'tracking company';
  const esc = (s) => s.replace(/[\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fleet Marshal//Contract reminder//EN', 'BEGIN:VEVENT',
    `UID:${Date.now()}-contract-notice@fleetmarshal`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${stamp(day)}`, `DTEND;VALUE=DATE:${stamp(next)}`,
    `SUMMARY:${esc(`Send cancellation notice to ${provider}`)}`,
    `DESCRIPTION:${esc(`Last day to give notice: ${long(p.last)}. The contract renews on ${plain(p.renewal)} unless they get ${noticeDays} days' written notice.`)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Send the cancellation notice', 'TRIGGER;RELATED=START:PT9H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'cancel-tracking-contract.ics' });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
});

$('print').addEventListener('click', () => {
  // A textarea prints only what fits its box, so size it to the whole letter first.
  $('letter').style.height = 'auto';
  $('letter').style.height = `${$('letter').scrollHeight + 4}px`;
  window.print();
});
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('letter').value); } catch { $('letter').select(); document.execCommand('copy'); }
  $('copy').textContent = 'Copied';
  setTimeout(() => ($('copy').textContent = 'Copy'), 1500);
});
