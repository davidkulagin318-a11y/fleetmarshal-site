// GPS tracking notice for employees, in English and Spanish.
// Plain script, no network: nothing typed here leaves the page.
// The wording is the same for every state. The state is printed on the notice
// and never used to pick words.

// ---- The words. No page access, so they can be checked by themselves. ----

const RECORDS = ['location', 'speed', 'trips', 'jobsite', 'engine', 'mileage', 'enginedata', 'unplug'];
const USES = ['dispatch', 'proof', 'payroll', 'mileage', 'theft', 'safety'];
const VIEWERS = ['owner', 'office', 'leads'];
const SIGN_LINE = '_'.repeat(36);

const NOTICE_WORDS = {
  en: {
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    date: (day, month, year) => `${month} ${day}, ${year}`,
    title: 'NOTICE OF GPS TRACKING ON COMPANY VEHICLES',
    company: 'Company', state: 'State', effective: 'Effective date',
    intro: (company) => `${company} uses GPS tracking devices in company vehicles. This notice tells you what is recorded, when, who can see it and what it is used for.`,
    vehicles: 'Vehicles covered', allVehicles: 'all company vehicles',
    ownedOnly: 'Company-owned vehicles only. This notice does not cover a vehicle you own.',
    recorded: 'What is recorded',
    records: { location: 'location', speed: 'speed', trips: 'trips and stops', jobsite: 'time at job sites', engine: 'engine on and off', mileage: 'mileage', enginedata: 'engine hours and fault codes', unplug: 'whether the tracker was unplugged' },
    when: 'When',
    hoursOnly: 'The company looks at tracking during working hours only. The device may keep recording outside those hours.',
    stolen: 'If a vehicle is missing or stolen, the company may look up where it is at any time.',
    afterHours: 'The company looks at tracking during working hours. For vehicles that go home with an employee, it may also look after hours.',
    why: 'Why',
    who: 'Who can see it',
    viewers: { owner: 'the owner', office: 'office staff and dispatchers', leads: 'supervisors and crew leads' },
    keep: 'How long records are kept',
    used: 'What it is used for',
    uses: { dispatch: 'dispatch', proof: 'proof of service for customers', payroll: 'hours for payroll', mileage: 'mileage and maintenance records', theft: 'theft recovery', safety: 'safety' },
    discipline: 'Discipline',
    disciplineYes: 'Yes. The company may use tracking records in discipline.',
    disciplineNo: 'No. The company will not use tracking records in discipline.',
    device: 'The device',
    tamper: 'Do not unplug, move or cover the tracking device. If it comes loose, report it right away.',
    questions: 'Questions', ask: (contact) => `Ask ${contact}.`,
    ackTitle: 'ACKNOWLEDGMENT',
    ack: 'Signing below means I received a copy of this notice.',
    ackConsent: 'Signing below means I received a copy of this notice and I agree to the tracking it describes on the company vehicles I drive.',
    name: 'Employee name (print)', signature: 'Signature', signed: 'Date',
    blank: {
      company: '[Company name]', effective: '[Date]', recorded: '[What is recorded]', why: '[Say why]',
      who: '[Who can see it]', keep: '[How long]', used: '[What it is used for]',
      discipline: '[Say whether tracking records may be used in discipline]', contact: '[Contact person]',
    },
  },
  es: {
    months: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    date: (day, month, year) => `${day} de ${month} de ${year}`,
    title: 'AVISO DE RASTREO POR GPS EN LOS VEHÍCULOS DE LA EMPRESA',
    company: 'Empresa', state: 'Estado', effective: 'Fecha de inicio',
    intro: (company) => `${company} usa dispositivos de rastreo por GPS en los vehículos de la empresa. Este aviso le explica qué se registra, cuándo, quién puede verlo y para qué se usa.`,
    vehicles: 'Vehículos incluidos', allVehicles: 'todos los vehículos de la empresa',
    ownedOnly: 'Solo vehículos que son propiedad de la empresa. Este aviso no cubre su vehículo personal.',
    recorded: 'Qué se registra',
    records: { location: 'ubicación', speed: 'velocidad', trips: 'viajes y paradas', jobsite: 'tiempo en cada lugar de trabajo', engine: 'encendido y apagado del motor', mileage: 'millas recorridas', enginedata: 'horas del motor y códigos de falla', unplug: 'si el rastreador fue desconectado' },
    when: 'Cuándo',
    hoursOnly: 'La empresa revisa el rastreo solo durante el horario de trabajo. El dispositivo puede seguir registrando fuera de ese horario.',
    stolen: 'Si un vehículo se pierde o lo roban, la empresa puede buscar dónde está a cualquier hora.',
    afterHours: 'La empresa revisa el rastreo durante el horario de trabajo. En los vehículos que un empleado se lleva a casa, también puede revisarlo fuera del horario de trabajo.',
    why: 'Motivo',
    who: 'Quién puede verlo',
    viewers: { owner: 'el dueño o la dueña de la empresa', office: 'el personal de oficina y de despacho', leads: 'los supervisores y encargados de cuadrilla' },
    keep: 'Cuánto tiempo se guardan los registros',
    used: 'Para qué se usa',
    uses: {
      dispatch: 'asignar y coordinar los trabajos', proof: 'comprobarle al cliente que se hizo el servicio',
      payroll: 'revisar las horas para el pago', mileage: 'llevar el control de las millas y del mantenimiento',
      theft: 'recuperar un vehículo robado', safety: 'cuidar la seguridad',
    },
    discipline: 'Medidas disciplinarias',
    disciplineYes: 'Sí. La empresa puede usar los registros del rastreo para tomar medidas disciplinarias.',
    disciplineNo: 'No. La empresa no usará los registros del rastreo para tomar medidas disciplinarias.',
    device: 'El dispositivo',
    tamper: 'No desconecte, mueva ni tape el dispositivo de rastreo. Si se afloja o se cae, avise de inmediato.',
    questions: 'Preguntas', ask: (contact) => `Hable con ${contact}.`,
    ackTitle: 'ACUSE DE RECIBO',
    ack: 'Con mi firma confirmo que recibí una copia de este aviso.',
    ackConsent: 'Con mi firma confirmo que recibí una copia de este aviso y que acepto el rastreo que describe en los vehículos de la empresa que manejo.',
    name: 'Nombre completo (en letra de molde)', signature: 'Firma', signed: 'Fecha',
    blank: {
      company: '[Nombre de la empresa]', effective: '[Fecha]', recorded: '[Qué se registra]', why: '[Explique el motivo]',
      who: '[Quién puede verlo]', keep: '[Cuánto tiempo]', used: '[Para qué se usa]',
      discipline: '[Indique si los registros del rastreo pueden usarse para medidas disciplinarias]', contact: '[Persona de contacto]',
    },
  },
};

