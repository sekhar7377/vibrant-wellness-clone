// Report content. Categories keep the same names, icons, 3D models, hotspots and
// videos as before; each one now holds more lab panels.
// Values come from lab-data.js and change with the female / male switch.
import { PARAMS, PANELS, PATIENTS, VISITS, historyFor } from './lab-data.js';
import { BRAND } from './brand.js';
import { PACKAGES, packageFor, inPackage } from './packages.js';
export { PACKAGES, packageFor };

export const BRAND_NAME = BRAND.name;

const DISCLAIMER = 'These results are for information only. Please discuss them with your doctor, who can read them alongside your health history.';
const RANGE_NOTE = 'Reference ranges are typical adult ranges used for this sample. Each lab prints its own ranges, which may differ slightly.';
const CRITICAL_NOTE = 'One or more values are outside the critical limit. Please contact your doctor or the lab today.';

const res = (label, id) => ({ label, report: id });
const pair = id => [res('Your Results', id), res('Test Overview', id + ':about')];

/* ---------------- categories (same 7, same models and videos) ---------------- */
export const CATEGORIES = [
  {
    name: 'Neurology', icon: 'icon_brain', model: 'brain', anchor: 'brain',
    tips: [
      { label: 'Vitamin B12 & Folate', video: 'videos/NeuralHealthV03.mp4', tabs: pair('b12') },
      { label: 'Vitamin D & Minerals', video: 'videos/Neurotransmiters.mp4', tabs: pair('vitd') }
    ]
  },
  {
    name: 'Cardiovascular', icon: 'icon_heart', model: 'heart', anchor: 'heart',
    tips: [
      { label: 'Lipid Profile', video: 'videos/CardioZoomerNew.mp4', tabs: pair('lipid') },
      { label: 'Heart Risk Markers', video: 'videos/CardioZoomerNew.mp4', tabs: pair('heart') }
    ]
  },
  {
    name: 'Liver & Kidney', icon: 'icon_toxins', model: 'liver', anchor: 'liver',
    tips: [
      { label: 'Liver Function', video: 'videos/ToxinsV03.mp4', tabs: pair('lft') },
      { label: 'Kidney Function', tabs: pair('kft') },
      { label: 'Urine Routine', tabs: pair('urine') }
    ]
  },
  {
    name: 'Gut Health', icon: 'icon_int', model: 'intestine', anchor: 'intestine',
    tips: [
      { label: 'Iron Studies', video: 'videos/MasterGutZoomerV03.mp4', tabs: pair('iron') },
      { label: 'Electrolytes', video: 'videos/Gut.mp4', tabs: pair('lytes') }
    ]
  },
  {
    name: 'Hormones', icon: 'icon_hormons', model: 'glands', anchor: 'glands',
    tips: [
      { label: 'Thyroid Profile', video: 'videos/Hormones3D.mp4', tabs: pair('thyroid') },
      { label: 'Diabetes Profile', tabs: pair('sugar') },
      { label: 'Reproductive Hormones', video: 'videos/Hormones3D.mp4', tabs: pair('hormones') }
    ]
  },
  {
    name: 'Overview', icon: 'icon_genetics', model: 'dna', anchor: 'dna',
    tips: [
      { label: 'Health Summary', tabs: [res('Health Score', 'score'), res('Needs Attention', 'summary'), res('All Results', 'all'), res('How to Read', 'legend')] },
      { label: 'Inflammation', tabs: pair('inflam') }
    ]
  },
  {
    name: 'Blood Count', icon: 'icon_longevity', model: 'cellNew', anchor: 'cellNew',
    tips: [
      {
        label: 'Complete Blood Count', video: 'videos/OxidativeStressV03.mp4',
        tabs: [res('Red Cells', 'rbc'), res('White Cells', 'wbc'), res('Platelets', 'plt'), res('Test Overview', 'cbc:about')]
      }
    ]
  }
];

