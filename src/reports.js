// Report content for the demo. Categories keep the same names, icons, 3D models,
// hotspots and videos as before; only the lab tests inside them are new.
// Values come from lab-data.js and change with the female / male switch.
import { PARAMS, PANELS, PATIENTS } from './lab-data.js';

export const BRAND_NAME = 'Lumenra Diagnostics';

const DISCLAIMER = 'These results are for information only. Please discuss them with your doctor, who can read them alongside your health history.';
const RANGE_NOTE = 'Reference ranges are typical adult ranges used for this sample. Each lab prints its own ranges, which may differ slightly.';
const CRITICAL_NOTE = 'One or more values are outside the critical limit. Please contact your doctor or the lab today.';

/* ---------------- categories (same 7, same models and videos) ---------------- */
export const CATEGORIES = [
  {
    name: 'Neurology', icon: 'icon_brain', model: 'brain', anchor: 'brain',
    tips: [
      { label: 'Vitamin B12', video: 'videos/NeuralHealthV03.mp4', tabs: [{ label: 'Your Results', report: 'b12' }, { label: 'Test Overview', report: 'b12:about' }] },
      { label: 'Vitamin D', video: 'videos/Neurotransmiters.mp4', tabs: [{ label: 'Your Results', report: 'vitd' }, { label: 'Test Overview', report: 'vitd:about' }] }
    ]
  },
  {
    name: 'Cardiovascular', icon: 'icon_heart', model: 'heart', anchor: 'heart',
    tips: [
      { label: 'Lipid Profile', video: 'videos/CardioZoomerNew.mp4', tabs: [{ label: 'Your Results', report: 'lipid' }, { label: 'Test Overview', report: 'lipid:about' }] }
    ]
  },
  {
    name: 'Liver & Kidney', icon: 'icon_toxins', model: 'liver', anchor: 'liver',
    tips: [
      { label: 'Liver Function', video: 'videos/ToxinsV03.mp4', tabs: [{ label: 'Your Results', report: 'lft' }, { label: 'Test Overview', report: 'lft:about' }] },
      { label: 'Kidney Function', tabs: [{ label: 'Your Results', report: 'kft' }, { label: 'Test Overview', report: 'kft:about' }] }
    ]
  },
  {
    name: 'Gut Health', icon: 'icon_int', model: 'intestine', anchor: 'intestine',
    tips: [
      { label: 'Iron Studies', video: 'videos/MasterGutZoomerV03.mp4', tabs: [{ label: 'Your Results', report: 'iron' }, { label: 'Test Overview', report: 'iron:about' }] },
      { label: 'Electrolytes', video: 'videos/Gut.mp4', tabs: [{ label: 'Your Results', report: 'lytes' }, { label: 'Test Overview', report: 'lytes:about' }] }
    ]
  },
  {
    name: 'Hormones', icon: 'icon_hormons', model: 'glands', anchor: 'glands',
    tips: [
      { label: 'Thyroid Profile', video: 'videos/Hormones3D.mp4', tabs: [{ label: 'Your Results', report: 'thyroid' }, { label: 'Test Overview', report: 'thyroid:about' }] },
      { label: 'Blood Sugar', tabs: [{ label: 'Your Results', report: 'sugar' }, { label: 'Test Overview', report: 'sugar:about' }] }
    ]
  },
  {
    name: 'Overview', icon: 'icon_genetics', model: 'dna', anchor: 'dna',
    tips: [
      { label: 'Health Summary', tabs: [{ label: 'All Results', report: 'summary' }, { label: 'How to Read', report: 'legend' }] },
      { label: 'Inflammation', tabs: [{ label: 'Your Results', report: 'inflam' }, { label: 'Test Overview', report: 'inflam:about' }] }
    ]
  },
  {
    name: 'Blood Count', icon: 'icon_longevity', model: 'cellNew', anchor: 'cellNew',
    tips: [
      {
        label: 'Complete Blood Count', video: 'videos/OxidativeStressV03.mp4',
        tabs: [{ label: 'Red Cells', report: 'rbc' }, { label: 'White Cells', report: 'wbc' }, { label: 'Platelets', report: 'plt' }, { label: 'Test Overview', report: 'cbc:about' }]
      }
    ]
  }
];

