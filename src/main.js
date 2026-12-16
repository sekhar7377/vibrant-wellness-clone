import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import gsap from 'gsap';
import { CATEGORIES, getReport, BRAND_NAME, FLAG_LABEL, categoryStatus, searchIndex, printData, packageOverview, tipCounts, locate, patientList, patientKey, bodyOf } from './reports.js';
import { AUTH_READY, validMobile } from './patient-source.js';
import { BRAND } from './brand.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isMobile = () => innerWidth < 768;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Performance tier: phones, tablets and low-memory laptops get a lighter render path.
const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
let LITE = isMobile() || coarse || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
document.documentElement.classList.toggle('perf-lite', LITE);

const HOTSPOT = [
  { x: 0, y: 4.36, z: 0.12 },
  { x: 0.02, y: 3.55, z: 0.14 },
  { x: -0.03, y: 3.3, z: 0.14 },
  { x: 0, y: 2.95, z: 0.14 },
  { x: 0, y: 3.85, z: 0.1 },
  { x: -0.72, y: 3.05, z: 0.06 },
  { x: 0.72, y: 2.95, z: 0.06 }
];
const ANCHOR = {
  brain: { x: 0, y: 4.3, z: 0.06 },
  heart: { x: 0.03, y: 3.55, z: 0.1 },
  liver: { x: -0.05, y: 3.29, z: 0.12 },
  intestine: { x: -0.01, y: 2.74, z: 0.12 },
  glands: { x: -0.02, y: 3.24, z: 0.02 },
  dna: { x: -0.63, y: 3.1, z: 0.02 },
  cellNew: { x: 0.7, y: 2.9, z: 0.02 }
};