/* Systems for the health score grid, each linked to where its panels live. */
const SYSTEMS = [
  { name: 'Blood', panels: ['rbc', 'wbc', 'plt'] },
  { name: 'Heart', panels: ['lipid', 'heart'] },
  { name: 'Liver', panels: ['lft'] },
  { name: 'Kidney', panels: ['kft', 'urine'] },
  { name: 'Thyroid', panels: ['thyroid'] },
  { name: 'Blood Sugar', panels: ['sugar'] },
  { name: 'Vitamins', panels: ['b12', 'vitd'] },
  { name: 'Iron & Salts', panels: ['iron', 'lytes'] },
  { name: 'Inflammation', panels: ['inflam'] },
  { name: 'Hormones', panels: ['hormones'] }
];

/* ---------------- flags and formatting ---------------- */
export const FLAG_LABEL = { normal: 'Normal', borderline: 'Borderline', low: 'Low', high: 'High', critical: 'Critical' };
export const SEVERITY = { normal: 0, borderline: 1, low: 2, high: 2, critical: 3 };
export const worst = states => states.reduce((a, s) => (SEVERITY[s] > SEVERITY[a] ? s : a), 'normal');

export function applies(key, sex) { const s = PARAMS[key].sex; return !s || s === sex; }
// Every test in a panel that applies to this sex, whether or not the package includes it.
export function allKeys(pid, sex) { return PANELS[pid].params.filter(k => applies(k, sex)); }
// Only the tests the patient's package includes: this is what the report shows.
export function panelKeys(pid, sex) { const pkg = packageFor(sex); return allKeys(pid, sex).filter(k => inPackage(pkg, pid, k)); }
function rangeFor(key, sex) { const r = PARAMS[key].range || {}; return r[sex] || r.all || {}; }

export function flag(key, sex, v) {
  const p = PARAMS[key];
  if (p.qual) {
    if (v == null || p.ok.includes(v)) return 'normal';
    return (p.border || []).includes(v) ? 'borderline' : 'high';
  }
  const r = rangeFor(key, sex);
  if (v == null || Number.isNaN(v)) return 'normal';
  if ((r.critLow != null && v < r.critLow) || (r.critHigh != null && v > r.critHigh)) return 'critical';
  if (r.low != null && v < r.low) return r.borderLow != null && v >= r.borderLow ? 'borderline' : 'low';
  if (r.high != null && v > r.high) return r.borderHigh != null && v <= r.borderHigh ? 'borderline' : 'high';
  return 'normal';
}

function dir(key, sex, v) {
  if (PARAMS[key].qual) return 'high';
  const lo = rangeFor(key, sex).low; return lo != null && v < lo ? 'low' : 'high';
}

export function fmt(key, n) {
  if (PARAMS[key].qual) return String(n);
  return Number(n).toFixed(PARAMS[key].dp ?? 1);
}

export function rangeText(key, sex) {
  const p = PARAMS[key];
  if (p.qual) return p.ref;
  const r = rangeFor(key, sex);
  const f = n => Number(n).toFixed(p.dp ?? 1).replace(/\.0+$/, '');
  const u = p.unit ? ' ' + p.unit : '';
  if (r.low != null && r.high != null) return `${f(r.low)} – ${f(r.high)}${u}`;
  if (r.high != null) return `≤ ${f(r.high)}${u}`;
  if (r.low != null) return `≥ ${f(r.low)}${u}`;
  return p.unit;
}

function joinWords(list) {
  if (list.length < 2) return list.join('');
  return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
}

export function patientFor(sex) {
  const p = PATIENTS[sex];
  return { ...p, id: p.id.replace(/^[A-Z]+/, BRAND.idPrefix) };
}

function patientLine(sex) {
  const p = patientFor(sex);
  return `${p.name}, ${p.age}, ${p.sex} · ${packageFor(sex).name} · Report ID ${p.id} · Sample collected ${p.collected} · Referred by ${p.doctor}`;
}