/* ---------------- flags and formatting ---------------- */
export const FLAG_LABEL = { normal: 'Normal', borderline: 'Borderline', low: 'Low', high: 'High', critical: 'Critical' };

function rangeFor(key, sex) { const r = PARAMS[key].range; return r[sex] || r.all; }

export function flag(key, sex, v) {
  const r = rangeFor(key, sex);
  if (v == null || Number.isNaN(v)) return 'normal';
  if ((r.critLow != null && v < r.critLow) || (r.critHigh != null && v > r.critHigh)) return 'critical';
  if (r.low != null && v < r.low) return r.borderLow != null && v >= r.borderLow ? 'borderline' : 'low';
  if (r.high != null && v > r.high) return r.borderHigh != null && v <= r.borderHigh ? 'borderline' : 'high';
  return 'normal';
}

function dir(key, sex, v) { const lo = rangeFor(key, sex).low; return lo != null && v < lo ? 'low' : 'high'; }

function num(key, n) { return Number(n).toFixed(PARAMS[key].dp ?? 1); }

function rangeText(key, sex) {
  const r = rangeFor(key, sex);
  const f = n => Number(n).toFixed(PARAMS[key].dp ?? 1).replace(/\.0+$/, '');
  const u = PARAMS[key].unit;
  if (r.low != null && r.high != null) return `${f(r.low)} – ${f(r.high)} ${u}`;
  if (r.high != null) return `≤ ${f(r.high)} ${u}`;
  if (r.low != null) return `≥ ${f(r.low)} ${u}`;
  return u;
}

function joinWords(list) {
  if (list.length < 2) return list.join('');
  return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
}

function patientLine(sex) {
  const p = PATIENTS[sex];
  return `${p.name}, ${p.age}, ${p.sex} · Report ID ${p.id} · Sample collected ${p.collected} · Referred by ${p.doctor}`;
}

function rows(keys, sex) {
  const vals = PATIENTS[sex].values;
  return keys.map(k => {
    const v = vals[k];
    const f = flag(k, sex, v);
    const prefix = f === 'normal' ? 'In range' : FLAG_LABEL[f];
    return { name: `${PARAMS[k].name} (${rangeText(k, sex)})`, desc: `${prefix} · ${PARAMS[k].what}`, value: num(k, v), state: f, label: FLAG_LABEL[f] };
  });
}

/* ---------------- report builders ---------------- */
function resultsReport(panelId, sex) {
  const panel = PANELS[panelId];
  const vals = PATIENTS[sex].values;
  const flagged = panel.params.filter(k => flag(k, sex, vals[k]) !== 'normal');
  const critical = panel.params.some(k => flag(k, sex, vals[k]) === 'critical');
  const total = panel.params.length;

  const single = total === 1 && flagged.length ? { low: 'Below Range', high: 'Above Range', borderline: 'Borderline', critical: 'Critical' }[flag(flagged[0], sex, vals[flagged[0]])] : '';
  const title = single ? `${panel.name}: ${single}` : flagged.length
    ? `${panel.name}: ${flagged.length} of ${total} ${flagged.length === 1 ? 'Value Needs' : 'Values Need'} Attention`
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

  const sections = [];
  if (critical) sections.push({ type: 'note', text: CRITICAL_NOTE, tone: 'critical' });
  sections.push({ type: 'text', heading: 'The Brief', paras: [patientLine(sex), summary] });
  sections.push({ type: 'video' });
  sections.push({ type: 'biomarkers', heading: 'Your Parameters', rows: rows(panel.params, sex) });
  sections.push({ type: 'text', heading: 'What This Means', paras: meaning });
  if (tips.length) sections.push({ type: 'list', heading: 'Suggestions to Discuss With Your Doctor', items: tips });
  sections.push({ type: 'note', text: DISCLAIMER });
  return { id: panelId, title, tag: panel.test, sections };
}