/* ---------------- UI build ---------------- */
(function buildUI() {
  $$('.hero-title .word').forEach((w, wi) => {
    const chars = w.dataset.word.split('');
    w.innerHTML = '';
    chars.forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'char';
      s.textContent = c;
      s.style.transitionDelay = (140 + wi * 320 + i * 38) + 'ms';
      w.appendChild(s);
    });
    w.setAttribute('aria-label', w.dataset.word);
  });
  const label = $('.start .label');
  const txt = label.dataset.text;
  label.innerHTML = '';
  [...txt].forEach((c, i) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.style.transitionDelay = (i * 9) + 'ms';
    s.innerHTML = `<span>${c === ' ' ? '&nbsp;' : c}</span><span class="sub">${c === ' ' ? '&nbsp;' : c}</span>`;
    label.appendChild(s);
  });
  const sw = $('#soundWave');
  if (sw) {
    for (let i = 0; i < 13; i++) {
      const s = document.createElement('i');
      if (i < 6) {
        s.className = 'l';
        s.style.setProperty('--x', (-4 * (6 - i)) + 'px');
        s.style.setProperty('--d', (i * 0.5).toFixed(1));
      } else if (i === 6) {
        s.className = 'c';
      } else {
        s.className = 'r';
        s.style.setProperty('--x', (4 * (i - 6)) + 'px');
        s.style.setProperty('--d', ((i - 7) * 0.5).toFixed(1));
      }
      if (Math.abs(i - 6) > 4) s.style.display = 'none';
      sw.appendChild(s);
    }
  }
  const bk = $('#bokeh');
  for (let i = 0; i < 15; i++) {
    const b = document.createElement('i');
    const s = 5 + Math.random() * 22;
    b.style.width = b.style.height = s + 'px';
    b.style.left = (Math.random() * 100) + '%';
    b.style.top = (Math.random() * 100) + '%';
    b.style.animationDuration = (7 + Math.random() * 9) + 's';
    b.style.animationDelay = (-Math.random() * 8) + 's';
    b.style.opacity = (0.12 + Math.random() * 0.3).toFixed(2);
    bk.appendChild(b);
  }
  const list = $('#catsList');
  CATEGORIES.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'cat';
    b.dataset.index = i;
    b.innerHTML = `<img src="assets/${c.icon}.svg" alt=""><span>${c.name}</span><em class="cat-chip" aria-hidden="true"><i></i><b></b></em>
      <svg class="chev" viewBox="0 0 8 12" fill="none" aria-hidden="true"><path d="M1 1l5 5-5 5" stroke="#282f3c" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    b.addEventListener('click', () => { closeSheet(); openCategory(i); });
    b.addEventListener('mouseenter', () => { hoverCat = i; ensureOrgan(CATEGORIES[i].model); });
    b.addEventListener('mouseleave', () => { if (hoverCat === i) hoverCat = -1; });
    b.addEventListener('focus', () => { hoverCat = i; ensureOrgan(CATEGORIES[i].model); });
    b.addEventListener('blur', () => { if (hoverCat === i) hoverCat = -1; });
    list.appendChild(b);
  });
  const hs = $('#hotspots');
  CATEGORIES.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'hotspot';
    b.dataset.index = i;
    b.setAttribute('aria-label', 'Explore ' + c.name);
    b.innerHTML = '<span class="dot"></span><span class="hs-count" aria-hidden="true"></span>';
    b.addEventListener('click', () => openCategory(i));
    b.addEventListener('mouseenter', () => showHsLabel(i));
    b.addEventListener('mouseleave', hideHsLabel);
    b.addEventListener('focus', () => showHsLabel(i));
    b.addEventListener('blur', hideHsLabel);
    hs.appendChild(b);
  });
})();

/* ---------------- element refs + state ---------------- */
const el = {
  hero: $('#hero'), topbar: $('#topbar'), back: $('#backBtn'), switcher: $('#switcher'), topLogo: $('#topLogo'),
  cats: $('#cats'), bottombar: $('#bottombar'), story: $('#story'), reportScroll: $('#reportScroll'),
  storyTabs: $('#storyTabs'), storyLabel: $('#storyLabel'), pre: $('#preloader'), sound: $('#sound'),
  tips: $('#tips'), lens: $('#storyLens'), lensVideo: $('#lensVideo'),
  barName: $('#barName'), barIcon: $('#barIcon'), prevName: $('#prevName'), nextName: $('#nextName'),
  reportPanel: $('.report-panel'), progress: $('#reportProgress'), music: $('#music'), hsLabel: $('#hsLabel')
};
let state = 'hero';
let activeCat = 0;
let activeTip = 0;
let activeTab = 0;
let hoverCat = -1;
let hsIndex = -1;
const gridLines = $('.grid-lines');
const hotspotEls = $$('.hotspot');
const _proj = new THREE.Vector3();
let organEntries = [];
// Laptops with sharp screens were drawing up to 2.25x the pixels; the figure looks the same at these caps.
const MAX_DPR = LITE ? 1 : 1.25;
const START_DPR = 1;
let curDPR = START_DPR;
let qAcc = 0, qFrames = 0, qCool = 0, qLow = 0;
function setDPR(v) { curDPR = v; renderer.setPixelRatio(v); renderer.setSize(innerWidth, innerHeight, false); }
function adaptQuality(dt) {
  if (document.hidden) { qAcc = 0; qFrames = 0; return; }
  qAcc += dt; qFrames++;
  if (qAcc < 1.2) return;
  const fps = qFrames / qAcc; qAcc = 0; qFrames = 0;
  if (qCool > 0) { qCool--; return; }
  const dpr = renderer.getPixelRatio();
  if (fps < 42 && dpr > 0.76) { setDPR(Math.max(0.75, dpr - 0.25)); qCool = 1; qLow = 0; }
  else if (fps < 48 && !LITE && ++qLow >= 2) goLite();
  else if (fps > 57 && dpr < MAX_DPR) { setDPR(Math.min(MAX_DPR, dpr + 0.15)); qCool = 2; qLow = 0; }
}

function setState(s) {
  state = s;
  document.body.dataset.state = s;
  document.body.classList.toggle('ov-on', s === 'body');
  if (s !== 'body') { document.body.classList.remove('ov-open'); syncPill(); }
}
function reportAt(tip, i) { return getReport(tip.tabs[i].report, currentPatient); }

function showHsLabel(i) {
  hsIndex = i;
  const st = catStatus[i];
  el.hsLabel.innerHTML = `<span>${esc(CATEGORIES[i].name)}</span>` + (st ? `<small class="st-${st.state}"><i></i>${st.flagged ? st.flagged + ' to review' : 'All clear'}</small>` : '');
  el.hsLabel.classList.add('on');
}

/* ---------------- result status on the body, list and tips ---------------- */
let catStatus = [];
function statusText(st) { return st.flagged ? `${st.flagged} of ${st.total} to review` : `All ${st.total} in range`; }
function applyStatus() {
  catStatus = categoryStatus(currentPatient);
  $$('.cat').forEach((b, i) => {
    const st = catStatus[i];
    const chip = b.querySelector('.cat-chip');
    chip.className = 'cat-chip st-' + st.state;
    chip.querySelector('b').textContent = st.flagged ? st.flagged : '✓';
    b.setAttribute('aria-label', `${CATEGORIES[i].name}, ${statusText(st)}`);
  });
  hotspotEls.forEach((h, i) => {
    const st = catStatus[i];
    STATES.forEach(x => h.classList.remove('st-' + x));
    h.classList.add('st-' + st.state);
    h.querySelector('.hs-count').textContent = st.flagged || '';
    h.setAttribute('aria-label', `Explore ${CATEGORIES[i].name}, ${statusText(st)}`);
  });
  if (hsIndex >= 0) showHsLabel(hsIndex);
  if (state === 'category') renderTips(activeCat);
}
const STATES = ['normal', 'borderline', 'low', 'high', 'critical'];
const SEV = { normal: 0, borderline: 1, low: 2, high: 2, critical: 3 };
function tipStatus(tip) {
  const c = tipCounts(tip, currentPatient);
  if (c.total >= 0) return { state: c.state, count: c.count, included: c.included };
  let w = 'normal', n = 0;
  tip.tabs.forEach(t => {
    if (/:about$|^legend$|^all$/.test(t.report)) return;
    getReport(t.report, currentPatient).sections.forEach(s => {
      if (s.type !== 'biomarkers') return;
      s.rows.forEach(r => { if (r.state !== 'normal') n++; if (SEV[r.state] > SEV[w]) w = r.state; });
    });
  });
  return { state: w, count: n, included: true };
}
function hideHsLabel() {
  hsIndex = -1;
  el.hsLabel.classList.remove('on');
}

/* ---------------- navigation ---------------- */
function showBody() {
  setState('body');
  el.hero.style.opacity = '0';
  el.hero.style.pointerEvents = 'none';
  el.hero.inert = true;
  el.tips.classList.remove('on');
  el.topbar.classList.add('on');
  el.topLogo.classList.add('on');
  $('#topMark').classList.add('on');
  el.switcher.classList.add('on');
  el.back.hidden = true;
  el.cats.classList.add('on');
  el.bottombar.classList.remove('on');
  hideStory();
  document.body.classList.add('body-state');
  document.body.classList.add('tools-on');
  hotOn(true);
  setOrgan(-1);
  applyView();
  syncPill();
  // Phones: open the summary sheet the first time, so the patient lands on their overview.
  if (isMobile() && !showBody.seen) setTimeout(openOv, reduceMotion ? 0 : 700);
  showBody.seen = true;
}

function hotOn(v) { $$('.hotspot').forEach(h => h.classList.toggle('on', !!v)); }
function closeSheet() { el.cats.classList.remove('open'); $('#sheetToggle').setAttribute('aria-expanded', 'false'); }

function updateBar(i) {
  const c = CATEGORIES[i];
  el.barName.textContent = c.name;
  el.barIcon.src = `assets/${c.icon}.svg`;
  el.prevName.textContent = CATEGORIES[(i + CATEGORIES.length - 1) % CATEGORIES.length].name;
  el.nextName.textContent = CATEGORIES[(i + 1) % CATEGORIES.length].name;
}

function openCategory(i, tipIndex = 0) {
  activeCat = i;
  activeTip = Math.min(tipIndex, CATEGORIES[i].tips.length - 1);
  setState('category');
  document.body.classList.add('tools-on');
  el.hero.style.opacity = '0';
  el.hero.style.pointerEvents = 'none';
  el.hero.inert = true;
  el.topbar.classList.add('on');
  el.topLogo.classList.add('on');
  $('#topMark').classList.add('on');
  el.switcher.classList.add('on');
  el.back.hidden = false;
  el.cats.classList.remove('on');
  el.bottombar.classList.add('on');
  hideStory();
  hotOn(false);
  hideHsLabel();
  updateBar(i);
  el.tips.classList.add('on');
  renderTips(i);
  if (!reduceMotion) gsap.fromTo($$('.cat'), { autoAlpha: 0, x: 16 }, { autoAlpha: 1, x: 0, duration: 0.5, stagger: 0.04, ease: 'power2.out', delay: 0.1 });
  setOrgan(i);
  applyView();
}

function renderTips(i) {
  el.tips.innerHTML = '';
  CATEGORIES[i].tips.forEach((t, k) => {
    const b = document.createElement('button');
    b.className = 'tip';
    b.dataset.tip = k;
    const st = tipStatus(t);
    const n = st.count;
    b.classList.add('st-' + st.state);
    if (!st.included) b.classList.add('excluded');
    const chip = !st.included ? 'Not in package' : n ? n + ' to review' : 'All clear';
    b.setAttribute('aria-label', `Open ${t.label}, ${!st.included ? 'not in your package' : n ? n + ' to review' : 'all in range'}`);
    b.innerHTML = `<span class="ring"></span><span class="txt">${t.label}<em class="tip-chip">${chip}</em></span>`;
    b.addEventListener('click', () => openStory(i, k));
    el.tips.appendChild(b);
  });
  measureTips();
}

function measureTips() {
  [...el.tips.children].forEach(t => { t._w = t.offsetWidth || 220; });
}

/* ---------------- report rendering ---------------- */
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function fmtNum(v, dp) { return typeof v === 'number' ? v.toFixed(dp) : String(v); }

function sparkSVG(r, size = '') {
  if (!r.hist) return '';
  const W = size ? 220 : 56, H = size ? 54 : 22, pad = size ? 7 : 3;
  const vs = r.hist.map(h => h.value);
  const lo = Math.min(...vs), hi = Math.max(...vs), span = (hi - lo) || 1;
  const pts = vs.map((v, i) => [pad + i * (W - 2 * pad) / (vs.length - 1), H - pad - (v - lo) / span * (H - 2 * pad)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const last = pts[pts.length - 1];
  return `<svg class="spark ${size}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}" pathLength="1"/>${pts.slice(0, -1).map(p => `<circle class="o" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${size ? 3 : 1.6}"/>`).join('')}<circle class="now st-${r.state}" cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="${size ? 4.5 : 2.6}"/></svg>`;
}

/* Guideline categories beside the reference range: a labelled bar, or targets by risk group. */
function guideHTML(g, r) {
  if (!g) return '';
  const head = (t) => `<div class="g-head"><b>${esc(t)}</b><span title="${esc(g.srcName)}">${esc(g.src)}</span></div>`;
  if (g.kind === 'targets') {
    return `<div class="g-wrap">${head('Targets by heart risk group')}<ul class="g-targets">${g.targets.map(t => `<li class="${t.met ? 'met' : 'not'}"><span>${esc(t.group)}</span><b>below ${t.below}</b><em>${t.met ? 'Within' : 'Above'}</em></li>`).join('')}</ul><p class="g-note">${esc(g.note)}</p></div>`;
  }
  const n = g.bands.length;
  const short = l => l.split(' · ')[0].replace(/ range$/, '');
  const ticks = g.bands.slice(0, -1).map((b, i) => `<span style="left:${((i + 1) / n * 100).toFixed(2)}%">${esc(fmtNum(b.to, String(b.to).includes('.') ? 1 : 0))}</span>`).join('');
  return `<div class="g-wrap">${head(g.label)}
    <div class="g-bar" role="img" aria-label="${esc(g.src)} category: ${esc(g.label)}">${g.bands.map((b, i) => `<i class="st-${b.st}${i === g.at ? ' on' : ''}"><span>${esc(short(b.label))}</span></i>`).join('')}<em class="st-${r.state}" style="left:${(g.pos * 100).toFixed(1)}%"></em></div>
    <div class="g-ticks" aria-hidden="true">${ticks}</div><p class="g-note">${esc(g.note)}</p></div>`;
}

function bioRow(r, s) {
  if (s.simple || !r.key) {
    return `<div class="bio-row"><div><div class="bio-name">${esc(r.name)}</div><div class="bio-desc">${esc(r.what || r.desc || '')}</div></div><div class="bio-tag ${r.state}" title="${esc(r.label || '')}"><span>${esc(r.value)}</span><span class="sr-only"> (${esc(r.label || '')})</span></div></div>`;
  }
  const prefix = r.state === 'normal' ? 'In range' : r.label;
  const sub = s.linked && r.panel ? r.panel : `Range ${r.range}`;
  const bar = r.bar ? `<div class="bio-bar" aria-hidden="true"><i class="band" style="left:${(r.bar.lo * 100).toFixed(1)}%;width:${((r.bar.hi - r.bar.lo) * 100).toFixed(1)}%"></i><i class="mark st-${r.state}" style="--v:${(r.bar.v * 100).toFixed(1)}%"></i></div>` : '';
  const isNum = r.num != null;
  const more = [r.what, r.meaning].filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('') +
    guideHTML(r.guide, r) +
    (r.printed ? `<div class="bio-printed"><small>Reference as printed on the report</small>${r.printed.map(l => `<span>${esc(l)}</span>`).join('')}</div>` : '') +
    (r.method ? `<p class="bio-meta">${esc(r.method)} · ${esc(r.sample)}</p>` : '') +
    (r.hist ? `<p class="bio-hist">${r.hist.map(h => `<span><i>${esc(h.date)}</i> ${esc(fmtNum(h.value, r.dp))}</span>`).join('')}</p>` : '') +
    (s.linked && r.go ? `<button class="r-link" data-go="${r.go.cat},${r.go.tip},${r.go.tab}" data-key="${r.key}">Open ${esc(r.panel)}</button>` : '');
  return `<div class="bio-row rich st-${r.state}" data-key="${r.key}">
    <button class="bio-main" aria-expanded="false">
      <span class="sr-only">${esc(r.sr || '')}</span>
      <span class="bio-l" aria-hidden="true"><span class="bio-name">${esc(r.name)}</span><span class="bio-desc">${esc(prefix)} · ${esc(sub)}${r.unit && isNum ? '' : ''}</span>${bar}</span>
      <span class="bio-r" aria-hidden="true">${r.hist ? `<span class="bio-trend t-${r.trend}">${sparkSVG(r)}<small>${esc(r.delta)}</small></span>` : ''}<span class="bio-tag ${r.state}" title="${esc(r.label)}"><span class="num"${isNum ? ` data-to="${r.num}" data-dp="${r.dp}"` : ''}>${esc(r.value)}</span>${r.unit ? `<small>${esc(r.unit)}</small>` : ''}<span class="sr-only"> (${esc(r.label)})</span></span></span>
    </button>
    <div class="bio-more"><div>${more}</div></div>
  </div>`;
}

function sectionHTML(s) {
  if (s.type === 'text') {
    return `<section class="r-sec">${s.heading ? `<h2>${esc(s.heading)}</h2>` : ''}${s.paras.map(p => `<p>${esc(p)}</p>`).join('')}</section>`;
  }
  if (s.type === 'video') {
    const src = s.src || (CATEGORIES[activeCat].tips[activeTip] || {}).video;
    if (!src) return '';
    return `<section class="r-sec r-video-wrap"><div class="r-video"><video src="${src}" muted loop playsinline preload="none" aria-hidden="true"></video></div></section>`;
  }
  if (s.type === 'patient') {
    const p = s.p;
    const cell = (k, v) => v ? `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>` : '';
    return `<section class="r-sec r-patient"><div class="pt-card">
      <div class="pt-top"><span class="pt-av" aria-hidden="true">${esc(initials(p.name))}</span><div><b>${esc(p.name)}</b><small>${esc(p.age)} yrs · ${esc(p.sex)} · ${esc(p.id)}</small></div><span class="pt-pkg">${esc(s.pkg)}</span></div>
      <dl class="pt-grid">${cell('Referred by', p.doctor)}${cell('Collected', p.collected)}${cell('Received', p.received)}${cell('Reported', p.reported)}${cell('Collection centre', p.centre)}${cell('Processed at', p.lab)}</dl>
    </div></section>`;
  }
  if (s.type === 'biomarkers') {
    const go = s.go ? ` <button class="r-link" data-go="${s.go.cat},${s.go.tip},${s.go.tab}">Open panel</button>` : '';
    return `${s.dept ? `<h3 class="r-dept">${esc(s.dept)}</h3>` : ''}<section class="r-sec"><h2>${esc(s.heading)}${go}</h2><div class="bio-card${s.compact ? ' compact' : ''}">${s.rows.map(r => bioRow(r, s)).join('')}</div></section>`;
  }
  if (s.type === 'meter') {
    const seg = s.states.map(x => `<i class="st-${x}"></i>`).join('');
    return `<section class="r-sec r-meter"><div class="meter-bar">${seg}</div><p class="meter-cap"><b class="num" data-to="${s.ok}" data-dp="0">${s.ok}</b> of ${s.total} values in range</p></section>`;
  }
  if (s.type === 'trends') {
    const cards = s.rows.map(r => `<div class="trend-card st-${r.state}"><div class="trend-head"><b>${esc(r.name)}</b><span>${esc(r.delta)}</span></div>${sparkSVG(r, 'big')}<div class="trend-dates">${r.hist.map(h => `<span><i>${esc(h.date)}</i>${esc(fmtNum(h.value, r.dp))}</span>`).join('')}</div></div>`).join('');
    return `<section class="r-sec"><h2>${esc(s.heading)}</h2><div class="trend-grid">${cards}</div></section>`;
  }
  if (s.type === 'score') {
    const C = 2 * Math.PI * 70;
    const tone = s.score >= 90 ? 'normal' : s.score >= 80 ? 'borderline' : 'high';
    return `<section class="r-sec r-score"><div class="score-ring st-${tone}"><svg viewBox="0 0 160 160" aria-hidden="true"><circle class="trk" cx="80" cy="80" r="70"/><circle class="arc" cx="80" cy="80" r="70" style="stroke-dasharray:${C.toFixed(1)};--off:${(C * (1 - s.score / 100)).toFixed(1)};--full:${C.toFixed(1)}"/></svg><div class="score-num"><b class="num" data-to="${s.score}" data-dp="0">${s.score}</b><span>${esc(s.word)}</span></div></div>
      <div class="score-counts"><span class="st-normal"><i></i><b>${s.counts.normal}</b> in range</span><span class="st-borderline"><i></i><b>${s.counts.borderline}</b> borderline</span><span class="st-high"><i></i><b>${s.counts.out}</b> out of range</span>${s.counts.critical ? `<span class="st-critical"><i></i><b>${s.counts.critical}</b> critical</span>` : ''}</div>
      <button class="r-btn" data-print>Print or save as PDF</button></section>`;
  }
  if (s.type === 'systems') {
    const items = s.items.map(x => `<button class="sys st-${x.state}" ${x.go ? `data-go="${x.go.cat},${x.go.tip},${x.go.tab}"` : ''}><i></i><b>${esc(x.name)}</b><span>${x.flagged ? x.flagged + ' to review' : 'All clear'}</span></button>`).join('');
    return `<section class="r-sec"><h2>${esc(s.heading)}</h2><div class="sys-grid">${items}</div></section>`;
  }
  if (s.type === 'list') {
    return `<section class="r-sec"><h2>${esc(s.heading)}</h2><ul class="r-list">${s.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>`;
  }
  if (s.type === 'note') return `<div class="r-note${s.tone ? ' ' + s.tone : ''}"${s.tone === 'critical' ? ' role="alert"' : ''}>${esc(s.text)}</div>`;
  return '';
}

function updateProgress() {
  if (!el.progress) return;
  const s = el.reportScroll;
  const max = s.scrollHeight - s.clientHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, s.scrollTop / max)) : 0;
  el.progress.style.height = (p * 100).toFixed(2) + '%';
}

let rowObserver = null;
function countUp(n) {
  const to = parseFloat(n.dataset.to), dp = +n.dataset.dp || 0;
  if (Number.isNaN(to) || n._counted) return;
  n._counted = true;
  if (reduceMotion) { n.textContent = to.toFixed(dp); return; }
  const o = { v: 0 };
  gsap.to(o, { v: to, duration: 1.1, ease: 'power2.out', onUpdate: () => { n.textContent = o.v.toFixed(dp); }, onComplete: () => { n.textContent = to.toFixed(dp); } });
}
function showIn(node) {
  if (node.classList.contains('in')) return;
  node.classList.add('in');
  node.querySelectorAll('.num[data-to]').forEach(countUp);
}
function revealReportBlocks() {
  const root = el.reportScroll;
  const blocks = [...root.children];
  const parts = [...root.querySelectorAll('.bio-row.rich, .r-meter, .r-score, .trend-card, .sys')];
  if (rowObserver) rowObserver.disconnect();
  if (reduceMotion || typeof IntersectionObserver === 'undefined') { parts.forEach(showIn); return; }
  blocks.forEach((b, i) => {
    if (i < 3) {
      gsap.fromTo(b, { autoAlpha: 0, y: 28 }, {
        autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 0.12 + i * 0.07
      });
    }
  });
  let batch = 0, timer = 0;
  rowObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      rowObserver.unobserve(e.target);
      const t = e.target;
      const d = Math.min(batch++, 8) * (isMobile() ? 0.035 : 0.055);
      gsap.fromTo(t, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out', delay: d, onStart: () => showIn(t) });
    });
    clearTimeout(timer); timer = setTimeout(() => { batch = 0; }, 120);
  }, { root, rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
  parts.forEach(p => { gsap.set(p, { autoAlpha: 0 }); rowObserver.observe(p); });
}

// Only one video decodes at a time: the report clip plays while it is on screen, the lens clip otherwise.
let vidIO = null, reportVidOn = false;
function playWhenSeen(v) {
  if (vidIO) vidIO.disconnect();
  if (typeof IntersectionObserver === 'undefined') { v.play().catch(() => {}); return; }
  vidIO = new IntersectionObserver(([en]) => {
    reportVidOn = en.isIntersecting;
    if (en.isIntersecting) {
      v.play().catch(() => {});
      if (!el.lensVideo.paused) el.lensVideo.pause();
    } else {
      v.pause();
      if (el.lensVideo.getAttribute('src') && el.lensVideo.paused) el.lensVideo.play().catch(() => {});
    }
  }, { root: el.reportScroll, threshold: 0.35 });
  vidIO.observe(v);
}

function stopReportVideos() {
  if (vidIO) { vidIO.disconnect(); vidIO = null; }
  reportVidOn = false;
  $$('.r-video video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
}

function renderReport(report, animate = true, label = '') {
  stopReportVideos();
  const html = `<h1>${esc(report.title)}</h1><p class="r-sub">${esc(report.tag || label || BRAND_NAME)}</p><hr>` +
    report.sections.map(sectionHTML).join('');
  el.reportScroll.style.scrollBehavior = 'auto';
  el.reportScroll.innerHTML = html;
  el.reportScroll.scrollTop = 0;

  const v = el.reportScroll.querySelector('.r-video video');
  if (v) playWhenSeen(v);

  updateProgress();
  if (animate && !reduceMotion) gsap.fromTo(el.reportScroll, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' });
  revealReportBlocks();
}

function setLens(videoSrc) {
  el.lens.classList.toggle('novid', !videoSrc);
  if (videoSrc) {
    if (el.lensVideo.getAttribute('src') !== videoSrc) {
      el.lensVideo.src = videoSrc;
      if (!reportVidOn) el.lensVideo.play().catch(() => {});
    }
  } else {
    el.lensVideo.pause();
    el.lensVideo.removeAttribute('src');
    el.lensVideo.load();
  }
}

function openStory(catIndex, tipIndex = 0) {
  activeCat = catIndex;
  activeTip = tipIndex;
  activeTab = 0;
  const cat = CATEGORIES[catIndex];
  const tip = cat.tips[tipIndex];
  setState('story');
  hideHsLabel();
  el.tips.classList.remove('on');
  el.story.classList.add('on');
  el.story.setAttribute('aria-hidden', 'false');
  el.story.inert = false;
  el.bottombar.classList.remove('on');
  el.cats.classList.remove('on');
  el.switcher.classList.remove('on');
  el.back.hidden = false;
  renderTabs(tip);
  el.reportScroll.setAttribute('aria-labelledby', 'storyTab0');
  renderReport(reportAt(tip, 0), true, tip.label);
  setLens(tip.video);
  setOrgan(catIndex);
  applyView();
  if (!reduceMotion) {
    gsap.fromTo(el.reportPanel, { autoAlpha: 0, x: -44 }, { autoAlpha: 1, x: 0, duration: 1.0, ease: 'power3.out' });
    gsap.fromTo(el.story.querySelector('.story-head'), { autoAlpha: 0, y: -18 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', delay: 0.1, clearProps: 'transform' });
    gsap.fromTo($$('.story-tab', el.storyTabs), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.05, ease: 'power2.out', delay: 0.25 });
    gsap.fromTo(el.lens, { autoAlpha: 0, scale: 0.7, y: 18 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: 0.2 });
  }
}

function renderTabs(tip) {
  el.storyLabel.textContent = tip.label + ':';
  el.storyTabs.innerHTML = '';
  tip.tabs.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'story-tab' + (i === activeTab ? ' active' : '');
    b.textContent = t.label;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(i === activeTab));
    b.setAttribute('aria-controls', 'reportScroll');
    b.id = 'storyTab' + i;
    b.addEventListener('click', () => selectTab(i));
    el.storyTabs.appendChild(b);
  });
}

function selectTab(i) {
  const tip = CATEGORIES[activeCat].tips[activeTip];
  if (i === activeTab) return;
  activeTab = i;
  $$('.story-tab', el.storyTabs).forEach((b, k) => {
    b.classList.toggle('active', k === i);
    b.setAttribute('aria-selected', String(k === i));
  });
  el.reportScroll.setAttribute('aria-labelledby', 'storyTab' + i);
  const report = reportAt(tip, i);
  gsap.killTweensOf(el.reportScroll);
  if (!reduceMotion) {
    gsap.to(el.reportScroll, {
      autoAlpha: 0, y: -14, duration: 0.22, ease: 'power1.in', onComplete: () => {
        renderReport(report, false, tip.label);
        gsap.fromTo(el.reportScroll, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out' });
      }
    });
  } else renderReport(report, false, tip.label);
}

function rerenderStory() {
  const tip = CATEGORIES[activeCat].tips[activeTip];
  if (!tip) return;
  renderReport(reportAt(tip, activeTab), false, tip.label);
}

function hideStory() {
  el.story.classList.remove('on');
  el.story.setAttribute('aria-hidden', 'true');
  el.story.inert = true;
  stopReportVideos();
  if (el.lensVideo.src) { el.lensVideo.pause(); el.lensVideo.removeAttribute('src'); el.lensVideo.load(); }
}

function goBack() {
  if (state === 'story') openCategory(activeCat, activeTip);
  else if (state === 'category') showBody();
}

/* ---------------- jump to a panel, expand a value ---------------- */
function goTo(go, key) {
  if (!go) return;
  const { cat, tip, tab } = go;
  closeSearch();
  if (!(state === 'story' && activeCat === cat && activeTip === tip)) openStory(cat, tip);
  if (tab !== activeTab) {
    activeTab = tab;
    renderTabs(CATEGORIES[cat].tips[tip]);
    rerenderStory();
  }
  if (key) setTimeout(() => focusRow(key), reduceMotion ? 0 : 420);
}
function focusRow(key) {
  const r = el.reportScroll.querySelector(`.bio-row[data-key="${key}"]`);
  if (!r) return;
  showIn(r); gsap.set(r, { autoAlpha: 1, y: 0 });
  toggleRow(r, true);
  const top = r.offsetTop - el.reportScroll.clientHeight * 0.3;
  el.reportScroll.style.scrollBehavior = reduceMotion ? 'auto' : 'smooth';
  el.reportScroll.scrollTop = Math.max(0, top);
  r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash');
  r.querySelector('.bio-main').focus({ preventScroll: true });
}
function toggleRow(r, open) {
  const b = r.querySelector('.bio-main');
  const on = open ?? b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', String(on));
  r.classList.toggle('open', on);
}
el.reportScroll.addEventListener('click', e => {
  const go = e.target.closest('[data-go]');
  if (go) { const [cat, tip, tab] = go.dataset.go.split(',').map(Number); goTo({ cat, tip, tab }, go.dataset.key); return; }
  if (e.target.closest('[data-print]')) { printReport(); return; }
  const main = e.target.closest('.bio-main');
  if (main) toggleRow(main.parentElement);
});

/* ---------------- search ---------------- */
const sx = { el: $('#search'), input: $('#searchInput'), list: $('#searchList'), out: $('#searchOut'), items: [], sel: 0, last: null };
function openSearch() {
  if (!sx.el || state === 'hero') return;
  sx.last = document.activeElement;
  sx.el.hidden = false;
  requestAnimationFrame(() => sx.el.classList.add('on'));
  sx.input.value = '';
  renderSearch();
  sx.input.focus();
  if (!reduceMotion) gsap.fromTo('.search-box', { y: -16, autoAlpha: 0, scale: 0.98 }, { y: 0, autoAlpha: 1, scale: 1, duration: 0.4, ease: 'power3.out' });
}
function closeSearch() {
  if (!sx.el || sx.el.hidden) return;
  sx.el.classList.remove('on');
  sx.el.hidden = true;
  if (sx.last && sx.last.focus) sx.last.focus({ preventScroll: true });
}
function renderSearch() {
  const q = sx.input.value.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  let items = searchIndex(currentPatient);
  if (sx.out.checked) items = items.filter(i => i.state !== 'normal');
  if (words.length) items = items.filter(i => words.every(w => i.words.includes(w)));
  items.sort((a, b) => (words.length ? (+!a.name.toLowerCase().startsWith(words[0]) - +!b.name.toLowerCase().startsWith(words[0])) : 0) || (SEV[b.state] - SEV[a.state]) || a.order - b.order);
  sx.items = items.slice(0, 60);
  sx.sel = 0;
  const n = items.length;
  sx.list.innerHTML = sx.items.length ? sx.items.map((i, k) => `<button class="s-item st-${i.state}${k === 0 ? ' sel' : ''}" role="option" id="sopt${k}" aria-selected="${k === 0}" data-k="${k}"><i></i><span class="s-name">${esc(i.name)}<small>${esc(i.panel)}</small></span><span class="s-val">${esc(i.value)} <small>${esc(i.unit)}</small></span><em>${i.state === 'normal' ? 'In range' : FLAG_LABEL[i.state]}</em></button>`).join('')
    : `<p class="s-empty">No test matches “${esc(sx.input.value)}”. Try a shorter word, like “sugar” or “iron”.</p>`;
  $('#searchCount').textContent = `${n} ${n === 1 ? 'result' : 'results'}`;
  sx.input.setAttribute('aria-activedescendant', sx.items.length ? 'sopt0' : '');
}
function moveSel(d) {
  if (!sx.items.length) return;
  const opts = $$('.s-item', sx.list);
  opts[sx.sel].classList.remove('sel'); opts[sx.sel].setAttribute('aria-selected', 'false');
  sx.sel = (sx.sel + d + opts.length) % opts.length;
  opts[sx.sel].classList.add('sel'); opts[sx.sel].setAttribute('aria-selected', 'true');
  opts[sx.sel].scrollIntoView({ block: 'nearest' });
  sx.input.setAttribute('aria-activedescendant', 'sopt' + sx.sel);
}
function pickSearch(k) { const i = sx.items[k]; if (i) goTo(i.go, i.key); }
if (sx.el) {
  sx.input.addEventListener('input', renderSearch);
  sx.out.addEventListener('change', renderSearch);
  sx.input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveSel(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSel(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); pickSearch(sx.sel); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSearch(); }
  });
  sx.list.addEventListener('click', e => { const b = e.target.closest('.s-item'); if (b) pickSearch(+b.dataset.k); });
  sx.el.addEventListener('click', e => { if (e.target === sx.el) closeSearch(); });
  $('#searchClose').addEventListener('click', closeSearch);
  $('#searchBtn').addEventListener('click', openSearch);
  $('#printBtn').addEventListener('click', () => printReport());
}

/* ---------------- printable report ---------------- */
function printReport() {
  const d = printData(currentPatient);
  const p = d.patient;
  const logo = d.brand.logos.dark ? `<img src="${d.brand.logos.dark}" alt="${esc(d.brand.name)}">` : `<b class="pv-word">${esc(d.brand.name)}</b>`;
  const arrow = r => r.state === 'critical' ? ' !!' : r.dir === 'low' ? ' L' : r.dir === 'high' ? ' H' : '';
  const ref = r => r.printed ? r.printed.map(esc).join('<br>') : esc(r.range.replace(' ' + r.unit, ''));
  const rowsHTML = rs => rs.map(r => `<tr class="st-${r.state}${r.state === 'normal' ? '' : ' out'}"><td>${esc(r.name)}${r.method ? `<small>(${esc(r.method)}, ${esc(r.sample)})</small>` : ''}</td><td class="v">${esc(r.value)}<i>${arrow(r)}</i></td><td>${esc(r.unit)}</td><td class="ref">${ref(r)}</td></tr>`).join('');
  const cell = (k, v) => `<td>${esc(k)}</td><td>${v}</td>`;
  const html = `<header class="pv-head">${logo}<div><b>Laboratory Report</b><span>${esc(d.brand.tagline)}</span></div></header>
    <table class="pv-pt">
      <tr>${cell('Patient name', `<b>${esc(p.name)}</b>`)}${cell('Patient ID', esc(p.id))}</tr>
      <tr>${cell('Age / Sex', `${esc(p.age)} Y / ${esc(p.sex)}`)}${cell('Referred by', esc(p.doctor))}</tr>
      <tr>${cell('Collected', esc(p.collected))}${cell('Received', esc(p.received || ''))}</tr>
      <tr>${cell('Reported', esc(p.reported))}${cell('Package', esc(d.pkg.name))}</tr>
      <tr>${cell('Collection centre', esc(p.centre || ''))}${cell('Processed at', esc(p.lab || ''))}</tr>
    </table>
    ${d.critical ? '<p class="pv-crit">A result is outside the critical limit. Please contact your doctor or the lab today.</p>' : ''}
    ${d.departments.map(dep => `<h1 class="pv-dept">${esc(dep.name)}</h1>${dep.panels.map(pn => `<section><h2>${esc(pn.test)}</h2><table class="pv-t"><thead><tr><th>Investigation</th><th>Observed value</th><th>Unit</th><th>Biological reference interval</th></tr></thead><tbody>${rowsHTML(pn.rows)}</tbody></table></section>`).join('')}`).join('')}
    ${d.notes.length ? `<section class="pv-notes"><h2>Notes</h2><ul>${d.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></section>` : ''}
    <section class="pv-notes"><h2>Interpretation</h2><ul><li>Values in bold are outside the biological reference interval. L means low, H means high, !! means outside the critical limit.</li><li>Guideline categories used: ${esc(d.guides.join('; '))}.</li><li>Results are read together with your history and examination. Please discuss them with your doctor.</li></ul></section>
    <div class="pv-sign"><span>Consultant Pathologist</span><span>Consultant Biochemist</span></div>
    <p class="pv-end">End of report</p>
    <footer class="pv-foot">${esc(d.brand.footer)} · Sample report with invented names and values, for demonstration only.</footer>`;
  let pv = $('#printView');
  if (!pv) { pv = document.createElement('div'); pv.id = 'printView'; pv.className = 'print-view'; document.body.appendChild(pv); }
  pv.innerHTML = html;
  try { window.print(); } catch (e) { /* printing not available */ }
}

/* ---------------- report summary (the patient's landing view) ---------------- */
const ovEl = $('#overview');
const ovPill = $('#ovPill');
const goAttr = go => go ? `data-cat="${go.cat}" data-tip="${go.tip}" data-tab="${go.tab}"` : '';
const initials = n => n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
function renderOverview() {
  if (!ovEl) return;
  const o = packageOverview(currentPatient);
  const p = o.patient;
  const C = 2 * Math.PI * 44;
  const att = o.attention.slice(0, 4);
  const countLine = [
    ['normal', o.counts.normal, 'in range'],
    ['borderline', o.counts.borderline, 'borderline'],
    ['high', o.counts.out, 'low or high'],
    ['critical', o.counts.critical, 'critical']
  ].filter(x => x[1]).map(([st, n, w]) => `<li class="st-${st}"><i></i><b>${n}</b> ${w}</li>`).join('');
  ovEl.innerHTML = `<div class="ov-inner">
    <header class="ov-head">
      <span class="ov-av" aria-hidden="true">${esc(initials(p.name))}</span>
      <div class="ov-who"><b>${esc(p.name)}</b><small>${esc(p.age)} · ${esc(p.sex)} · ${esc(p.id)}</small></div>
      <button class="ov-x" id="ovClose" aria-label="Hide summary"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
    </header>
    <div class="pt-pick" role="radiogroup" aria-label="Sample patients">${patientList().map(x => `<button role="radio" aria-checked="${x.id === currentPatient}" class="pt-opt${x.id === currentPatient ? ' on' : ''}" data-patient="${x.id}"><b>${esc(x.name.split(' ')[0])}</b><small>${x.age} · ${esc(x.pkg)}</small><i class="st-${x.state}"></i></button>`).join('')}</div>
    <p class="ov-story">${esc(p.story || '')}</p>
    <div class="ov-pkg"><small>Your package</small><b>${esc(o.pkg.name)}</b><span>Collected ${esc(p.collected)} · Ready ${esc(p.reported)}</span></div>
    ${o.critical ? (() => { const c = o.attention.filter(r => r.state === 'critical'); return `<div class="ov-crit" role="alert"><b>${esc(c.map(r => r.name).join(', '))} ${c.length > 1 ? 'are' : 'is'} outside the critical limit</b><span>This needs a prompt look, not alarm. Please contact your doctor or the lab today.</span>${c[0] && c[0].go ? `<button class="ov-link inline" ${goAttr(c[0].go)} data-key="${c[0].key}">See the result</button>` : ''}</div>`; })() : ''}
    <div class="ov-sum">
      <div class="ov-ring" style="--c:${C.toFixed(1)};--o:${(C * (1 - o.ok / o.total)).toFixed(1)}">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="t"/><circle cx="50" cy="50" r="44" class="v"/></svg>
        <span><b>${o.ok}</b><small>of ${o.total}<br>in range</small></span>
      </div>
      <ul class="ov-counts">${countLine}</ul>
    </div>
    ${att.length ? `<h3 class="ov-h">Needs a look <span>${o.flagged}</span></h3>
    <div class="ov-att">${att.map(r => `<button class="ov-row st-${r.state}" ${goAttr(r.go)} data-key="${r.key}"><span class="n"><b>${esc(r.name)}</b><small>${esc(r.panel)}</small></span><span class="v"><b>${esc(r.value)}</b> ${esc(r.unit)}<em>${esc(r.label)}</em></span></button>`).join('')}</div>
    ${o.flagged > att.length ? `<button class="ov-link" data-act="summary">See all ${o.flagged} that need a look</button>` : ''}` : '<p class="ov-clear">Every value is within its reference range.</p>'}
    <h3 class="ov-h">Tests in your package <span>${o.groups.length} groups · ${o.total} tests</span></h3>
    <div class="ov-groups">${o.groups.map(g => `<button class="ov-g st-${g.state}" ${goAttr(g.go)}><i></i><span>${esc(g.name)}</span><small>${g.flagged ? g.flagged + ' to review' : 'All ' + g.total + ' in range'}</small></button>`).join('')}</div>
    ${o.excluded.length ? `<p class="ov-ex">Not in this package: ${o.excluded.map(e => esc(e.name)).join(', ')}.</p>` : ''}
    <div class="ov-acts">
      <button class="ov-btn primary" data-act="body">Explore on the body</button>
      <button class="ov-btn" data-act="all">All results</button>
      <button class="ov-btn" data-act="print">Download PDF</button>
    </div>
    ${(p.notes || []).length ? `<h3 class="ov-h">Notes from the lab</h3><ul class="ov-notes">${p.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <p class="ov-hist">Earlier reports: ${esc(o.visits.slice(0, -1).reverse().join(' · '))}. Each value shows how it has changed.</p>
    <p class="ov-login">Sample reports with invented names and values. Mobile number sign-in comes next. <button class="ov-link inline" data-act="signin">Preview sign-in</button></p>
  </div>`;
  syncPill(o);
}
function syncPill(o) {
  if (!ovPill) return;
  o = o || packageOverview(currentPatient);
  ovPill.innerHTML = `<span class="ov-pill-dot st-${o.critical ? 'critical' : o.flagged ? 'high' : 'normal'}"></span><span class="ov-pill-t"><b>${esc(o.pkg.short)} checkup</b><small>${o.flagged ? o.flagged + ' to review' : 'All in range'} · ${o.total} tests</small></span><span class="ov-pill-go">Summary</span>`;
  ovPill.setAttribute('aria-expanded', String(document.body.classList.contains('ov-open') || !document.body.classList.contains('ov-min')));
}
function openOv() {
  if (isMobile()) { document.body.classList.add('ov-open'); closeSheet(); }
  else document.body.classList.remove('ov-min');
  syncPill();
  const x = $('#ovClose'); if (x) x.focus({ preventScroll: true });
}
function closeOv() {
  if (isMobile()) document.body.classList.remove('ov-open');
  else document.body.classList.add('ov-min');
  syncPill();
}
if (ovPill) ovPill.addEventListener('click', openOv);
if (ovEl) ovEl.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'ovClose') return closeOv();
  if (b.dataset.patient) return setPatient(b.dataset.patient);
  const act = b.dataset.act;
  if (b.dataset.cat != null) {
    document.body.classList.remove('ov-open');
    return goTo({ cat: +b.dataset.cat, tip: +b.dataset.tip, tab: +b.dataset.tab }, b.dataset.key);
  }
  if (act === 'summary' || act === 'all') { document.body.classList.remove('ov-open'); return goTo(locate(act)); }
  if (act === 'print') return printReport();
  if (act === 'body') return closeOv();
  if (act === 'signin') return showSignin();
});

