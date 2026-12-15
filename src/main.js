import * as THREE from 'three';
import gsap from 'gsap';
import { BRAND, logoHTML, markSVG, iconURL, faviconURL } from './brand.js';
import { CATEGORIES, ANCHORS, PATIENTS, PANELS } from './lab-data.js';
import { TABS, overviewHTML, panelStatus, categoryStatus, overall, statusLabel, esc } from './report.js';
import { buildBody, buildOrgan } from './procedural.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isMobile = () => innerWidth < 768;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let sex = 'female';
const anchor = model => ANCHORS[sex][model];

/* ---------------- UI build ---------------- */
function charSpans(w, wi) {
  const word = w.dataset.word;
  w.innerHTML = '';
  [...word].forEach((c, i) => {
    const s = document.createElement('span');
    s.className = 'char';
    s.textContent = c === ' ' ? ' ' : c;
    s.style.transitionDelay = (140 + wi * 320 + i * 38) + 'ms';
    w.appendChild(s);
  });
  w.setAttribute('aria-label', word);
}

(function buildUI() {
  $('#favicon').href = faviconURL();
  $('#heroLogo').innerHTML = logoHTML('light', 'hl');
  $('#topLogo').innerHTML = logoHTML('dark', 'tl');
  $('#topMark').innerHTML = markSVG('tm');
  $('#plLogo').innerHTML = markSVG('pl');
  $('#credit').textContent = BRAND.footnote;
  $$('img[data-icon]').forEach(i => { i.src = iconURL(i.dataset.icon); });
  $('#heroFeatures').innerHTML = BRAND.features.map(f => `<li><img src="${iconURL('dots')}" alt="">${esc(f)}</li>`).join('');

  $$('.hero-title .word').forEach(charSpans);
  const label = $('.start .label');
  const txt = label.dataset.text;
  label.innerHTML = '';
  [...txt].forEach((c, i) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.style.transitionDelay = (i * 9) + 'ms';
    const ch = c === ' ' ? '&nbsp;' : esc(c);
    s.innerHTML = `<span>${ch}</span><span class="sub" aria-hidden="true">${ch}</span>`;
    label.appendChild(s);
  });
  label.setAttribute('aria-label', txt);

  const sw = $('#soundWave');
  for (let i = 0; i < 13; i++) {
    const s = document.createElement('i');
    if (i < 6) { s.className = 'l'; s.style.setProperty('--x', (-4 * (6 - i)) + 'px'); s.style.setProperty('--d', (i * 0.5).toFixed(1)); }
    else if (i === 6) s.className = 'c';
    else { s.className = 'r'; s.style.setProperty('--x', (4 * (i - 6)) + 'px'); s.style.setProperty('--d', ((i - 7) * 0.5).toFixed(1)); }
    if (Math.abs(i - 6) > 4) s.style.display = 'none';
    sw.appendChild(s);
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
    b.innerHTML = `<img src="${iconURL(c.icon)}" alt=""><span class="nm">${esc(c.name)}</span><span class="badge"></span>
      <svg class="chev" viewBox="0 0 8 12" fill="none" aria-hidden="true"><path d="M1 1l5 5-5 5" stroke="#282f3c" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    b.addEventListener('click', () => { closeSheet(); openCategory(i); });
    b.addEventListener('mouseenter', () => { hoverCat = i; });
    b.addEventListener('mouseleave', () => { if (hoverCat === i) hoverCat = -1; });
    b.addEventListener('focus', () => { hoverCat = i; });
    b.addEventListener('blur', () => { if (hoverCat === i) hoverCat = -1; });
    list.appendChild(b);
  });
  const hs = $('#hotspots');
  CATEGORIES.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'hotspot';
    b.dataset.index = i;
    b.innerHTML = '<span class="dot"></span><span class="hs-badge" aria-hidden="true"></span>';
    b.addEventListener('click', () => openCategory(i));
    b.addEventListener('mouseenter', () => { showHsLabel(i); hoverCat = i; });
    b.addEventListener('mouseleave', () => { hideHsLabel(); if (hoverCat === i) hoverCat = -1; });
    b.addEventListener('focus', () => { showHsLabel(i); hoverCat = i; });
    b.addEventListener('blur', () => { hideHsLabel(); if (hoverCat === i) hoverCat = -1; });
    hs.appendChild(b);
  });
})();

/* ---------------- element refs + state ---------------- */
const el = {
  hero: $('#hero'), topbar: $('#topbar'), back: $('#backBtn'), switcher: $('#switcher'), topLogo: $('#topLogo'), topMark: $('#topMark'),
  cats: $('#cats'), bottombar: $('#bottombar'), story: $('#story'), reportScroll: $('#reportScroll'), patient: $('#patient'),
  storyTabs: $('#storyTabs'), storyLabel: $('#storyLabel'), pre: $('#preloader'), sound: $('#sound'),
  tips: $('#tips'), lens: $('#storyLens'), lensCanvas: $('#lensCanvas'),
  barName: $('#barName'), barIcon: $('#barIcon'), prevName: $('#prevName'), nextName: $('#nextName'),
  reportPanel: $('#reportPanel'), progress: $('#reportProgress'), hsLabel: $('#hsLabel'), credit: $('#credit')
};
let state = 'hero';
let storyKind = 'panel';
let activeCat = 0;
let activeTip = 0;
let activeTab = 0;
let hoverCat = -1;
let hsIndex = -1;
let glOK = true;
const gridLines = $('.grid-lines');
const hotspotEls = $$('.hotspot');
const _proj = new THREE.Vector3();
const maxDPR = () => Math.min(devicePixelRatio || 1, isMobile() ? 1.25 : 1.5);
let curDPR = maxDPR();
let qAcc = 0, qFrames = 0, qCool = 0;
function setDPR(v) { curDPR = v; renderer.setPixelRatio(v); renderer.setSize(innerWidth, innerHeight, false); }
function adaptQuality(dt) {
  qAcc += dt; qFrames++;
  if (qAcc < 1.2) return;
  const fps = qFrames / qAcc; qAcc = 0; qFrames = 0;
  if (qCool > 0) { qCool--; return; }
  const dpr = renderer.getPixelRatio();
  if (fps < 42 && dpr > 0.76) { setDPR(Math.max(0.75, dpr - 0.25)); qCool = 1; }
  else if (fps > 57 && dpr < maxDPR()) { setDPR(Math.min(maxDPR(), dpr + 0.15)); qCool = 2; }
}

function setState(s) { state = s; document.body.dataset.state = s; }

/* ---------------- patient data on screen ---------------- */
function refreshPatient() {
  const pt = PATIENTS[sex];
  $('#ptName').textContent = pt.name;
  $('#ptMeta').textContent = `${pt.age} yrs · ${pt.sex} · ${pt.id}`;
  $('#ptAv').textContent = pt.name.split(' ').map(w => w[0]).join('');
  const o = overall(sex);
  $('#ptCount').innerHTML = `<b>${o.inRange} of ${o.total}</b> results in range<br><span>${o.out} to review · ${esc(pt.collected.split(',')[0])}</span>`;
  const c = 2 * Math.PI * 15.5;
  const ring = $('#ptRing');
  ring.style.strokeDasharray = c.toFixed(2);
  ring.style.strokeDashoffset = (c * (1 - o.inRange / o.total)).toFixed(2);
  CATEGORIES.forEach((cat, i) => {
    const s = categoryStatus(cat, sex);
    const badge = $$('.cat')[i].querySelector('.badge');
    badge.className = 'badge ' + s.worst;
    badge.textContent = s.out ? `${s.out} to review` : 'In range';
    const h = hotspotEls[i];
    h.dataset.status = s.worst;
    h.setAttribute('aria-label', `${cat.name}: ${s.out ? s.out + ' to review' : 'all in range'}`);
  });
}

function showHsLabel(i) {
  hsIndex = i;
  const s = categoryStatus(CATEGORIES[i], sex);
  el.hsLabel.innerHTML = `${esc(CATEGORIES[i].name)} <i class="${s.worst}">${s.out ? s.out + ' to review' : 'In range'}</i>`;
  el.hsLabel.classList.add('on');
}
function hideHsLabel() {
  hsIndex = -1;
  el.hsLabel.classList.remove('on');
}

/* ---------------- navigation ---------------- */
function chrome(on) {
  el.topbar.classList.add('on');
  el.topLogo.classList.add('on');
  el.topMark.classList.add('on');
  el.switcher.classList.toggle('on', on);
}

function showBody() {
  setState('body');
  el.hero.style.opacity = '0';
  el.hero.style.pointerEvents = 'none';
  el.hero.setAttribute('inert', '');
  el.tips.classList.remove('on');
  chrome(true);
  el.back.hidden = true;
  el.cats.classList.add('on');
  el.patient.classList.add('on');
  el.bottombar.classList.remove('on');
  hideStory();
  hotOn(true);
  setOrgan(-1);
  applyView();
}

function hotOn(v) { hotspotEls.forEach(h => { h.classList.toggle('on', !!v); h.tabIndex = v ? 0 : -1; }); }
function closeSheet() { el.cats.classList.remove('open'); $('#sheetToggle').setAttribute('aria-expanded', 'false'); }

function updateBar(i) {
  const c = CATEGORIES[i];
  el.barName.textContent = c.name;
  el.barIcon.src = iconURL(c.icon);
  el.prevName.textContent = CATEGORIES[(i + CATEGORIES.length - 1) % CATEGORIES.length].name;
  el.nextName.textContent = CATEGORIES[(i + 1) % CATEGORIES.length].name;
}

function openCategory(i, tipIndex = 0) {
  activeCat = i;
  activeTip = Math.min(tipIndex, CATEGORIES[i].tips.length - 1);
  setState('category');
  el.hero.style.opacity = '0';
  el.hero.style.pointerEvents = 'none';
  chrome(true);
  el.back.hidden = false;
  el.cats.classList.remove('on');
  el.patient.classList.remove('on');
  el.bottombar.classList.add('on');
  hideStory();
  hotOn(false);
  hideHsLabel();
  updateBar(i);
  el.tips.classList.add('on');
  renderTips(i);
  setOrgan(i);
  applyView();
}

function renderTips(i) {
  el.tips.innerHTML = '';
  CATEGORIES[i].tips.forEach((t, k) => {
    const s = panelStatus(t.panel, sex);
    const b = document.createElement('button');
    b.className = 'tip';
    b.dataset.tip = k;
    b.setAttribute('aria-label', `Open ${t.label} results, ${s.out ? s.out + ' to review' : 'all in range'}`);
    b.innerHTML = `<span class="ring"></span><span class="txt">${esc(t.label)}<i class="tdot ${s.worst}" aria-hidden="true"></i></span>`;
    b.addEventListener('click', () => openStory(i, k));
    el.tips.appendChild(b);
  });
  requestAnimationFrame(() => { [...el.tips.children].forEach(t => { t._w = t.offsetWidth || 220; }); });
  if (!reduceMotion) gsap.fromTo(el.tips.children, { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out', delay: 0.35 });
}

/* ---------------- report rendering ---------------- */
function updateProgress() {
  const s = el.reportScroll;
  const max = s.scrollHeight - s.clientHeight;
  const p = max > 0 ? Math.min(1, Math.max(0, s.scrollTop / max)) : 0;
  el.progress.style.height = (p * 100).toFixed(2) + '%';
}

function revealReportBlocks() {
  if (reduceMotion) return;
  [...el.reportScroll.children].slice(0, 4).forEach((b, i) => {
    gsap.fromTo(b, { autoAlpha: 0, y: 28, filter: 'blur(6px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.8, ease: 'power3.out', delay: 0.12 + i * 0.07, clearProps: 'filter' });
  });
  const rows = el.reportScroll.querySelectorAll('.bio-row, .find-card, .ov-item');
  if (rows.length) gsap.fromTo(rows, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.04, ease: 'power2.out', delay: 0.4 });
  el.reportScroll.querySelectorAll('.rb-dot').forEach(d => {
    gsap.fromTo(d, { left: '0%' }, { left: d.style.left, duration: 1.1, ease: 'power3.out', delay: 0.6 });
  });
}

function currentHTML() {
  if (storyKind === 'overview') return overviewHTML(sex);
  return TABS[activeTab].html(CATEGORIES[activeCat].tips[activeTip].panel, sex);
}

function renderReport(animate = true) {
  el.reportScroll.style.scrollBehavior = 'auto';
  el.reportScroll.innerHTML = currentHTML();
  el.reportScroll.scrollTop = 0;
  el.reportScroll.setAttribute('aria-labelledby', 'tab-' + activeTab);
  $$('.ov-item', el.reportScroll).forEach(b => b.addEventListener('click', () => openStory(+b.dataset.cat, +b.dataset.tip)));
  updateProgress();
  if (!animate || reduceMotion) return;
  gsap.fromTo(el.reportScroll, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' });
  revealReportBlocks();
}

function showStoryChrome() {
  setState('story');
  hideHsLabel();
  el.tips.classList.remove('on');
  el.story.classList.add('on');
  el.story.setAttribute('aria-hidden', 'false');
  el.story.removeAttribute('inert');
  el.bottombar.classList.remove('on');
  el.cats.classList.remove('on');
  el.patient.classList.remove('on');
  hotOn(false);
  el.switcher.classList.remove('on');
  el.back.hidden = false;
  lens.start();
}

function animateStoryIn() {
  if (reduceMotion) return;
  gsap.fromTo(el.reportPanel, { autoAlpha: 0, x: -44 }, { autoAlpha: 1, x: 0, duration: 1.0, ease: 'power3.out' });
  gsap.fromTo($('.story-head', el.story), { autoAlpha: 0, y: -18 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', delay: 0.1 });
  gsap.fromTo($$('.story-tab', el.storyTabs), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.05, ease: 'power2.out', delay: 0.25 });
  gsap.fromTo(el.lens, { autoAlpha: 0, scale: 0.7, y: 18 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.9, ease: 'power3.out', delay: 0.2 });
}

function openStory(catIndex, tipIndex = 0) {
  activeCat = catIndex;
  activeTip = tipIndex;
  activeTab = 0;
  storyKind = 'panel';
  const tip = CATEGORIES[catIndex].tips[tipIndex];
  showStoryChrome();
  el.storyLabel.textContent = PANELS[tip.panel].name + ':';
  renderTabs(TABS.map(t => t.label));
  renderReport(true);
  lens.tint(CATEGORIES[catIndex].id);
  setOrgan(catIndex);
  applyView();
  animateStoryIn();
}

function openOverview() {
  storyKind = 'overview';
  activeTab = 0;
  showStoryChrome();
  el.storyLabel.textContent = PATIENTS[sex].name + ':';
  renderTabs(['All results']);
  renderReport(true);
  lens.tint('overview');
  setOrgan(-1);
  applyView();
  animateStoryIn();
}

function renderTabs(labels) {
  el.storyTabs.innerHTML = '';
  labels.forEach((label, i) => {
    const b = document.createElement('button');
    b.className = 'story-tab' + (i === activeTab ? ' active' : '');
    b.textContent = label;
    b.id = 'tab-' + i;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'reportScroll');
    b.setAttribute('aria-selected', String(i === activeTab));
    b.tabIndex = i === activeTab ? 0 : -1;
    b.addEventListener('click', () => selectTab(i));
    el.storyTabs.appendChild(b);
  });
}

el.storyTabs.addEventListener('keydown', e => {
  const tabs = $$('.story-tab', el.storyTabs);
  if (tabs.length < 2 || !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  let n = activeTab;
  if (e.key === 'ArrowRight') n = (activeTab + 1) % tabs.length;
  if (e.key === 'ArrowLeft') n = (activeTab - 1 + tabs.length) % tabs.length;
  if (e.key === 'Home') n = 0;
  if (e.key === 'End') n = tabs.length - 1;
  selectTab(n);
  tabs[n].focus();
});

function selectTab(i) {
  if (i === activeTab) return;
  activeTab = i;
  $$('.story-tab', el.storyTabs).forEach((b, k) => {
    b.classList.toggle('active', k === i);
    b.setAttribute('aria-selected', String(k === i));
    b.tabIndex = k === i ? 0 : -1;
  });
  if (!reduceMotion) {
    gsap.to(el.reportScroll, {
      autoAlpha: 0, y: -14, duration: 0.22, ease: 'power1.in', overwrite: true, onComplete: () => {
        renderReport(false);
        gsap.fromTo(el.reportScroll, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out' });
        el.reportScroll.querySelectorAll('.rb-dot').forEach(d => gsap.fromTo(d, { left: '0%' }, { left: d.style.left, duration: 0.9, ease: 'power3.out', delay: 0.15 }));
      }
    });
  } else renderReport(false);
}

function hideStory() {
  el.story.classList.remove('on');
  el.story.setAttribute('aria-hidden', 'true');
  el.story.setAttribute('inert', '');
  lens.stop();
}

function goBack() {
  if (state === 'story') {
    if (storyKind === 'overview') showBody();
    else openCategory(activeCat, activeTip);
  } else if (state === 'category') showBody();
}

/* ---------------- lens: small particle animation per body system ---------------- */
const lens = (() => {
  const cv = el.lensCanvas;
  const g = cv.getContext('2d');
  const PAL = {
    blood: ['#4a0d1f', '#e8264f', '#ff8aa5', 'cell'], heart: ['#3d0c2c', '#ff4f8b', '#ffb3cf', 'pulse'],
    liver: ['#3a1a0c', '#d9733a', '#ffc28f', 'orb'], kidney: ['#0b2b33', '#2fb6c9', '#a5f1ff', 'orb'],
    thyroid: ['#22113f', '#8d6bff', '#d6c8ff', 'orb'], sugar: ['#33260a', '#f0b429', '#ffe7a3', 'crystal'],
    overview: ['#151a3d', '#5b8dff', '#c9d8ff', 'orb']
  };
  let pal = PAL.blood, raf = 0, t0 = 0;
  const parts = Array.from({ length: 22 }, (_, i) => ({ a: Math.random() * 6.28, r: 20 + Math.random() * 95, s: 0.15 + Math.random() * 0.4, z: 0.4 + Math.random() * 0.9, w: Math.random() * 6.28, i }));
  function draw(t) {
    if (!g) return;
    raf = requestAnimationFrame(draw);
    if (document.hidden) return;
    const time = (t - t0) / 1000;
    const W = cv.width, H = cv.height;
    const bg = g.createRadialGradient(W * 0.5, H * 0.42, 10, W * 0.5, H * 0.5, W * 0.7);
    bg.addColorStop(0, pal[1] + '55'); bg.addColorStop(0.5, pal[0]); bg.addColorStop(1, '#090614');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    parts.forEach(p => {
      const a = p.a + time * p.s * 0.6;
      const x = W / 2 + Math.cos(a) * p.r + Math.sin(time * 0.7 + p.w) * 6;
      const y = H / 2 + Math.sin(a * 1.3) * p.r * 0.7 + Math.cos(time * 0.5 + p.w) * 6;
      const size = 9 + p.z * 13;
      if (pal[3] === 'cell') {
        g.save(); g.translate(x, y); g.rotate(a + p.w); g.scale(1, 0.62 + 0.2 * Math.sin(time + p.w));
        const rg = g.createRadialGradient(0, 0, size * 0.15, 0, 0, size);
        rg.addColorStop(0, pal[1] + '66'); rg.addColorStop(0.55, pal[1]); rg.addColorStop(0.85, pal[2]); rg.addColorStop(1, pal[1] + '00');
        g.fillStyle = rg; g.beginPath(); g.arc(0, 0, size, 0, 6.28); g.fill(); g.restore();
      } else if (pal[3] === 'crystal') {
        g.save(); g.translate(x, y); g.rotate(time * p.s + p.w);
        g.fillStyle = pal[1] + 'aa'; g.strokeStyle = pal[2]; g.lineWidth = 1.2;
        const s = size * 0.55; g.beginPath(); g.rect(-s / 2, -s / 2, s, s); g.fill(); g.stroke(); g.restore();
      } else {
        const pulse = pal[3] === 'pulse' ? 1 + 0.35 * Math.max(0, Math.sin(time * 4.2 - p.i * 0.3)) : 1;
        const rg = g.createRadialGradient(x, y, 0, x, y, size * pulse);
        rg.addColorStop(0, pal[2]); rg.addColorStop(0.4, pal[1] + 'cc'); rg.addColorStop(1, pal[1] + '00');
        g.fillStyle = rg; g.beginPath(); g.arc(x, y, size * pulse, 0, 6.28); g.fill();
      }
    });
    g.globalCompositeOperation = 'source-over';
  }
  return {
    tint(id) { pal = PAL[id] || PAL.overview; },
    start() { if (!raf && !reduceMotion) { t0 = performance.now(); raf = requestAnimationFrame(draw); } else if (reduceMotion) draw(performance.now()); if (reduceMotion) { cancelAnimationFrame(raf); raf = 0; } },
    stop() { cancelAnimationFrame(raf); raf = 0; }
  };
})();

/* ---------------- sound: a soft generated ambient pad ---------------- */
let pad = null;
function makePad() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain(); master.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.5;
  lp.connect(master); master.connect(ctx.destination);
  [110, 164.81, 220, 277.18, 329.63].forEach((f, i) => {
    [-7, 7].forEach(det => {
      const o = ctx.createOscillator(); o.type = i < 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = det;
      const gn = ctx.createGain(); gn.gain.value = 0.05 / (1 + i * 0.5);
      const l = ctx.createOscillator(); l.frequency.value = 0.04 + i * 0.025 + (det > 0 ? 0.01 : 0);
      const lg = ctx.createGain(); lg.gain.value = 0.035 / (1 + i * 0.5);
      l.connect(lg); lg.connect(gn.gain); o.connect(gn); gn.connect(lp); o.start(); l.start();
    });
  });
  const sweep = ctx.createOscillator(); sweep.frequency.value = 0.025;
  const sg = ctx.createGain(); sg.gain.value = 420; sweep.connect(sg); sg.connect(lp.frequency); sweep.start();
  return { ctx, master };
}
function toggleSound() {
  const on = el.sound.getAttribute('aria-pressed') !== 'true';
  el.sound.setAttribute('aria-pressed', String(on));
  el.sound.querySelector('.tag').textContent = on ? 'Sound on' : 'Sound off';
  if (on && !pad) pad = makePad();
  if (!pad) return;
  const { ctx, master } = pad;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  if (on) { ctx.resume(); master.gain.linearRampToValueAtTime(0.55, now + 1.6); }
  else { master.gain.linearRampToValueAtTime(0, now + 0.8); setTimeout(() => { if (el.sound.getAttribute('aria-pressed') !== 'true') ctx.suspend(); }, 900); }
}
document.addEventListener('visibilitychange', () => {
  if (!pad) return;
  if (document.hidden) pad.ctx.suspend();
  else if (el.sound.getAttribute('aria-pressed') === 'true') pad.ctx.resume();
});

/* ---------------- events ---------------- */
$('#startBtn').addEventListener('click', showBody);
$('#allBtn').addEventListener('click', openOverview);
el.reportScroll.addEventListener('scroll', updateProgress, { passive: true });
el.back.addEventListener('click', goBack);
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
  $('#sheetToggle').setAttribute('aria-expanded', String(open));
});
$$('#switcher button').forEach(b => b.addEventListener('click', () => {
  const body = b.dataset.body;
  if (el.switcher.dataset.body === body) return;
  el.switcher.dataset.body = body;
  $$('#switcher button').forEach(x => {
    const on = x.dataset.body === body;
    x.classList.toggle('active', on);
    x.setAttribute('aria-pressed', String(on));
  });
  switchBody(body);
}));

function focusIsFree() {
  const a = document.activeElement;
  return !a || a === document.body || a.id === 'gl' || a.classList.contains('hotspot');
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { goBack(); return; }
  if (!focusIsFree()) return;
  if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && (state === 'category' || state === 'body')) {
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    if (state === 'body') openCategory(dir > 0 ? 0 : CATEGORIES.length - 1);
    else openCategory((activeCat + dir + CATEGORIES.length) % CATEGORIES.length, 0);
  }
});
const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
addEventListener('pointermove', e => { pointer.tx = e.clientX / innerWidth; pointer.ty = e.clientY / innerHeight; }, { passive: true });

/* ---------------- 3D ---------------- */
let renderer, scene, camera, bodyGroup, organRoot;
const organGroups = {};
let ready = false;
const bodyMeshes = { female: null, male: null };
let organScale = 0;
const clock = { t: 0, last: 0 };
const cam = { px: 0, py: 4.21, pz: 3.6, tx: 0, ty: 4.19, tz: 0 };

function viewFor() {
  const m = isMobile();
  if (state === 'hero') return m
    ? { px: 0, py: 4.05, pz: 5.2, tx: 0, ty: 4.05, tz: 0 }
    : { px: 0, py: 4.21, pz: 2.55, tx: 0, ty: 4.19, tz: 0 };
  if (state === 'body') return m
    ? { px: 0, py: 3.3, pz: 9.0, tx: 0, ty: 3.3, tz: 0 }
    : { px: 0, py: 3.5, pz: 6.0, tx: 0, ty: 3.5, tz: 0 };
  if (state === 'story' && storyKind === 'overview') return m
    ? { px: 0, py: 2.8, pz: 10, tx: 0, ty: 2.8, tz: 0 }
    : { px: -1.55, py: 2.95, pz: 7.6, tx: -1.55, ty: 2.95, tz: 0 };
  const a = anchor(CATEGORIES[activeCat].model);
  if (state === 'category') return m
    ? { px: a.x, py: a.y - 0.1, pz: a.z + 3.6, tx: a.x, ty: a.y - 0.1, tz: a.z }
    : { px: a.x, py: a.y - 0.14, pz: a.z + 3.2, tx: a.x, ty: a.y - 0.14, tz: a.z };
  return m
    ? { px: a.x, py: a.y, pz: a.z + 2.6, tx: a.x, ty: a.y, tz: a.z }
    : { px: a.x, py: a.y - 0.02, pz: a.z + 3.0, tx: a.x, ty: a.y - 0.02, tz: a.z };
}

function applyView() {
  if (!glOK) return;
  const v = viewFor();
  gsap.to(cam, { ...v, duration: reduceMotion ? 0.01 : 1.15, ease: 'power3.inOut', overwrite: true });
}

function initScene() {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true, powerPreference: 'high-performance' });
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
  grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.32, '#dfe9ff'); grd.addColorStop(0.6, '#b7c9fb'); grd.addColorStop(0.82, '#c9bdf0'); grd.addColorStop(1, '#6b6a9a');
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 512);
  const glow = g.createRadialGradient(300, 120, 0, 300, 120, 260);
  glow.addColorStop(0, 'rgba(255,255,255,1)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 1024, 512);
  const glow2 = g.createRadialGradient(820, 300, 0, 820, 300, 300);
  glow2.addColorStop(0, 'rgba(255,214,246,.9)'); glow2.addColorStop(1, 'rgba(255,214,246,0)');
  g.fillStyle = glow2; g.fillRect(0, 0, 1024, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(tex).texture;
  tex.dispose(); pmrem.dispose();

  scene.add(new THREE.AmbientLight(0xdfe8ff, 0.2));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(2, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7fd0ff, 2.6); rim.position.set(-5, 3.5, -3); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xff9ccc, 2.0); rim2.position.set(5, 2.4, -2.5); scene.add(rim2);
  const under = new THREE.PointLight(0xbcd8ff, 2.2, 8, 2); under.position.set(0, 1.6, 2.6); scene.add(under);
  const fill = new THREE.PointLight(0xffffff, 3.2, 12, 2); fill.position.set(0, 4.4, 3.2); scene.add(fill);

  bodyGroup = new THREE.Group(); scene.add(bodyGroup);
  organRoot = new THREE.Group(); scene.add(organRoot);

  Object.assign(cam, viewFor());
  addEventListener('resize', onResize);
}

function onResize() {
  if (!renderer) return;
  curDPR = Math.min(curDPR, maxDPR());
  renderer.setPixelRatio(curDPR);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  [...el.tips.children].forEach(t => { t._w = t.offsetWidth || 220; });
  applyView();
}

function noiseTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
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
let sharedBodyMat;
function bodyMat() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x7fb0ee, metalness: 0.0, roughness: 0.4, roughnessMap: noiseTexture(),
    clearcoat: 1, clearcoatRoughness: 0.1,
    iridescence: 1, iridescenceIOR: 1.55, iridescenceThicknessRange: [120, 560],
    envMapIntensity: 1.9, sheen: 0.85, sheenColor: 0xd6e6ff, sheenRoughness: 0.4
  });
}

const organMat = () => new THREE.MeshPhysicalMaterial({
  color: 0xe8144a, roughness: 0.42, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.24,
  sheen: 1, sheenColor: 0xff9fbe, emissive: 0x7a0018, emissiveIntensity: 0.22,
  envMapIntensity: 1.8, iridescence: 0.35, depthTest: false, depthWrite: false, transparent: true, opacity: 1
});

function ensureBody(which) {
  if (bodyMeshes[which]) return bodyMeshes[which];
  const mesh = new THREE.Mesh(buildBody(which), sharedBodyMat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  bodyGroup.add(mesh);
  bodyMeshes[which] = mesh;
  return mesh;
}

function ensureOrgan(name) {
  if (organGroups[name]) return organGroups[name];
  const geo = buildOrgan(name);
  const r = geo.boundingSphere ? geo.boundingSphere.radius : 0.25;
  const mesh = new THREE.Mesh(geo, organMat());
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.scale.setScalar(0.22 / Math.max(0.05, r));
  if (geo.boundingSphere) mesh.position.copy(geo.boundingSphere.center).multiplyScalar(-mesh.scale.x);
  const grp = new THREE.Group();
  grp.add(mesh);
  grp.visible = false;
  organRoot.add(grp);
  organGroups[name] = grp;
  return grp;
}

function setOrgan(i) {
  if (!glOK) return;
  if (i >= 0) ensureOrgan(CATEGORIES[i].model);
  const want = i >= 0 ? (state === 'story' ? 2.15 : 1.15) : 0;
  const org = { v: organScale };
  gsap.to(org, { v: want, duration: reduceMotion ? 0.01 : 1.1, ease: 'power3.inOut', overwrite: true, onUpdate: () => { organScale = org.v; } });
}

function switchBody(which) {
  sex = which;
  refreshPatient();
  if (state === 'category') renderTips(activeCat);
  if (state === 'story') {
    if (storyKind === 'overview') el.storyLabel.textContent = PATIENTS[sex].name + ':';
    renderReport(true);
  }
  if (!glOK || !ready) return;
  const nb = ensureBody(which);
  Object.entries(bodyMeshes).forEach(([k, m]) => { if (m) m.visible = k === which; });
  applyView();
  if (!reduceMotion) gsap.fromTo(nb.scale, { x: 1.015, y: 1.015, z: 1.015 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'power2.out' });
}

function placeTips() {
  const model = CATEGORIES[activeCat].model;
  const a = anchor(model);
  _proj.set(a.x + 0.02, a.y, a.z + 0.14).project(camera);
  const x = (_proj.x * 0.5 + 0.5) * innerWidth;
  const y = (-_proj.y * 0.5 + 0.5) * innerHeight;
  [...el.tips.children].forEach((tip, k) => {
    const tw = tip._w || 220;
    if (isMobile()) {
      tip.style.left = Math.max(10, innerWidth - tw - 14) + 'px';
      tip.style.top = (innerHeight * 0.36 + k * 56) + 'px';
    } else {
      tip.style.left = Math.min(innerWidth - tw - 12, Math.max(52, x - 30)) + 'px';
      tip.style.top = (y + (k - (el.tips.children.length - 1) / 2) * 66) + 'px';
    }
  });
}

function loop(t) {
  requestAnimationFrame(loop);
  if (document.hidden) { clock.last = t; qAcc = 0; qFrames = 0; return; }
  const dt = Math.min(0.05, (t - (clock.last || t)) / 1000);
  clock.last = t; clock.t += dt;
  pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 6);
  pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 6);

  const par = state === 'hero' ? 1 : state === 'body' ? 0.55 : 0.3;
  camera.position.set(cam.px + (pointer.x - 0.5) * 0.16 * par, cam.py + (pointer.y - 0.5) * 0.08 * par, cam.pz);
  camera.lookAt(cam.tx, cam.ty, cam.tz);

  bodyGroup.rotation.y = Math.sin(clock.t * 0.16) * 0.02 + (state === 'hero' ? -0.06 : 0.02);
  bodyGroup.position.y = Math.sin(clock.t * 0.5) * 0.008;

  const hoverModel = state === 'body' && hoverCat >= 0 ? CATEGORIES[hoverCat].model : null;
  if (hoverModel) ensureOrgan(hoverModel);
  const activeModel = (state === 'category' || (state === 'story' && storyKind === 'panel')) ? CATEGORIES[activeCat].model : null;
  for (const name in organGroups) {
    const g = organGroups[name];
    const hovered = name === hoverModel;
    const on = (name === activeModel && organScale > 0.01 && !(isMobile() && state === 'story')) || hovered;
    g.visible = on;
    if (!on) continue;
    const a = anchor(name);
    const storyShiftX = state === 'story' && !isMobile() ? 0.78 : 0;
    g.position.set(a.x + storyShiftX, a.y + (isMobile() ? -0.05 : 0), a.z);
    const s = hovered ? 0.5 * (1 + Math.sin(clock.t * 3) * 0.03) : organScale;
    g.scale.setScalar(s);
    g.rotation.y = Math.sin(clock.t * 0.35) * 0.5;
    g.rotation.z = Math.sin(clock.t * 0.2) * 0.06;
  }

  const bodyAlpha = state === 'story' ? (storyKind === 'overview' ? 0.7 : 0.22) : state === 'category' ? 0.5 : 1;
  sharedBodyMat.opacity += (bodyAlpha - sharedBodyMat.opacity) * (1 - Math.pow(0.002, dt));
  const wantT = sharedBodyMat.opacity < 0.995;
  if (sharedBodyMat.transparent !== wantT) { sharedBodyMat.transparent = wantT; sharedBodyMat.needsUpdate = true; }

  if (gridLines) {
    const gx = ((pointer.x - 0.5) * 16).toFixed(2), gy = ((pointer.y - 0.5) * 12).toFixed(2);
    if (gx !== gridLines._gx || gy !== gridLines._gy) { gridLines.style.transform = `translate3d(${gx}px,${gy}px,0)`; gridLines._gx = gx; gridLines._gy = gy; }
  }

  if (state !== 'body' && hsIndex >= 0) hideHsLabel();
  if (state === 'body') {
    hotspotEls.forEach(h => {
      const a = anchor(CATEGORIES[+h.dataset.index].model);
      _proj.set(a.x, a.y, a.z + 0.1).project(camera);
      h.style.display = _proj.z < 1 ? 'flex' : 'none';
      h._x = (_proj.x * 0.5 + 0.5) * innerWidth;
      h._y = (-_proj.y * 0.5 + 0.5) * innerHeight;
      h.style.left = h._x.toFixed(1) + 'px';
      h.style.top = h._y.toFixed(1) + 'px';
    });
    if (hsIndex >= 0) {
      const h = hotspotEls[hsIndex];
      el.hsLabel.style.left = (h._x + 34) + 'px';
      el.hsLabel.style.top = h._y + 'px';
    }
  }
  if (state === 'category' && el.tips.children.length) placeTips();

  adaptQuality(dt);
  renderer.render(scene, camera);
}

function revealHero() {
  if (reduceMotion) {
    gsap.set('.hero-logo,.hero-title .char,.hero-features li,.hero-cta', { autoAlpha: 1, y: 0 });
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
const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300));

function enterNoGL() {
  glOK = false;
  document.body.classList.add('no-gl');
  $('#noglNote').hidden = false;
}

function boot() {
  refreshPatient();
  try {
    initScene();
    sharedBodyMat = bodyMat();
    ensureBody('female').visible = true;
    ready = true;
    $('#gl').style.opacity = '1';
    requestAnimationFrame(loop);
  } catch (err) {
    console.warn('3D view unavailable, using list view.', err);
    enterNoGL();
  }

  const wait = Math.max(0, (reduceMotion ? 0 : 900) - (performance.now() - bootStart));
  setTimeout(() => {
    el.pre.classList.add('reveal');
    el.hero.classList.add('hero-in');
    revealHero();
    el.sound.classList.add('on');
    el.credit.classList.add('on');
    el.topbar.classList.add('on');
    el.switcher.classList.add('on');
    if (isMobile()) el.topMark.classList.add('on');
    setTimeout(() => el.pre.remove(), 2400);
    if (glOK) {
      // Build the rest in the background so the first switch is instant.
      idle(() => { ensureBody('male'); bodyMeshes.male.visible = sex === 'male'; });
      CATEGORIES.forEach((c, i) => setTimeout(() => idle(() => ensureOrgan(c.model)), 1200 + i * 250));
    }
  }, wait);
}

// Let the preloader paint before the (short) mesh build.
requestAnimationFrame(() => setTimeout(boot, 30));
