import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import gsap from 'gsap';
import { CATEGORIES, getReport, BRAND_NAME } from './reports.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isMobile = () => innerWidth < 768;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    b.innerHTML = `<img src="assets/${c.icon}.svg" alt=""><span>${c.name}</span>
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
    b.setAttribute('aria-label', 'Explore ' + c.name);
    b.innerHTML = '<span class="dot"></span>';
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
const MAX_DPR = isMobile() ? 1.25 : 1.5;
let curDPR = MAX_DPR;
let qAcc = 0, qFrames = 0, qCool = 0;
function setDPR(v) { curDPR = v; renderer.setPixelRatio(v); renderer.setSize(innerWidth, innerHeight, false); }
function adaptQuality(dt) {
  if (document.hidden) { qAcc = 0; qFrames = 0; return; }
  qAcc += dt; qFrames++;
  if (qAcc < 1.2) return;
  const fps = qFrames / qAcc; qAcc = 0; qFrames = 0;
  if (qCool > 0) { qCool--; return; }
  const dpr = renderer.getPixelRatio();
  if (fps < 42 && dpr > 0.76) { setDPR(Math.max(0.75, dpr - 0.25)); qCool = 1; }
  else if (fps > 57 && dpr < MAX_DPR) { setDPR(Math.min(MAX_DPR, dpr + 0.15)); qCool = 2; }
}

function setState(s) { state = s; }
function reportAt(tip, i) { return getReport(tip.tabs[i].report, currentBody); }