function aboutReport(panelId, sex) {
  const panels = panelId === 'cbc' ? ['rbc', 'wbc', 'plt'] : [panelId];
  const keys = panels.flatMap(p => PANELS[p].params);
  const head = panelId === 'cbc' ? PANELS.rbc : PANELS[panelId];
  const about = panelId === 'cbc'
    ? ['A Complete Blood Count looks at the three kinds of cells in your blood: red cells that carry oxygen, white cells that fight infection, and platelets that help blood clot.', 'It is one of the most common blood tests, needs no fasting, and is often the first test a doctor orders for tiredness, fever or a routine check-up.']
    : head.about;
  return {
    id: panelId + ':about', title: head.test, tag: 'Test Overview',
    sections: [
      { type: 'text', heading: '', paras: about },
      { type: 'list', heading: 'What Is Measured', items: keys.map(k => `${PARAMS[k].name}: ${PARAMS[k].what}`) },
      { type: 'list', heading: `Reference Ranges (${PATIENTS[sex].sex})`, items: keys.map(k => `${PARAMS[k].name}: ${rangeText(k, sex)}`) },
      { type: 'note', text: RANGE_NOTE }
    ]
  };
}

function summaryReport(sex) {
  const vals = PATIENTS[sex].values;
  const all = Object.entries(PANELS).flatMap(([pid, p]) => p.params.map(k => ({ k, pid })));
  const flagged = all.filter(({ k }) => flag(k, sex, vals[k]) !== 'normal');
  const critical = flagged.some(({ k }) => flag(k, sex, vals[k]) === 'critical');
  const flaggedRows = flagged.map(({ k, pid }) => {
    const f = flag(k, sex, vals[k]);
    return { name: `${PARAMS[k].name} (${rangeText(k, sex)})`, desc: `${FLAG_LABEL[f]} · ${PANELS[pid].name}`, value: num(k, vals[k]), state: f, label: FLAG_LABEL[f] };
  });
  const lc = n => (/^Vitamin/.test(n) ? n : n.toLowerCase());
  const panelsWith = [...new Set(flagged.map(x => lc(PANELS[x.pid].name)))];
  const sections = [];
  if (critical) sections.push({ type: 'note', text: CRITICAL_NOTE, tone: 'critical' });
  sections.push({ type: 'text', heading: 'The Brief', paras: [
    patientLine(sex),
    `${all.length - flagged.length} of ${all.length} values are within the reference range.` + (flagged.length ? ` ${flagged.length} ${flagged.length === 1 ? 'value needs' : 'values need'} attention, in ${joinWords(panelsWith)}.` : ' Nothing needs attention right now.'),
    'Tap any part of the body to see the full panel, what each value means and suggestions to discuss with your doctor.'
  ] });
  if (flaggedRows.length) sections.push({ type: 'biomarkers', heading: 'Values That Need Attention', rows: flaggedRows });
  sections.push({ type: 'list', heading: 'Suggested Next Steps', items: [
    'Share this report with your doctor, especially the values marked low, high or borderline.',
    'Ask your doctor whether any test should be repeated, and when.',
    'Bring a list of the medicines and supplements you take to your appointment.',
    'Keep this report so the next one can be compared with it.'
  ] });
  sections.push({ type: 'note', text: DISCLAIMER });
  return { id: 'summary', title: 'Your Health Summary', tag: `${BRAND_NAME} · Full Report`, sections };
}

function legendReport() {
  return {
    id: 'legend', title: 'How to Read This Report', tag: 'Guide',
    sections: [
      { type: 'text', heading: '', paras: ['Each panel shows your value beside the reference range for your age and sex. The colour of the value tells you at a glance where it sits.'] },
      { type: 'biomarkers', heading: 'What the Colours Mean', rows: [
        { name: 'In range', desc: 'Within the reference range.', value: '✓', state: 'normal', label: 'Normal' },
        { name: 'Borderline', desc: 'Just outside the range or in a watch zone. Often worth a repeat test.', value: '!', state: 'borderline', label: 'Borderline' },
        { name: 'Low', desc: 'Below the reference range.', value: '↓', state: 'low', label: 'Low' },
        { name: 'High', desc: 'Above the reference range.', value: '↑', state: 'high', label: 'High' },
        { name: 'Critical', desc: 'Far outside the range. Contact your doctor or the lab the same day.', value: '!!', state: 'critical', label: 'Critical' }
      ] },
      { type: 'list', heading: 'Good to Know', items: [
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
  else if (id === 'legend') r = legendReport();
  else if (id.endsWith(':about')) r = aboutReport(id.slice(0, -6), sex);
  else r = resultsReport(id, sex);
  return (cache[key] = r);
}