// Turns what was typed and ticked into clean values. Unknown ticks are dropped
// and lists keep one fixed order, so the notice reads the same every time.
function readPolicy(raw = {}) {
  const line = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const picked = (all, v) => all.filter((key) => Array.isArray(v) && v.includes(key));
  return {
    company: line(raw.company, 80),
    state: line(raw.state, 40),
    effective: /^\d{4}-\d{2}-\d{2}$/.test(raw.effective || '') ? raw.effective : '', // YYYY-MM-DD
    contact: line(raw.contact, 80),
    vehicles: line(raw.vehicles, 120),
    records: picked(RECORDS, raw.records),
    when: raw.when === 'after' ? 'after' : 'hours',
    why: line(raw.why, 120),
    viewers: picked(VIEWERS, raw.viewers),
    otherViewers: line(raw.otherViewers, 80),
    keep: line(raw.keep, 60),
    uses: picked(USES, raw.uses),
    discipline: raw.discipline === 'yes' || raw.discipline === 'no' ? raw.discipline : '',
    tamper: Boolean(raw.tamper),
    consent: Boolean(raw.consent),
  };
}

// "2027-01-05" -> "January 5, 2027" or "5 de enero de 2027". Empty when it is not a real date.
function policyDate(iso, lang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const real = new Date(Date.UTC(year, month - 1, day));
  if (real.getUTCFullYear() !== year || real.getUTCMonth() !== month - 1 || real.getUTCDate() !== day) return '';
  const w = NOTICE_WORDS[lang === 'es' ? 'es' : 'en'];
  return w.date(day, w.months[month - 1], year);
}