/* Sign-in placeholder: the screen is ready, sending the code waits for the lab's system. */
const signEl = $('#signin');
function showSignin() {
  if (!signEl) return;
  signEl.hidden = false;
  requestAnimationFrame(() => signEl.classList.add('on'));
  const brand = $('#signinBrand'); if (brand) brand.textContent = BRAND_NAME;
  setTimeout(() => { const i = $('#signinPhone'); if (i) i.focus({ preventScroll: true }); }, 60);
}
function hideSignin() {
  if (!signEl || signEl.hidden) return;
  signEl.classList.remove('on');
  setTimeout(() => { signEl.hidden = true; }, reduceMotion ? 0 : 300);
}
if (signEl) {
  const ph = $('#signinPhone'), go = $('#signinGo');
  ph.addEventListener('input', () => {
    ph.value = ph.value.replace(/\D/g, '').slice(0, 10);
    go.disabled = !(AUTH_READY && validMobile(ph.value));
  });
  go.title = AUTH_READY ? '' : 'Coming soon';
  $('#signinDemo').addEventListener('click', hideSignin);
  signEl.addEventListener('keydown', e => { if (e.key === 'Escape') hideSignin(); });
}

/* ---------------- sound ---------------- */
function toggleSound() {
  const on = el.sound.getAttribute('aria-pressed') !== 'true';
  el.sound.setAttribute('aria-pressed', String(on));
  el.sound.querySelector('.tag').textContent = on ? 'Sound on' : 'Sound off';
  const m = el.music;
  if (!m) return;
  gsap.killTweensOf(m);
  if (on) {
    m.volume = 0;
    m.play().catch(() => {});
    gsap.to(m, { volume: 0.55, duration: 1.6, ease: 'power1.out' });
  } else {
    gsap.to(m, { volume: 0, duration: 0.8, ease: 'power1.in', onComplete: () => m.pause() });
  }
}