/* Where a value sits on its range bar, as 0..1 positions. */
function barFor(key, sex, v) {
  const p = PARAMS[key];
  if (p.qual || typeof v !== 'number') return null;
  const r = rangeFor(key, sex);
  let lo = r.low, hi = r.high;
  if (lo == null && hi == null) return null;
  if (lo == null) lo = Math.min(0, hi * 0.4);
  if (hi == null) hi = lo * 1.6 || 1;
  const span = (hi - lo) || 1;
  const min = lo - span * 0.6, max = hi + span * 0.6;
  const at = x => Math.min(1, Math.max(0, (x - min) / (max - min)));
  return { lo: r.low == null ? 0 : at(lo), hi: r.high == null ? 1 : at(hi), v: at(v) };
}

export function row(key, sex, extra = {}) {
  const v = PATIENTS[sex].values[key];
  const p = PARAMS[key];
  const f = flag(key, sex, v);
  const hist = historyFor(sex, key);
  let delta = '';
  let trend = '';
  if (hist) {
    const prev = hist[1].value;
    const d = v - prev;
    const dp = p.dp ?? 1;
    const step = Math.pow(10, -dp);
    if (Math.abs(d) < step / 2) { delta = `No change since ${VISITS[1]}`; trend = 'flat'; }
    else { delta = `${d > 0 ? '↑' : '↓'} ${Math.abs(d).toFixed(dp)} since ${VISITS[1]}`; trend = d > 0 ? 'up' : 'down'; }
  }
  const meaning = f === 'normal' ? '' : (p[dir(key, sex, v)] || '');
  return {
    key, name: p.name, range: rangeText(key, sex), unit: p.qual ? '' : p.unit,
    value: fmt(key, v), num: typeof v === 'number' ? v : null, dp: p.dp ?? 1,
    state: f, label: FLAG_LABEL[f], what: p.what, meaning,
    bar: barFor(key, sex, v), hist, delta, trend, ...extra
  };
}
const rows = (keys, sex) => keys.map(k => row(k, sex));

/* ---------------- report builders ---------------- */
function notInPackageReport(panelId, sex) {
  const panel = PANELS[panelId];
  const pkg = packageFor(sex);
  const keys = allKeys(panelId, sex);
  return {
    id: panelId, title: `${panel.name}: Not in Your Package`, tag: panel.test, excluded: true,
    sections: [
      { type: 'text', heading: 'The Brief', paras: [patientLine(sex), `These tests are not part of the ${pkg.name}, so there are no results for them in this report.`, 'If your doctor would like them checked, the lab can add them to your next visit.'] },
      { type: 'list', heading: 'What These Tests Measure', items: keys.map(k => `${PARAMS[k].name}: ${PARAMS[k].what}`) },
      { type: 'note', text: DISCLAIMER }
    ]
  };
}