// "12 months" -> "12 meses". Anything not that plain is left as it was typed.
function keepInSpanish(text) {
  const m = /^(\d+)\s*(day|week|month|year)s?$/i.exec(text.trim());
  if (!m) return text;
  const n = Number(m[1]);
  const [one, many] = { day: ['día', 'días'], week: ['semana', 'semanas'], month: ['mes', 'meses'], year: ['año', 'años'] }[m[2].toLowerCase()];
  return `${n} ${n === 1 ? one : many}`;
}

// The notice as plain text, in one language. Anything left empty shows as a
// [bracket] so it gets filled in by hand, not skipped.
function policyNotice(p, lang) {
  const es = lang === 'es';
  const w = NOTICE_WORDS[es ? 'es' : 'en'];
  const bare = (s) => s.replace(/[\s.]+$/, ''); // the sentence adds its own full stop
  const company = p.company || w.blank.company;

  const viewers = p.viewers.map((key) => w.viewers[key]);
  if (p.otherViewers) viewers.push(bare(p.otherViewers));

  let when = p.when === 'after'
    ? `${w.afterHours} ${w.why}: ${bare(p.why) || w.blank.why}.`
    : w.hoursOnly;
  if (p.when !== 'after' && p.uses.includes('theft')) when += ` ${w.stolen}`;

  const sections = [
    `${w.vehicles}: ${bare(p.vehicles) || w.allVehicles}. ${w.ownedOnly}`,
    `${w.recorded}: ${p.records.length ? `${p.records.map((key) => w.records[key]).join(', ')}.` : w.blank.recorded}`,
    `${w.when}: ${when}`,
    `${w.who}: ${viewers.length ? `${viewers.join(', ')}.` : w.blank.who}`,
    `${w.keep}: ${p.keep ? `${bare(es ? keepInSpanish(p.keep) : p.keep)}.` : w.blank.keep}`,
    `${w.used}: ${p.uses.length ? `${p.uses.map((key) => w.uses[key]).join(', ')}.` : w.blank.used}`,
    `${w.discipline}: ${p.discipline === 'yes' ? w.disciplineYes : p.discipline === 'no' ? w.disciplineNo : w.blank.discipline}`,
  ];
  if (p.tamper) sections.push(`${w.device}: ${w.tamper}`);
  sections.push(`${w.questions}: ${p.contact ? w.ask(bare(p.contact)) : w.blank.contact}`);

  const head = [`${w.company}: ${company}`];
  if (p.state) head.push(`${w.state}: ${p.state}`);
  head.push(`${w.effective}: ${policyDate(p.effective, lang) || w.blank.effective}`);

  return [
    w.title,
    '',
    ...head,
    '',
    w.intro(company),
    '',
    ...sections.flatMap((text, i) => [`${i + 1}. ${text}`, '']),
    w.ackTitle,
    '',
    p.consent ? w.ackConsent : w.ack,
    '',
    `${w.name}: ${SIGN_LINE}`,
    '',
    `${w.signature}: ${SIGN_LINE}`,
    '',
    `${w.signed}: ${SIGN_LINE}`,
  ].join('\n');
}

// What the form still needs, in the boss's words.
function policyGaps(p) {
  const gaps = [];
  if (!p.company) gaps.push('company name');
  if (!policyDate(p.effective, 'en')) gaps.push('date it takes effect');
  if (!p.contact) gaps.push('who to ask');
  if (!p.records.length) gaps.push('what is recorded');
  if (p.when === 'after' && !p.why) gaps.push('why after hours');
  if (!p.viewers.length && !p.otherViewers) gaps.push('who can see it');
  if (!p.keep) gaps.push('how long records are kept');
  if (!p.uses.length) gaps.push('what it is used for');
  if (!p.discipline) gaps.push('discipline, yes or no');
  return gaps;
}

// ---- The page. ----