/* ---------------- events ---------------- */
$('#startBtn').addEventListener('click', showBody);
el.reportScroll.addEventListener('scroll', updateProgress, { passive: true });
$('#backBtn').addEventListener('click', goBack);
el.sound.addEventListener('click', toggleSound);
$('#prevBtn').addEventListener('click', () => {
  const n = (activeCat + CATEGORIES.length - 1) % CATEGORIES.length;
  if (state === 'story') openStory(n, 0); else openCategory(n);
});
$('#nextBtn').addEventListener('click', () => {
  const n = (activeCat + 1) % CATEGORIES.length;
  if (state === 'story') openStory(n, 0); else openCategory(n);
});
$('#sheetToggle').addEventListener('click', () => {
  const open = el.cats.classList.toggle('open');
  if (open) { document.body.classList.remove('ov-open'); syncPill(); }
  $('#sheetToggle').setAttribute('aria-expanded', String(open));
});
function syncSwitcher(body) {
  el.switcher.dataset.body = body;
  $$('#switcher button').forEach(x => {
    const on = x.dataset.body === body;
    x.classList.toggle('active', on);
    x.setAttribute('aria-pressed', String(on));
  });
}
// Open a sample patient's report. The body figure follows the patient's sex.
function setPatient(id) {
  id = patientKey(id);
  if (id === currentPatient) return;
  currentPatient = id;
  const body = bodyOf(id);
  syncSwitcher(body);
  if (body !== currentBody) { switchBody(body); return; }
  applyStatus();
  renderOverview();
  if (state === 'story') rerenderStory();
  if (sx.el && !sx.el.hidden) renderSearch();
}
$$('#switcher button').forEach(b => b.addEventListener('click', () => {
  const body = b.dataset.body;
  if (el.switcher.dataset.body === body) return;
  // The switch opens the first sample patient with that body.
  setPatient(patientList().find(x => x.body === body).id);
}));
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  if (sx.el && !sx.el.hidden) { if (e.key === 'Escape') closeSearch(); return; }
  if (e.key === '/' && state !== 'hero') { e.preventDefault(); openSearch(); return; }
  if (e.key === 'Escape') {
    if (signEl && !signEl.hidden) { hideSignin(); return; }
    if (document.body.classList.contains('ov-open')) { closeOv(); return; }
    if (el.cats.classList.contains('open')) { closeSheet(); return; }
    goBack();
    return;
  }
  if (state === 'hero') return;
  if (state === 'story' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const tabs = CATEGORIES[activeCat].tips[activeTip].tabs;
    if (tabs.length > 1) {
      e.preventDefault();
      selectTab((activeTab + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length);
    }
  }
  if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && (state === 'category' || state === 'body')) {
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    if (state === 'body') openCategory(dir > 0 ? 0 : CATEGORIES.length - 1);
    else openCategory((activeCat + dir + CATEGORIES.length) % CATEGORIES.length, 0);
  }
  if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !el.cats.contains(t)) {
    if (state === 'category' && CATEGORIES[activeCat].tips.length > 1) {
      e.preventDefault();
      openCategory(activeCat, (activeTip + (e.key === 'ArrowDown' ? 1 : -1) + CATEGORIES[activeCat].tips.length) % CATEGORIES[activeCat].tips.length);
    }
  }
});
let pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
addEventListener('pointermove', e => { if (state === 'story') return; pointer.tx = e.clientX / innerWidth; pointer.ty = e.clientY / innerHeight; }, { passive: true });