function showHsLabel(i) {
  hsIndex = i;
  el.hsLabel.textContent = CATEGORIES[i].name;
  el.hsLabel.classList.add('on');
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
  hotOn(true);
  setOrgan(-1);
  applyView();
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
    b.setAttribute('aria-label', 'Open ' + t.label + ' report');
    b.innerHTML = `<span class="ring"></span><span class="txt">${t.label}</span>`;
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

function sectionHTML(s) {
  if (s.type === 'text') {
    return `<section class="r-sec">${s.heading ? `<h2>${esc(s.heading)}</h2>` : ''}${s.paras.map(p => `<p>${esc(p)}</p>`).join('')}</section>`;
  }
  if (s.type === 'video') {
    const src = s.src || (CATEGORIES[activeCat].tips[activeTip] || {}).video;
    if (!src) return '';
    return `<section class="r-sec r-video-wrap"><div class="r-video"><video src="${src}" muted loop playsinline preload="metadata" aria-hidden="true"></video></div></section>`;
  }
  if (s.type === 'biomarkers') {
    const rows = s.rows.map(r => `<div class="bio-row"><div><div class="bio-name">${esc(r.name)}</div><div class="bio-desc">${esc(r.desc)}</div></div><div class="bio-tag ${r.state}" title="${esc(r.label || '')}"><span>${esc(r.value)}</span>${r.label ? `<span class="sr-only"> (${esc(r.label)})</span>` : ''}</div></div>`).join('');
    return `<section class="r-sec"><h2>${esc(s.heading)}</h2><div class="bio-card">${rows}</div></section>`;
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

function revealReportBlocks() {
  const blocks = [...el.reportScroll.children];
  if (reduceMotion) return;
  blocks.forEach((b, i) => {
    if (i < 3) {
      gsap.fromTo(b, { autoAlpha: 0, y: 28, filter: 'blur(6px)' }, {
        autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.8, ease: 'power3.out', delay: 0.12 + i * 0.07
      });
    }
  });
  const rows = el.reportScroll.querySelectorAll('.bio-row');
  if (rows.length) gsap.fromTo(rows, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out', delay: 0.45 });
}

function stopReportVideos() {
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
  if (v) { v.play().catch(() => {}); v.addEventListener('mouseenter', () => v.play().catch(() => {})); }

  updateProgress();
  if (!animate || reduceMotion) return;
  gsap.fromTo(el.reportScroll, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' });
  revealReportBlocks();
}

function setLens(videoSrc) {
  el.lens.classList.toggle('novid', !videoSrc);
  if (videoSrc) {
    if (el.lensVideo.getAttribute('src') !== videoSrc) {
      el.lensVideo.src = videoSrc;
      el.lensVideo.play().catch(() => {});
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
    gsap.fromTo(el.story.querySelector('.story-head'), { autoAlpha: 0, y: -18 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', delay: 0.1 });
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
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  if (e.key === 'Escape') {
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
addEventListener('pointermove', e => { pointer.tx = e.clientX / innerWidth; pointer.ty = e.clientY / innerHeight; }, { passive: true });

/* ---------------- 3D ---------------- */
let renderer, scene, camera, bodyGroup, organRoot;
const organGroups = {};
let ready = false;
let noGL = false;
let bodiesReady = Promise.resolve();
let currentBody = 'female';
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
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true, powerPreference: 'high-performance' });
  curDPR = Math.min(devicePixelRatio || 1, MAX_DPR);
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

function prepBody(root) {
  root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material = sharedBodyMat; o.castShadow = false; } });
  return root;
}

const organMat = () => new THREE.MeshPhysicalMaterial({
  color: 0xe8144a, roughness: 0.42, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.24,
  sheen: 1, sheenColor: 0xff9fbe, emissive: 0x7a0018, emissiveIntensity: 0.22,
  envMapIntensity: 1.8, iridescence: 0.35, depthTest: false, depthWrite: false, transparent: true, opacity: 1
});

function setOrgan(i) {
  organIndex = i;
  Object.values(organGroups).forEach(g => { g.visible = false; });
  if (i >= 0 && organGroups[CATEGORIES[i].model]) organGroups[CATEGORIES[i].model].visible = true;
  const want = i >= 0 ? (state === 'story' ? 2.15 : 1.15) : 0;
  const org = { v: organScale };
  gsap.to(org, { v: want, duration: reduceMotion ? 0.01 : 1.1, ease: 'power3.inOut', overwrite: true, onUpdate: () => { organScale = org.v; } });
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

function loadModel(url) {
  return new Promise((res, rej) => loader.load(url, gltf => res(gltf.scene), undefined, rej));
}

let switchToken = 0;
async function switchBody(which) {
  const token = ++switchToken;
  currentBody = which;
  if (state === 'story') rerenderStory();
  if (noGL) return;
  try { await bodiesReady; } catch (e) { /* fall through and try a direct load */ }
  if (!bodyMeshes[which]) {
    try { bodyMeshes[which] = prepBody(await loadModel('models/' + (which === 'female' ? 'skinF.glb' : 'skinMB2.glb'))); }
    catch (e) { return; }
  }
  if (token !== switchToken) return;
  Object.entries(bodyMeshes).forEach(([k, m]) => { if (m && k !== which) m.visible = false; });
  const nb = prepBody(bodyMeshes[which]);
  nb.visible = state !== 'story';
  nb.traverse(o => { if (o.isMesh) o.material = sharedBodyMat; });
  if (!nb.parent) bodyGroup.add(nb);
  if (!reduceMotion) {
    gsap.fromTo(nb.scale, { x: 1.012, y: 1.012, z: 1.012 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'power2.out' });
  }
}

function loop(t) {
  requestAnimationFrame(loop);
  if (!renderer || document.hidden) return;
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
      h.style.display = vis ? 'flex' : 'none';
      h.style.left = ((_proj.x * 0.5 + 0.5) * innerWidth).toFixed(1) + 'px';
      h.style.top = ((-_proj.y * 0.5 + 0.5) * innerHeight).toFixed(1) + 'px';
    });
    if (hsIndex >= 0) {
      const h = hotspotEls[hsIndex];
      if (h) {
        el.hsLabel.style.left = (parseFloat(h.style.left) + 34) + 'px';
        el.hsLabel.style.top = h.style.top;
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
      if (isMobile()) {
        tip.style.left = Math.max(10, innerWidth - tw - 14) + 'px';
        tip.style.top = (innerHeight * 0.36 + k * 56) + 'px';
      } else {
        const left = Math.min(innerWidth - tw - 12, Math.max(52, x - 30));
        tip.style.left = left + 'px';
        tip.style.top = (y + k * 66) + 'px';
      }
    });
  }

  adaptQuality(dt);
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

async function boot() {
  el.story.inert = true;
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
    const loadBodies = async () => {
      const [f, m] = await Promise.all([loadModel('models/skinF.glb'), loadModel('models/skinMB2.glb')]);
      bodyMeshes.female = prepBody(f);
      bodyMeshes.male = prepBody(m);
      bodyGroup.add(f); bodyGroup.add(m);
      f.visible = currentBody === 'female';
      m.visible = currentBody === 'male';
    };

    const loadOrgans = async () => {
      const organs = ['brain', 'heart', 'liver', 'intestine', 'glands', 'dna', 'cellNew'];
      await Promise.all(organs.map(async name => {
        const g = await loadModel('models/' + name + '.glb');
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
      }));
      organEntries = Object.entries(organGroups);
      ready = true;
    };

    bodiesReady = loadBodies().catch(e => { console.warn('Body models failed to load', e); });
    await Promise.race([bodiesReady, new Promise(r => setTimeout(r, 3200))]);
    bodiesReady.then(() => loadOrgans()).catch(e => console.warn('Organ models failed to load', e));
    applyView();
  }

  const wait = Math.max(0, (reduceMotion ? 0 : 1200) - (performance.now() - bootStart));
  setTimeout(revealUI, wait);
}

boot().catch(err => {
  console.error(err);
  revealUI();
});