function startPolicyPage() {
  const $ = (id) => document.getElementById(id);
  const ticked = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((input) => input.value);
  const boxes = { en: $('notice-en'), es: $('notice-es') };
  const edited = { en: false, es: false }; // once they type in a notice, we stop rewriting it under them
  let showing = 'both';

  const shown = () => (showing === 'both' ? ['en', 'es'] : [showing]);

  // A notice box is as tall as its text, so the whole page can be read without scrolling inside it.
  function fit(box) {
    box.style.height = 'auto';
    box.style.height = `${box.scrollHeight + 2}px`;
  }

  function render() {
    const p = readPolicy({
      company: $('company').value, state: $('state').value, effective: $('effective').value, contact: $('contact').value,
      vehicles: $('vehicles').value, records: ticked('rec'), when: ticked('when')[0], why: $('why').value,
      viewers: ticked('who'), otherViewers: $('who-other').value, keep: $('keep').value,
      uses: ticked('use'), discipline: ticked('discipline')[0], tamper: $('tamper').checked, consent: $('consent').checked,
    });
    $('wrap-why').classList.toggle('hidden', p.when !== 'after');

    const gaps = policyGaps(p);
    $('gaps').textContent = gaps.length ? `Still blank: ${gaps.join(', ')}.` : '';
    $('gaps').classList.toggle('hidden', !gaps.length);

    for (const lang of ['en', 'es']) {
      if (!edited[lang]) boxes[lang].value = policyNotice(p, lang);
    }
    for (const part of document.querySelectorAll('[data-part]')) part.classList.toggle('hidden', !shown().includes(part.dataset.part));
    $('edited').classList.toggle('hidden', !shown().some((lang) => edited[lang]));
    for (const lang of shown()) fit(boxes[lang]);
  }

  $('policy').addEventListener('input', (e) => { if (e.target.tagName !== 'TEXTAREA') render(); });
  $('policy').addEventListener('change', (e) => { if (e.target.tagName !== 'TEXTAREA') render(); });

  for (const lang of ['en', 'es']) {
    boxes[lang].addEventListener('input', () => {
      edited[lang] = true;
      $('edited').classList.remove('hidden');
      fit(boxes[lang]);
    });
  }
  $('rebuild').addEventListener('click', () => {
    edited.en = false;
    edited.es = false;
    render();
  });

  $('lang').addEventListener('click', (e) => {
    const picked = e.target.dataset.show;
    if (!picked) return;
    showing = picked;
    for (const button of $('lang').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button === e.target));
    render();
  });

  for (const lang of ['en', 'es']) {
    const button = $(`copy-${lang}`);
    const label = button.textContent;
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(boxes[lang].value); } catch { boxes[lang].select(); document.execCommand('copy'); }
      button.textContent = 'Copied';
      setTimeout(() => { button.textContent = label; }, 1500);
    });
  }

  // Printing. A text box prints only what fits its box and can't run on to the
  // next sheet, so the paper gets the same words as plain text: one language a sheet.
  // The type starts at 11pt and steps down until the notice fits the smallest
  // sheet we plan for: US Letter with 0.75 inch margins, 7 by 9.5 inches of paper.
  // It is measured a little tighter than that, because paper wraps lines slightly
  // differently from a screen.
  function readyToPrint() {
    const sheet = $('print-sheet');
    sheet.textContent = '';
    sheet.classList.remove('hidden'); // it has to be on the page to be measured
    shown().forEach((lang, i) => {
      const page = document.createElement('div');
      page.lang = lang;
      page.textContent = boxes[lang].value;
      page.style.whiteSpace = 'pre-wrap';
      page.style.overflowWrap = 'anywhere';
      page.style.lineHeight = '1.4';
      page.style.color = '#000'; // black on white even when the screen is in dark mode
      page.style.background = '#fff';
      if (i > 0) page.style.breakBefore = 'page';
      sheet.append(page);
      page.style.width = '6.8in';
      let points = 11;
      page.style.fontSize = `${points}pt`;
      while (points > 9 && page.getBoundingClientRect().height > 9.1 * 96) {
        points -= 0.5;
        page.style.fontSize = `${points}pt`;
      }
      page.style.width = ''; // on paper it runs the full width, which is never narrower
    });
    for (const part of document.querySelectorAll('[data-screen]')) part.classList.add('no-print');
  }
  function donePrinting() {
    $('print-sheet').classList.add('hidden');
    $('print-sheet').textContent = '';
    for (const part of document.querySelectorAll('[data-screen]')) part.classList.remove('no-print');
  }
  window.addEventListener('beforeprint', readyToPrint); // also covers Ctrl+P and the browser's own menu
  window.addEventListener('afterprint', donePrinting);
  $('print').addEventListener('click', () => {
    readyToPrint();
    window.print();
  });

  window.addEventListener('resize', () => { for (const lang of shown()) fit(boxes[lang]); });
  render();
}

if (typeof document !== 'undefined') startPolicyPage();