/* ---------------- 3D ---------------- */
let renderer, scene, camera, bodyGroup, organRoot;
const organGroups = {};
let ready = false;
let noGL = false;
let bodiesReady = Promise.resolve();
// The patient whose report is open. Each patient carries the body figure to show.
let currentPatient = patientKey((location.search.match(/[?&]patient=([a-z]+)/) || [])[1] || 'ananya');
let currentBody = bodyOf(currentPatient);
const bodyMeshes = { female: null, male: null };
let organIndex = -1;
let organScale = 0;
const clock = { t: 0, last: 0 };
const cam = { px: 0, py: 4.21, pz: 3.6, tx: 0, ty: 4.19, tz: 0, ox: 0, oy: 0 };
const camTarget = { ...cam };

function viewFor() {
  const m = isMobile();
  if (state === 'hero') return m
    ? { px: 0, py: 4.05, pz: 5.2, tx: 0, ty: 4.05, tz: 0 }
    : { px: 0, py: 4.21, pz: 2.55, tx: 0, ty: 4.19, tz: 0 };
  if (state === 'body') return m
    ? { px: 0, py: 3.3, pz: 9.0, tx: 0, ty: 3.3, tz: 0 }
    : { px: 0, py: 3.5, pz: 6.0, tx: 0, ty: 3.5, tz: 0 };
  const a = ANCHOR[CATEGORIES[activeCat].model];
  if (state === 'category') return m
    ? { px: a.x, py: a.y - 0.1, pz: a.z + 3.6, tx: a.x, ty: a.y - 0.1, tz: a.z }
    : { px: a.x, py: a.y - 0.14, pz: a.z + 3.2, tx: a.x, ty: a.y - 0.14, tz: a.z };
  return m
    ? { px: a.x, py: a.y, pz: a.z + 2.6, tx: a.x, ty: a.y, tz: a.z }
    : { px: a.x, py: a.y - 0.02, pz: a.z + 3.0, tx: a.x, ty: a.y - 0.02, tz: a.z };
}