function resultsReport(panelId, sex) {
  const panel = PANELS[panelId];
  const keys = panelKeys(panelId, sex);
  if (!keys.length) return notInPackageReport(panelId, sex);
  const vals = PATIENTS[sex].values;
  const flagged = keys.filter(k => flag(k, sex, vals[k]) !== 'normal');
  const critical = keys.some(k => flag(k, sex, vals[k]) === 'critical');
  const total = keys.length;

  const single = total === 1 && flagged.length ? { low: 'Below Range', high: 'Above Range', borderline: 'Borderline', critical: 'Critical' }[flag(flagged[0], sex, vals[flagged[0]])] : '';
  const title = single ? `${panel.name}: ${single}` : flagged.length
    ? `${panel.name}: ${flagged.length} ${flagged.length === 1 ? 'Value Needs' : 'Values Need'} Attention`
    : `${panel.name}: ${total === 1 ? 'Within Range' : 'All ' + total + ' Values in Range'}`;

  const lows = flagged.filter(k => dir(k, sex, vals[k]) === 'low').map(k => PARAMS[k].name);
  const highs = flagged.filter(k => dir(k, sex, vals[k]) === 'high').map(k => PARAMS[k].name);
  const parts = [];
  if (lows.length) parts.push(`${joinWords(lows)} ${lows.length > 1 ? 'are' : 'is'} below the reference range`);
  if (highs.length) parts.push(`${joinWords(highs)} ${highs.length > 1 ? 'are' : 'is'} above the reference range`);
  const rest = total - flagged.length;
  const summary = flagged.length
    ? `${parts.join(', and ')}.` + (rest ? ` The other ${rest === 1 ? 'value is' : rest + ' values are'} within range.` : '')
    : (total === 1 ? 'Your value is within the reference range for your age and sex.' : 'Every value in this panel is within the reference range for your age and sex.');

  const meaning = flagged.length
    ? flagged.map(k => PARAMS[k][dir(k, sex, vals[k])]).filter(Boolean)
    : ['Nothing in this panel needs action right now. Keep up your current habits and repeat the test when your doctor suggests.'];

  const tipsDir = highs.length >= lows.length ? 'high' : 'low';
  const tips = flagged.length ? (panel.tips[tipsDir] || []) : [];
  const trending = keys.map(k => row(k, sex)).filter(r => r.hist && r.state !== 'normal');

  const sections = [];
  if (critical) sections.push({ type: 'note', text: CRITICAL_NOTE, tone: 'critical' });
  sections.push({ type: 'text', heading: 'The Brief', paras: [patientLine(sex), summary] });
  sections.push({ type: 'meter', ok: total - flagged.length, total, states: keys.map(k => flag(k, sex, vals[k])) });
  sections.push({ type: 'video' });
  sections.push({ type: 'biomarkers', heading: 'Your Parameters', rows: rows(keys, sex) });
  if (trending.length) sections.push({ type: 'trends', heading: 'How These Have Changed', rows: trending });
  sections.push({ type: 'text', heading: 'What This Means', paras: meaning });
  if (tips.length) sections.push({ type: 'list', heading: 'Suggestions to Discuss With Your Doctor', items: tips });
  sections.push({ type: 'note', text: DISCLAIMER });
  return { id: panelId, title, tag: panel.test, sections };
}

function aboutReport(panelId, sex) {
  const panels = panelId === 'cbc' ? ['rbc', 'wbc', 'plt'] : [panelId];
  const keys = panels.flatMap(p => allKeys(p, sex));
  const head = panelId === 'cbc' ? PANELS.rbc : PANELS[panelId];
  const about = panelId === 'cbc'
    ? ['A Complete Blood Count looks at the three kinds of cells in your blood: red cells that carry oxygen, white cells that fight infection, and platelets that help blood clot.', 'It is one of the most common blood tests, needs no fasting, and is often the first test a doctor orders for tiredness, fever or a routine check-up.']
    : head.about;
  return {
    id: panelId + ':about', title: panelId === 'cbc' ? 'Complete Blood Count' : head.test, tag: 'Test Overview',
    sections: [
      { type: 'text', heading: '', paras: about },
      { type: 'list', heading: 'What Is Measured', items: keys.map(k => `${PARAMS[k].name}: ${PARAMS[k].what}`) },
      { type: 'list', heading: `Reference Ranges (${PATIENTS[sex].sex})`, items: keys.map(k => `${PARAMS[k].name}: ${rangeText(k, sex)}`) },
      { type: 'note', text: RANGE_NOTE }
    ]
  };
}

function allEntries(sex) {
  return Object.keys(PANELS).flatMap(pid => panelKeys(pid, sex).map(k => ({ k, pid })));
}

/* Overall score: each value earns 100 in range, 60 borderline, 25 out of range, 0 critical. */
export function healthScore(sex) {
  const vals = PATIENTS[sex].values;
  const pts = { normal: 100, borderline: 60, low: 25, high: 25, critical: 0 };
  const all = allEntries(sex);
  const sum = all.reduce((a, { k }) => a + pts[flag(k, sex, vals[k])], 0);
  return Math.round(sum / all.length);
}

