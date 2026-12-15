// Turns lab values into flags and report HTML.
import { PARAMS, PANELS, CATEGORIES, PATIENTS } from './lab-data.js';
import { BRAND } from './brand.js';

export const DISCLAIMER = 'These results are for information. Please discuss them with your doctor, who can read them alongside your health history.';
export const RANGE_NOTE = 'Reference ranges shown are typical adult ranges used for this sample. Each lab prints its own ranges, which may differ slightly.';

const SEVERITY = { normal: 0, borderline: 1, low: 2, high: 2, critical: 3 };
const LABEL = { normal: 'Normal', borderline: 'Borderline', low: 'Low', high: 'High', critical: 'Critical' };

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function rangeFor(key, sex) {
  const r = PARAMS[key].range;
  return r[sex] || r.all;
}

export function flag(key, sex, v) {
  const r = rangeFor(key, sex);
  if (v == null || Number.isNaN(v)) return 'normal';
  if ((r.critLow != null && v < r.critLow) || (r.critHigh != null && v > r.critHigh)) return 'critical';
  if (r.low != null && v < r.low) return 'low';
  if (r.high != null && v > r.high) return r.borderHigh != null && v <= r.borderHigh ? 'borderline' : 'high';
  return 'normal';
}

function fmt(key, v) {
  const dp = PARAMS[key].dp ?? 1;
  return Number(v).toFixed(dp);
}

export function rangeText(key, sex) {
  const r = rangeFor(key, sex);
  const p = PARAMS[key];
  const f = n => Number(n).toFixed(p.dp ?? 1).replace(/\.0+$/, '');
  if (r.low != null && r.high != null) return `${f(r.low)} – ${f(r.high)}`;
  if (r.high != null) return `Up to ${f(r.high)}`;
  if (r.low != null) return `Above ${f(r.low)}`;
  return '';
}

export function worst(flags) {
  return flags.reduce((w, f) => (SEVERITY[f] > SEVERITY[w] ? f : w), 'normal');
}

export function panelStatus(panelId, sex) {
  const pt = PATIENTS[sex];
  const flags = PANELS[panelId].params.map(k => flag(k, sex, pt.values[k]));
  return { worst: worst(flags), out: flags.filter(f => f !== 'normal').length, total: flags.length };
}

export function categoryStatus(cat, sex) {
  const s = cat.tips.map(t => panelStatus(t.panel, sex));
  return { worst: worst(s.map(x => x.worst)), out: s.reduce((a, x) => a + x.out, 0), total: s.reduce((a, x) => a + x.total, 0) };
}

export function overall(sex) {
  const all = Object.keys(PANELS).map(p => panelStatus(p, sex));
  const total = all.reduce((a, x) => a + x.total, 0);
  const out = all.reduce((a, x) => a + x.out, 0);
  return { total, out, inRange: total - out };
}

export function statusLabel(f) { return LABEL[f] || 'Normal'; }

// Position of a value on a small range bar, 0..1, with the normal band.
function bar(key, sex, v, f) {
  const r = rangeFor(key, sex);
  let dMin, dMax, nMin, nMax, bMax = null;
  if (r.low != null && r.high != null) {
    const span = r.high - r.low;
    dMin = Math.max(0, r.low - span * 0.7); dMax = r.high + span * 0.7; nMin = r.low; nMax = r.high;
  } else if (r.high != null) {
    dMin = 0; nMin = 0; nMax = r.high;
    bMax = r.borderHigh ?? null;
    dMax = Math.max((bMax ?? r.high) * 1.25, r.high * 1.4);
  } else {
    dMin = 0; nMin = r.low; dMax = r.low * 2; nMax = dMax;
  }
  dMin = Math.min(dMin, v * 0.92); dMax = Math.max(dMax, v * 1.08);
  const pos = x => Math.min(1, Math.max(0, (x - dMin) / (dMax - dMin)));
  const pct = x => (pos(x) * 100).toFixed(2) + '%';
  const band = `<span class="rb-norm" style="left:${pct(nMin)};width:calc(${pct(nMax)} - ${pct(nMin)})"></span>`;
  const border = bMax != null ? `<span class="rb-border" style="left:${pct(nMax)};width:calc(${pct(bMax)} - ${pct(nMax)})"></span>` : '';
  return `<span class="rbar" aria-hidden="true">${band}${border}<span class="rb-dot ${f}" style="left:${pct(v)}"></span></span>`;
}

function rowHTML(key, sex, v) {
  const p = PARAMS[key];
  const f = flag(key, sex, v);
  return `<div class="bio-row lab ${f}">
    <div class="bio-main">
      <div class="bio-name">${esc(p.name)}</div>
      <div class="bio-desc">Range ${esc(rangeText(key, sex))} ${esc(p.unit)}</div>
      ${bar(key, sex, v, f)}
    </div>
    <div class="bio-val">
      <div class="bio-tag ${f}"><span class="v">${esc(fmt(key, v))}</span></div>
      <div class="bio-unit">${esc(p.unit)} · <b class="st ${f}">${statusLabel(f)}</b></div>
    </div>
  </div>`;
}

function head(title, sub) {
  return `<h1>${esc(title)}</h1><p class="r-sub">${esc(sub)}</p><hr>`;
}