function applyView() {
  const v = viewFor();
  Object.assign(camTarget, v);
  cam.ox = camTarget.px; cam.oy = camTarget.py;
  gsap.to(cam, {
    px: v.px, py: v.py, pz: v.pz, tx: v.tx, ty: v.ty, tz: v.tz,
    duration: reduceMotion ? 0.01 : 1.15, ease: 'power3.inOut', overwrite: true
  });
}

function initScene() {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: !LITE && (devicePixelRatio || 1) < 2, alpha: true, powerPreference: 'high-performance', stencil: false });
  curDPR = Math.min(devicePixelRatio || 1, START_DPR);
  renderer.setPixelRatio(curDPR);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 100);

  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#ffffff');
  grd.addColorStop(0.32, '#dfe9ff');
  grd.addColorStop(0.6, '#b7c9fb');
  grd.addColorStop(0.82, '#c9bdf0');
  grd.addColorStop(1, '#6b6a9a');
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 512);
  const glow = g.createRadialGradient(300, 120, 0, 300, 120, 260);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 1024, 512);
  const glow2 = g.createRadialGradient(820, 300, 0, 820, 300, 300);
  glow2.addColorStop(0, 'rgba(255,214,246,.9)');
  glow2.addColorStop(1, 'rgba(255,214,246,0)');
  g.fillStyle = glow2; g.fillRect(0, 0, 1024, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(tex).texture;

  scene.add(new THREE.AmbientLight(0xdfe8ff, 0.2));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(2, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fd0ff, 2.6); rim.position.set(-5, 3.5, -3); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xff9ccc, 2.0); rim2.position.set(5, 2.4, -2.5); scene.add(rim2);
  const under = new THREE.PointLight(0xbcd8ff, 2.2, 8, 2); under.position.set(0, 1.6, 2.6); scene.add(under);
  const fill = new THREE.PointLight(0xffffff, 3.2, 12, 2); fill.position.set(0, 4.4, 3.2); scene.add(fill);

  bodyGroup = new THREE.Group(); scene.add(bodyGroup);
  organRoot = new THREE.Group(); scene.add(organRoot);

  const v = viewFor();
  Object.assign(cam, v);
  Object.assign(camTarget, v);
  addEventListener('resize', onResize);
  requestAnimationFrame(loop);
}