export function locate(reportId) {
  for (let c = 0; c < CATEGORIES.length; c++) {
    const tips = CATEGORIES[c].tips;
    for (let t = 0; t < tips.length; t++) {
      const i = tips[t].tabs.findIndex(x => x.report === reportId);
      if (i >= 0) return { cat: c, tip: t, tab: i };
    }
  }
  return null;
}

export function systemsFor(sex) {
  const vals = PATIENTS[sex].values;
  return SYSTEMS.map(s => {
    const keys = s.panels.flatMap(p => panelKeys(p, sex));
    const states = keys.map(k => flag(k, sex, vals[k]));
    const flagged = states.filter(x => x !== 'normal').length;
    return { name: s.name, state: worst(states), flagged, total: keys.length, go: locate(s.panels[0]) };
  }).filter(s => s.total);
}

/* Status of one tip (a group of tests on the body): worst flag, count flagged, tests included. */
export function tipCounts(tip, sex) {
  const vals = PATIENTS[sex].values;
  const ids = [...new Set(tip.tabs.map(x => x.report).filter(id => PANELS[id]))];
  if (!ids.length) return { state: 'normal', count: 0, total: -1, included: true };
  const keys = ids.flatMap(id => panelKeys(id, sex));
  const states = keys.map(k => flag(k, sex, vals[k]));
  return { state: worst(states), count: states.filter(x => x !== 'normal').length, total: keys.length, included: keys.length > 0 };
}

/* The landing summary a patient sees first: their package, what is in it, and what needs a look. */
export function packageOverview(sex) {
  const pkg = packageFor(sex);
  const vals = PATIENTS[sex].values;
  const all = allEntries(sex);
  const states = all.map(({ k }) => flag(k, sex, vals[k]));
  const flaggedEntries = all.filter(({ k }) => flag(k, sex, vals[k]) !== 'normal')
    .sort((a, b) => SEVERITY[flag(b.k, sex, vals[b.k])] - SEVERITY[flag(a.k, sex, vals[a.k])]);
  const groups = Object.keys(PANELS).map(pid => {
    const keys = panelKeys(pid, sex);
    if (!keys.length) return null;
    const st = keys.map(k => flag(k, sex, vals[k]));
    return { pid, name: PANELS[pid].name, total: keys.length, flagged: st.filter(x => x !== 'normal').length, state: worst(st), go: locate(pid) };
  }).filter(Boolean);
  const excluded = Object.keys(PANELS).filter(pid => allKeys(pid, sex).length && !panelKeys(pid, sex).length)
    .map(pid => ({ pid, name: PANELS[pid].name, go: locate(pid) }));
  const score = healthScore(sex);
  return {
    pkg, patient: patientFor(sex), visits: VISITS, score,
    word: score >= 90 ? 'Excellent' : score >= 80 ? 'Good' : score >= 65 ? 'Fair' : 'Needs Care',
    total: all.length, ok: states.filter(x => x === 'normal').length, flagged: flaggedEntries.length,
    critical: states.includes('critical'),
    counts: { normal: states.filter(x => x === 'normal').length, borderline: states.filter(x => x === 'borderline').length, out: states.filter(x => x === 'low' || x === 'high').length, critical: states.filter(x => x === 'critical').length },
    attention: flaggedEntries.map(({ k, pid }) => row(k, sex, { panel: PANELS[pid].name, go: locate(pid) })),
    groups, excluded
  };
}

/* Worst result and count of flagged values for each body category. */
export function categoryStatus(sex) {
  const vals = PATIENTS[sex].values;
  return CATEGORIES.map(c => {
    const ids = [...new Set(c.tips.flatMap(t => t.tabs.map(x => x.report)).filter(id => PANELS[id]))];
    const states = ids.flatMap(id => panelKeys(id, sex).map(k => flag(k, sex, vals[k])));
    return { state: worst(states), flagged: states.filter(x => x !== 'normal').length, total: states.length };
  });
}