export function resultsHTML(panelId, sex) {
  const pn = PANELS[panelId];
  const pt = PATIENTS[sex];
  const st = panelStatus(panelId, sex);
  const flags = pn.params.map(k => flag(k, sex, pt.values[k]));
  const crit = flags.includes('critical');
  const summary = st.out === 0
    ? `All ${st.total} results in this panel are within the reference range.`
    : `${st.total - st.out} of ${st.total} results are within the reference range. ${st.out} ${st.out === 1 ? 'is' : 'are'} outside it and explained in Summary & suggestions.`;
  return head(pn.name, `${pn.test} · ${pt.name}`) +
    (crit ? `<div class="r-alert" role="note">One or more values are well outside the usual range. Please contact your doctor or the lab.</div>` : '') +
    `<section class="r-sec"><h2>Your results</h2><p>${esc(summary)}</p><div class="bio-card">${pn.params.map(k => rowHTML(k, sex, pt.values[k])).join('')}</div></section>` +
    `<div class="r-note">${esc(RANGE_NOTE)}</div>`;
}

export function summaryHTML(panelId, sex) {
  const pn = PANELS[panelId];
  const pt = PATIENTS[sex];
  const out = pn.params.map(k => ({ k, f: flag(k, sex, pt.values[k]) })).filter(x => x.f !== 'normal');
  let html = head('Summary & suggestions', `${pn.name} · ${pt.name}`);
  if (!out.length) {
    html += `<section class="r-sec"><h2>Summary</h2><p>All results in this panel are within the reference range. Keep up your usual routine and repeat the test when your doctor suggests.</p></section>`;
  } else {
    html += `<section class="r-sec"><h2>What stands out</h2>${out.map(({ k, f }) => {
      const p = PARAMS[k];
      const dir = f === 'low' ? 'low' : 'high';
      const means = (f === 'low' ? p.low : p.high) || '';
      return `<article class="find-card ${f}"><div class="find-head"><b>${esc(p.name)}</b><span class="bio-tag ${f}">${esc(fmt(k, pt.values[k]))} ${esc(p.unit)}</span></div>
        <p><span class="lbl">Measures</span>${esc(p.what)}</p>${means ? `<p><span class="lbl">When ${dir}</span>${esc(means)}</p>` : ''}</article>`;
    }).join('')}</section>`;
    const dirs = new Set(out.map(x => (x.f === 'low' ? 'low' : 'high')));
    const tips = [];
    dirs.forEach(d => (pn.tips[d] || []).forEach(t => { if (!tips.includes(t)) tips.push(t); }));
    if (out.some(x => x.f === 'critical')) tips.unshift('Please contact your doctor or the lab about these results soon.');
    if (tips.length) html += `<section class="r-sec"><h2>Suggestions to discuss with your doctor</h2><ul class="r-list">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>`;
  }
  return html + `<div class="r-note">${esc(DISCLAIMER)}</div>`;
}

export function aboutHTML(panelId, sex) {
  const pn = PANELS[panelId];
  return head('About this test', pn.test) +
    `<section class="r-sec">${pn.about.map(p => `<p>${esc(p)}</p>`).join('')}</section>` +
    `<section class="r-sec"><h2>What each value measures</h2><ul class="r-list defs">${pn.params.map(k => `<li><b>${esc(PARAMS[k].name)}</b> ${esc(PARAMS[k].what)}</li>`).join('')}</ul></section>` +
    `<div class="r-note">${esc(RANGE_NOTE)}</div>`;
}

export const TABS = [
  { label: 'Results', html: resultsHTML },
  { label: 'Summary & suggestions', html: summaryHTML },
  { label: 'About this test', html: aboutHTML }
];

// Overview of every panel for the patient.
export function overviewHTML(sex) {
  const pt = PATIENTS[sex];
  const o = overall(sex);
  let html = head('Report overview', `${BRAND.fullName} · Sample report`);
  html += `<section class="r-sec"><div class="pt-grid">
    <div><span>Patient</span><b>${esc(pt.name)}</b></div><div><span>Age / Sex</span><b>${pt.age} / ${esc(pt.sex)}</b></div>
    <div><span>Report ID</span><b>${esc(pt.id)}</b></div><div><span>Referred by</span><b>${esc(pt.doctor)}</b></div>
    <div><span>Collected</span><b>${esc(pt.collected)}</b></div><div><span>Reported</span><b>${esc(pt.reported)}</b></div>
  </div><p class="ov-count"><b>${o.inRange}</b> of ${o.total} results are within the reference range.</p></section>`;
  html += `<section class="r-sec"><h2>By body system</h2><div class="ov-list">`;
  CATEGORIES.forEach((c, ci) => c.tips.forEach((t, ti) => {
    const s = panelStatus(t.panel, sex);
    const flagged = PANELS[t.panel].params.filter(k => flag(k, sex, pt.values[k]) !== 'normal')
      .map(k => `${PARAMS[k].name} ${statusLabel(flag(k, sex, pt.values[k])).toLowerCase()}`);
    html += `<button class="ov-item ${s.worst}" data-cat="${ci}" data-tip="${ti}">
      <span class="ov-dot ${s.worst}" aria-hidden="true"></span>
      <span class="ov-txt"><b>${esc(PANELS[t.panel].name)}</b><i>${flagged.length ? esc(flagged.join(', ')) : 'All within range'}</i></span>
      <span class="ov-n">${s.total - s.out}/${s.total}</span></button>`;
  }));
  html += `</div></section><div class="r-note">${esc(DISCLAIMER)} ${esc(RANGE_NOTE)}</div>`;
  return html;
}