function onResize() {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(curDPR, devicePixelRatio || 1, MAX_DPR));
  renderer.setSize(innerWidth, innerHeight, false);
  measureTips();
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  poke(400);
  applyView();
}

function noiseTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 150 + Math.random() * 90;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 10);
  return t;
}
const sharedBodyMat = new THREE.MeshPhysicalMaterial({
  color: 0x7fb0ee, metalness: 0.0, roughness: 0.4, roughnessMap: noiseTexture(),
  clearcoat: 1, clearcoatRoughness: 0.1,
  iridescence: 1, iridescenceIOR: 1.55, iridescenceThicknessRange: [120, 560],
  envMapIntensity: 1.9, sheen: 0.85, sheenColor: 0xd6e6ff, sheenRoughness: 0.4
});

const organMats = [];
// Drop to the lighter render path (also used when a laptop can't keep up).
function goLite() {
  LITE = true;
  document.documentElement.classList.add('perf-lite');
  liteMaterials();
}
function liteMaterials() {
  sharedBodyMat.sheen = 0;
  sharedBodyMat.clearcoat = 0;
  sharedBodyMat.envMapIntensity = 2.1;
  sharedBodyMat.needsUpdate = true;
  organMats.forEach(m => { m.sheen = 0; m.iridescence = 0; m.clearcoat = 0.4; m.needsUpdate = true; });
}
if (LITE) liteMaterials();

function prepBody(root) {
  root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material = sharedBodyMat; o.castShadow = false; } });
  return root;
}

const organMat = () => {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xe8144a, roughness: 0.42, metalness: 0.0, clearcoat: LITE ? 0.4 : 0.7, clearcoatRoughness: 0.24,
    sheen: LITE ? 0 : 1, sheenColor: 0xff9fbe, emissive: 0x7a0018, emissiveIntensity: 0.22,
    envMapIntensity: 1.8, iridescence: LITE ? 0 : 0.35, depthTest: false, depthWrite: false, transparent: true, opacity: 1
  });
  organMats.push(m);
  return m;
};

function setOrgan(i) {
  organIndex = i;
  if (i >= 0) ensureOrgan(CATEGORIES[i].model);
  poke(1300);
  Object.values(organGroups).forEach(g => { g.visible = false; });
  if (i >= 0 && organGroups[CATEGORIES[i].model]) organGroups[CATEGORIES[i].model].visible = true;
  const want = i >= 0 ? (state === 'story' ? 2.15 : 1.15) : 0;
  const org = { v: organScale };
  gsap.to(org, { v: want, duration: reduceMotion ? 0.01 : 1.1, ease: 'power3.inOut', overwrite: true, onUpdate: () => { organScale = org.v; } });
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
// Decode on the main thread. The decoder's worker mode builds its worker from its own function
// names, which the production minifier renames, so the worker never answered and the bodies never loaded.
// Every device loads the lighter copies of the same bodies (about 30% of the triangles, same shape):
// the full copies cost laptops smoothness without a visible difference at screen size.
const BODY_FILE = { female: 'skinF.glb', male: 'skinMB2.glb' };
const BODY_FILE_LITE = { female: 'skinF_lite.glb', male: 'skinMB2_lite.glb' };
const bodyLoads = {};
function loadBody(which) {
  if (!bodyLoads[which]) {
    bodyLoads[which] = loadModel('models/' + BODY_FILE_LITE[which]).then(root => {
      bodyMeshes[which] = prepBody(root);
      root.visible = which === currentBody && state !== 'story';
      bodyGroup.add(root);
      return root;
    });
    bodyLoads[which].catch(() => { delete bodyLoads[which]; });
  }
  return bodyLoads[which];
}
const organLoads = {};
function ensureOrgan(name) {
  if (noGL || !name || !organRoot) return Promise.resolve(null);
  if (!organLoads[name]) {
    organLoads[name] = loadModel('models/' + name + '.glb').then(g => {
      const mat = organMat();
      g.traverse(o => { if (o.isMesh) { o.material = mat; o.frustumCulled = false; o.renderOrder = 20; } });
      const box = new THREE.Box3().setFromObject(g);
      const c = box.getCenter(new THREE.Vector3());
      g.position.set(-c.x, -c.y, -c.z);
      const grp = new THREE.Group();
      grp.add(g);
      grp.visible = false;
      grp.renderOrder = 20;
      organRoot.add(grp);
      organGroups[name] = grp;
      organEntries = Object.entries(organGroups);
      poke(600);
      return grp;
    });
    organLoads[name].catch(e => { console.warn('Organ model failed to load', name, e); delete organLoads[name]; });
  }
  return organLoads[name];
}

function loadModel(url) {
  return new Promise((res, rej) => loader.load(url, gltf => res(gltf.scene), undefined, rej));
}

let switchToken = 0;
async function switchBody(which) {
  const token = ++switchToken;
  currentBody = which;
  applyStatus();
  renderOverview();
  if (state === 'story') rerenderStory();
  if (sx.el && !sx.el.hidden) renderSearch();
  if (noGL) return;
  try { await bodiesReady; } catch (e) { /* fall through and try a direct load */ }
  if (!bodyMeshes[which]) {
    try { await loadBody(which); }
    catch (e) { return; }
  }
  if (token !== switchToken) return;
  Object.entries(bodyMeshes).forEach(([k, m]) => { if (m && k !== which) m.visible = false; });
  const nb = prepBody(bodyMeshes[which]);
  nb.visible = state !== 'story';
  nb.traverse(o => { if (o.isMesh) o.material = sharedBodyMat; });
  if (!nb.parent) bodyGroup.add(nb);
  poke(900);
  if (!reduceMotion) {
    gsap.fromTo(nb.scale, { x: 1.012, y: 1.012, z: 1.012 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'power2.out' });
  }
}

let activeUntil = 0, lastRender = 0;
function poke(ms = 700) { activeUntil = Math.max(activeUntil, performance.now() + ms); }
function loop(t) {
  requestAnimationFrame(loop);
  if (!renderer || document.hidden) return;
  const wantAlpha = state === 'story' ? 0.22 : state === 'category' ? 0.5 : 1;
  const busy = t < activeUntil || hoverCat >= 0 || gsap.isTweening(cam)
    || Math.abs(pointer.tx - pointer.x) > 0.0008 || Math.abs(pointer.ty - pointer.y) > 0.0008
    || Math.abs(wantAlpha - sharedBodyMat.opacity) > 0.004;
  // Phone report view: the panel covers the figure, so hold the last frame.
  const covered = isMobile() && state === 'story';
  // When nothing moves, hold the last frame instead of redrawing 30 times a second. Only a showing
  // organ (which turns slowly) keeps drawing. Redraws also make every frosted panel re-blur behind it.
  const organShowing = !covered && organScale > 0.01 && state !== 'body' && state !== 'hero';
  const idleGap = organShowing ? 1000 / 30 : Infinity;
  if (!busy && t - lastRender < idleGap) return;
  lastRender = t;
  const dt = Math.min(0.05, (t - (clock.last || t)) / 1000);
  clock.last = t; clock.t += dt;
  pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 6);
  pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 6);

  const par = state === 'hero' ? 1 : state === 'body' ? 0.55 : 0.3;
  const ox = (pointer.x - 0.5) * 0.16 * par;
  const oy = (pointer.y - 0.5) * 0.08 * par;
  camera.position.set(cam.px + ox, cam.py + oy, cam.pz);
  camera.lookAt(cam.tx, cam.ty, cam.tz);

  if (bodyGroup) {
    bodyGroup.rotation.y = Math.sin(clock.t * 0.16) * 0.02 + (state === 'hero' ? -0.06 : 0.02);
    bodyGroup.position.y = Math.sin(clock.t * 0.5) * 0.008;
  }

  const hoverModel = state === 'body' && hoverCat >= 0 ? CATEGORIES[hoverCat].model : null;
  organEntries.forEach(([name, g]) => {
    if (!g) return;
    const hovered = name === hoverModel;
    const on = (CATEGORIES[activeCat] && CATEGORIES[activeCat].model === name && organScale > 0.01 && !(isMobile() && state === 'story')) || hovered;
    g.visible = !!on;
    if (!on) return;
    const a = ANCHOR[name];
    const storyShiftX = state === 'story' && !isMobile() ? 0.78 : 0;
    const orgScale = name === 'brain' ? (state === 'story' ? 0.72 : (isMobile() ? 0.62 : 1.05)) : 1;
    g.position.set(a.x + storyShiftX, a.y + (isMobile() ? -0.05 : 0) + (name === 'brain' && state !== 'story' ? (isMobile() ? 0.2 : 0.1) : 0), a.z);
    const hs = hovered ? 0.42 : organScale * orgScale;
    g.scale.setScalar(hs);
    g.rotation.y = Math.sin(clock.t * 0.35) * 0.5;
    g.rotation.z = Math.sin(clock.t * 0.2) * 0.06;
    if (hovered) { g.scale.setScalar(hs * (1 + Math.sin(clock.t * 3) * 0.02)); }
  });



  const bodyAlpha = state === 'story' ? 0.22 : state === 'category' ? 0.5 : 1;
  sharedBodyMat.opacity += (bodyAlpha - sharedBodyMat.opacity) * (1 - Math.pow(0.002, dt));
  const wantT = bodyAlpha < 0.999;
  if (sharedBodyMat.transparent !== wantT) sharedBodyMat.transparent = wantT;

  const grid = gridLines;
  if (grid) { const gx = ((pointer.x - 0.5) * 16).toFixed(2), gy = ((pointer.y - 0.5) * 12).toFixed(2); if (gx !== grid._gx || gy !== grid._gy) { grid.style.transform = `translate3d(${gx}px,${gy}px,0)`; grid._gx = gx; grid._gy = gy; } }

  if (state !== 'body' && hsIndex >= 0) hideHsLabel();
  if (state === 'body') {
    hotspotEls.forEach(h => {
      const i = +h.dataset.index;
      const a = HOTSPOT[i];
      _proj.set(a.x, a.y, a.z).project(camera);
      const vis = _proj.z < 1;
      const disp = vis ? 'flex' : 'none';
      if (h._d !== disp) { h.style.display = disp; h._d = disp; }
      const x = Math.round((_proj.x * 0.5 + 0.5) * innerWidth), y = Math.round((-_proj.y * 0.5 + 0.5) * innerHeight);
      if (x !== h._x) { h.style.left = x + 'px'; h._x = x; }
      if (y !== h._y) { h.style.top = y + 'px'; h._y = y; }
    });
    if (hsIndex >= 0) {
      const h = hotspotEls[hsIndex];
      if (h && (h._x + 34 !== el.hsLabel._x || h._y !== el.hsLabel._y)) {
        el.hsLabel._x = h._x + 34; el.hsLabel._y = h._y;
        el.hsLabel.style.left = el.hsLabel._x + 'px';
        el.hsLabel.style.top = h._y + 'px';
      }
    }
  }

  if (state === 'category' && el.tips.children.length) {
    const model = CATEGORIES[activeCat].model;
    const a = ANCHOR[model];
    const dy = model === 'brain' ? 0.3 : 0;
    _proj.set(a.x + 0.02, a.y + dy, a.z + 0.14).project(camera);
    const x = (_proj.x * 0.5 + 0.5) * innerWidth;
    const y = (-_proj.y * 0.5 + 0.5) * innerHeight;
    [...el.tips.children].forEach((tip, k) => {
      const tw = tip._w || 220;
      let L, T;
      if (isMobile()) {
        L = Math.max(10, innerWidth - tw - 14);
        T = Math.round(innerHeight * 0.36 + k * 56);
      } else {
        L = Math.round(Math.min(innerWidth - tw - 12, Math.max(52, x - 30)));
        T = Math.round(y + k * 66);
      }
      if (tip._L !== L) { tip.style.left = L + 'px'; tip._L = L; }
      if (tip._T !== T) { tip.style.top = T + 'px'; tip._T = T; }
    });
  }

  if (busy) adaptQuality(dt);
  renderer.render(scene, camera);
}