/* Every parameter, for the search palette. */
export function searchIndex(sex) {
  const vals = PATIENTS[sex].values;
  const panelOrder = Object.keys(PANELS);
  return allEntries(sex).map(({ k, pid }) => {
    const p = PARAMS[k];
    return {
      key: k, name: p.name, panel: PANELS[pid].name, pid, value: fmt(k, vals[k]), unit: p.qual ? '' : p.unit,
      state: flag(k, sex, vals[k]), go: locate(pid), order: panelOrder.indexOf(pid),
      words: (p.name + ' ' + k + ' ' + PANELS[pid].name + ' ' + PANELS[pid].test).toLowerCase()
    };
  });
}

function scoreReport(sex) {
  const vals = PATIENTS[sex].values;
  const all = allEntries(sex);
  const counts = { normal: 0, borderline: 0, out: 0, critical: 0 };
  all.forEach(({ k }) => {
    const f = flag(k, sex, vals[k]);
    if (f === 'normal') counts.normal++; else if (f === 'borderline') counts.borderline++; else if (f === 'critical') counts.critical++; else counts.out++;
  });
  const score = healthScore(sex);
  const word = score >= 90 ? 'Excellent' : score >= 80 ? 'Good' : score >= 65 ? 'Fair' : 'Needs Care';
  const systems = systemsFor(sex);
  const watch = systems.filter(s => s.flagged).map(s => s.name.toLowerCase());
  const sections = [];
  if (counts.critical) sections.push({ type: 'note', text: CRITICAL_NOTE, tone: 'critical' });
  sections.push({ type: 'text', heading: 'The Brief', paras: [patientLine(sex),
    `${counts.normal} of ${all.length} values are within range.` + (watch.length ? ` The areas to look at with your doctor are ${joinWords(watch)}.` : ' Nothing needs attention right now.')] });
  sections.push({ type: 'score', score, word, counts, total: all.length });
  sections.push({ type: 'systems', heading: 'Your Body Systems', items: systems });
  sections.push({ type: 'text', heading: 'About This Score', paras: [
    'The score is a simple guide to how many of your values sit inside their reference ranges. Values just outside a range count partly; values far outside count less.',
    'It is not a diagnosis. Your doctor reads the full pattern together with your symptoms and history.'] });
  sections.push({ type: 'note', text: DISCLAIMER });
  return { id: 'score', title: `Your Health Score: ${word}`, tag: `${BRAND_NAME} · Full Report`, sections };
}

function summaryReport(sex) {
  const vals = PATIENTS[sex].values;
  const all = allEntries(sex);
  const flagged = all.filter(({ k }) => flag(k, sex, vals[k]) !== 'normal')
    .sort((a, b) => SEVERITY[flag(b.k, sex, vals[b.k])] - SEVERITY[flag(a.k, sex, vals[a.k])]);
  const critical = flagged.some(({ k }) => flag(k, sex, vals[k]) === 'critical');
  const flaggedRows = flagged.map(({ k, pid }) => row(k, sex, { panel: PANELS[pid].name, go: locate(pid) }));
  const lc = n => (/^Vitamin/.test(n) ? n : n.toLowerCase());
  const panelsWith = [...new Set(flagged.map(x => lc(PANELS[x.pid].name)))];
  const sections = [];
  if (critical) sections.push({ type: 'note', text: CRITICAL_NOTE, tone: 'critical' });
  sections.push({ type: 'text', heading: 'The Brief', paras: [
    patientLine(sex),
    `${all.length - flagged.length} of ${all.length} values are within the reference range.` + (flagged.length ? ` ${flagged.length} ${flagged.length === 1 ? 'value needs' : 'values need'} attention, in ${joinWords(panelsWith)}.` : ' Nothing needs attention right now.'),
    'Tap any value to open its full panel, or tap a part of the body to explore.'
  ] });
  if (flaggedRows.length) sections.push({ type: 'biomarkers', heading: 'Values That Need Attention', rows: flaggedRows, linked: true });
  sections.push({ type: 'list', heading: 'Suggested Next Steps', items: [
    'Share this report with your doctor, especially the values marked low, high or borderline.',
    'Ask your doctor whether any test should be repeated, and when.',
    'Bring a list of the medicines and supplements you take to your appointment.',
    'Keep this report so the next one can be compared with it.'
  ] });
  sections.push({ type: 'note', text: DISCLAIMER });
  return { id: 'summary', title: flagged.length ? `${flagged.length} Values Need Attention` : 'Everything Is in Range', tag: `${BRAND_NAME} · Full Report`, sections };
}

function allReport(sex) {
  const sections = [{ type: 'text', heading: 'The Brief', paras: [patientLine(sex), `Every parameter in this report, grouped by test. ${allEntries(sex).length} values in all.`] }];
  Object.keys(PANELS).forEach(pid => {
    const keys = panelKeys(pid, sex);
    if (keys.length) sections.push({ type: 'biomarkers', heading: PANELS[pid].name, rows: rows(keys, sex), compact: true, go: locate(pid) });
  });
  sections.push({ type: 'note', text: RANGE_NOTE });
  return { id: 'all', title: 'All Results', tag: `${BRAND_NAME} · Full Report`, sections };
}

function legendReport() {
  return {
    id: 'legend', title: 'How to Read This Report', tag: 'Guide',
    sections: [
      { type: 'text', heading: '', paras: ['Each panel shows your value beside the reference range for your age and sex. The colour of the value tells you at a glance where it sits, and the bar under it shows where it falls against the range.'] },
      { type: 'biomarkers', heading: 'What the Colours Mean', simple: true, rows: [
        { name: 'In range', what: 'Within the reference range.', value: '✓', state: 'normal', label: 'Normal' },
        { name: 'Borderline', what: 'Just outside the range or in a watch zone. Often worth a repeat test.', value: '!', state: 'borderline', label: 'Borderline' },
        { name: 'Low', what: 'Below the reference range.', value: '↓', state: 'low', label: 'Low' },
        { name: 'High', what: 'Above the reference range.', value: '↑', state: 'high', label: 'High' },
        { name: 'Critical', what: 'Far outside the range. Contact your doctor or the lab the same day.', value: '!!', state: 'critical', label: 'Critical' }
      ] },
      { type: 'list', heading: 'Good to Know', items: [
        'The small line beside a value shows your last three reports, so you can see whether it is moving.',
        'A value just outside the range is common and does not always mean something is wrong.',
        'Results are read together. Your doctor looks at the pattern, your symptoms and your history.',
        'Ranges differ slightly between labs, so compare results from the same lab where you can.'
      ] },
      { type: 'note', text: RANGE_NOTE }
    ]
  };
}

const cache = {};
export function getReport(id, sex = 'female') {
  const key = sex + '|' + id;
  if (cache[key]) return cache[key];
  let r;
  if (id === 'summary') r = summaryReport(sex);
  else if (id === 'score') r = scoreReport(sex);
  else if (id === 'all') r = allReport(sex);
  else if (id === 'legend') r = legendReport();
  else if (id.endsWith(':about')) r = aboutReport(id.slice(0, -6), sex);
  else r = resultsReport(id, sex);
  return (cache[key] = r);
}

/* Everything for the printable report. */
export function printData(sex) {
  return {
    brand: BRAND, patient: patientFor(sex), score: healthScore(sex), visits: VISITS, pkg: packageFor(sex),
    panels: Object.keys(PANELS).map(pid => ({ name: PANELS[pid].name, test: PANELS[pid].test, rows: rows(panelKeys(pid, sex), sex) })).filter(p => p.rows.length)
  };
}