function revealHero() {
  if (reduceMotion) {
    gsap.set('.hero-logo,.hero-title .char,.hero-features li,.hero-cta', { autoAlpha: 1, xPercent: 0, y: 0 });
    gsap.set('.hero-cta', { xPercent: -50 });
    return;
  }
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.fromTo('.hero-logo', { autoAlpha: 0, y: 8, filter: 'blur(4px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.8 }, 0.05)
    .fromTo('.hero-title .char', { y: 96, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.016, duration: 1.0 }, 0.12)
    .fromTo('.hero-features li', { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, stagger: 0.075, duration: 0.85 }, 0.4)
    .fromTo('.hero-cta', { autoAlpha: 0, y: 24, xPercent: -50 }, { autoAlpha: 1, y: 0, duration: 0.65 }, 0.8);
}

/* ---------------- boot ---------------- */
const bootStart = performance.now();

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

function revealUI() {
  el.pre.classList.add('reveal');
  el.hero.classList.add('hero-in');
  revealHero();
  el.sound.classList.add('on');
  $('.credit').classList.add('on');
  el.topbar.classList.add('on');
  el.switcher.classList.add('on');
  if (isMobile()) $('#topMark').classList.add('on');
  setTimeout(() => { if (el.pre && el.pre.parentNode) el.pre.remove(); }, 2400);
}

function applyBrand() {
  const b = BRAND;
  document.title = `${b.name} | ${b.tagline}`;
  const word = (img, cls) => {
    const s = document.createElement('span');
    s.className = img.className + ' wordmark ' + cls;
    s.id = img.id || '';
    s.textContent = cls === 'mark' ? b.short.charAt(0) : b.name;
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', b.name);
    img.replaceWith(s);
    return s;
  };
  const set = (sel, src, cls) => {
    const img = $(sel);
    if (!img) return;
    if (src) { img.src = src; img.alt = b.name; } else word(img, cls);
  };
  set('.hero-logo', b.logos.light, 'light');
  set('#topLogo', b.logos.dark, 'dark');
  set('#topMark', b.logos.mark, 'mark');
  const fav = $('link[rel="icon"]');
  if (fav && b.logos.favicon) fav.href = b.logos.favicon;
  const pl = $('.pl-logo');
  if (pl && b.logos.mark) pl.src = b.logos.mark;
  else if (pl && !b.logos.mark) pl.style.visibility = 'hidden';
  const cr = $('.credit');
  if (cr) cr.textContent = b.footer;
  if (b.colors) Object.entries(b.colors).forEach(([k, v]) => document.documentElement.style.setProperty('--' + k, v));
  el.topLogo = $('#topLogo');
}

async function boot() {
  document.body.dataset.state = state;
  el.story.inert = true;
  applyBrand();
  syncSwitcher(currentBody);
  applyStatus();
  renderOverview();
  if (/[?&]signin\b/.test(location.search)) showSignin();
  try {
    if (!webglAvailable()) throw new Error('WebGL unavailable');
    initScene();
  } catch (e) {
    // No 3D on this device: keep every report reachable from the category list.
    noGL = true;
    document.body.classList.add('no-webgl');
    $('#gl').style.display = 'none';
    $('#glNotice').hidden = false;
  }

  if (!noGL) {
    $('#gl').style.opacity = '1';
    const loadBodies = () => loadBody(currentBody);
    const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500));
    // Organs and the second body arrive one at a time after first paint, so the opening stays smooth.
    const prefetch = () => {
      const queue = [currentBody === 'female' ? 'male' : 'female', 'brain', 'heart', 'liver', 'intestine', 'glands', 'dna', 'cellNew'];
      const next = () => {
        const item = queue.shift();
        if (!item) { ready = true; return; }
        const p = BODY_FILE[item] ? loadBody(item) : ensureOrgan(item);
        p.catch(() => {}).then(() => idle(next));
      };
      idle(next);
    };


    bodiesReady = loadBodies().catch(e => { console.warn('Body models failed to load', e); });
    await Promise.race([bodiesReady, new Promise(r => setTimeout(r, 3200))]);
    bodiesReady.then(() => setTimeout(prefetch, 2500));
    applyView();
  }

  const wait = Math.max(0, (reduceMotion ? 0 : 1200) - (performance.now() - bootStart));
  setTimeout(revealUI, wait);
}

boot().catch(err => {
  console.error(err);
  revealUI();
});
