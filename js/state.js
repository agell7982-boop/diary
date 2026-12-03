/* js/state.js - 전역 상태, 공통 유틸리티, 공휴일 및 모달 상태 */

// 1. DOM, SVG 미니멀 아이콘 및 IndexedDB 코어 유틸
const $ = id => document.getElementById(id);
const SH = document.getElementById('sheet');

const svgIc = (p, sz = 18) => `<svg class="ic" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICO = {
  tab_today: svgIc('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>', 20),
  tab_cal: svgIc('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', 20),
  tab_diary: svgIc('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>', 20),
  tab_set: svgIc('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', 20),
  search: svgIc('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>', 18),
  dday: svgIc('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 13),
  ddaySm: svgIc('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 10),
  note: svgIc('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>', 13),
  noteSm: svgIc('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>', 10),
  flag: svgIc('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>', 11),
  alarm: svgIc('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>', 13),
  camera: svgIc('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>', 14),
  lock: svgIc('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', 15),
  lockLg: svgIc('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', 28),
  edit: svgIc('<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>', 14),
  check: svgIc('<polyline points="20 6 9 17 4 12"/>', 15),
  chevL: svgIc('<polyline points="15 18 9 12 15 6"/>', 19),
  chevR: svgIc('<polyline points="9 18 15 12 9 6"/>', 19),
  chevU: svgIc('<polyline points="18 15 12 9 6 15"/>', 15),
  chevD: svgIc('<polyline points="6 9 12 15 18 9"/>', 15)
};

const idb = (m, k, v) => new Promise(ok => {
  try {
    const q = indexedDB.open('diary-fs', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('f');
    q.onsuccess = () => {
      const s = q.result.transaction('f', m === 'get' ? 'readonly' : 'readwrite').objectStore('f');
      const r = m === 'get' ? s.get(k) : s.put(v, k);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    };
    q.onerror = () => ok(null);
  } catch (e) {
    ok(null);
  }
});

function toast(m, label, fn) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = m;
  if (label) {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = 'tu';
    b.onclick = () => { fn(); t.className = ''; };
    t.appendChild(b);
  }
  t.className = label ? 'on act' : 'on';
  clearTimeout(toast.h);
  toast.h = setTimeout(() => { t.className = ''; }, label ? 5000 : 2200);
}

// 2. 알람 이력 관리
const ALARM_KEY = 'diary.alarms.fired';
function getFiredAlarms() {
  try { return JSON.parse(localStorage.getItem(ALARM_KEY)) || {}; } catch(e) { return {}; }
}
function markAlarmFired(k) {
  try {
    const f = getFiredAlarms();
    f[k] = Date.now();
    const old = Date.now() - 7 * 864e5;
    for (const x in f) { if (f[x] < old) delete f[x]; }
    localStorage.setItem(ALARM_KEY, JSON.stringify(f));
  } catch(e) {}
}

// 3. 전역 앱 상태 및 기본 헬퍼
const KEY = 'diary.v1', A = {};
let S = {
  items: [],
  fmt12: false,
  goals: [],
  goalsM: {},
  moods: {},
  weather: {},
  reps: [],
  ddays: [],
  skip: {},
  rdone: {},
  diary: {},
  cfg: {
    lock: true,
    showLunar: true,
    lockScreenShow: true,
    lockScreenFilter: 'selected',
    lockScreenColor: 'theme',
    lockScreenShape: 'circle',
    lockScreenContent: 'title_detail',
    lockScreenHideDone: true,
    lockScreenV321: true,
    alarmSound: 'chime',
    alarmVol: 80,
    bgKeepAlive: true
  }
};
let DR = { kind: 'event', lockScreen: false, time: null, alarm: null };

function load() {
  try {
    const r = localStorage.getItem(KEY);
    if (r) {
      S = Object.assign(S, JSON.parse(r));
      if (!S.weather) S.weather = {};
      if (!Array.isArray(S.ddays)) S.ddays = [];
      if (!S.cfg) S.cfg = {};
      if (S.cfg.lock === undefined) S.cfg.lock = true;
      if (S.cfg.showLunar === undefined) S.cfg.showLunar = true;
      if (!S.cfg.lockScreenV321) {
        S.cfg.lockScreenFilter = 'selected';
        if (S.cfg.lockScreenShow === undefined) S.cfg.lockScreenShow = true;
        if (S.cfg.lockScreenHideDone === undefined) S.cfg.lockScreenHideDone = true;
        S.cfg.lockScreenV321 = true;
      }
      if (S.cfg.lockScreenShow === undefined) S.cfg.lockScreenShow = true;
      if (!S.cfg.lockScreenFilter) S.cfg.lockScreenFilter = 'selected';
      if (!S.cfg.lockScreenColor) S.cfg.lockScreenColor = 'theme';
      if (!S.cfg.lockScreenShape) S.cfg.lockScreenShape = 'circle';
      if (!S.cfg.lockScreenContent) S.cfg.lockScreenContent = 'title_detail';
      if (S.cfg.lockScreenHideDone === undefined) S.cfg.lockScreenHideDone = true;
    }
  } catch(e) {}
}

function rgbArrToHex(arr, fallback) {
  if (!Array.isArray(arr) || arr.length < 3) return fallback;
  return '#' + arr.slice(0, 3).map(n => Math.max(0, Math.min(255, Math.round(+n || 0))).toString(16).padStart(2, '0')).join('');
}

function resolveLockAccentHex(bgArr, cfgColor) {
  if (cfgColor && cfgColor !== 'theme' && /^#[0-9a-fA-F]{6}$/.test(cfgColor)) return cfgColor;
  if (Array.isArray(bgArr) && bgArr.length >= 3) {
    const r = +bgArr[0] || 0, g = +bgArr[1] || 0, b = +bgArr[2] || 0;
    const lum = (r * 299 + g * 587 + b * 114) / 1000;
    if (lum < 120) return '#56B892';
    // 배경 톤에서 채도와 대비를 살린 강조색 도출
    const dr = Math.max(45, Math.min(215, Math.round(r * 0.72 + (r > g && r > b ? 25 : -10))));
    const dg = Math.max(45, Math.min(215, Math.round(g * 0.72 + (g > r ? 18 : -10))));
    const db = Math.max(45, Math.min(215, Math.round(b * 0.72 + (b > r ? 22 : -10))));
    if (Math.abs(dr - dg) < 12 && Math.abs(dg - db) < 12) return '#46688F';
    return rgbArrToHex([dr, dg, db], '#46688F');
  }
  return '#46688F';
}

function syncWidgetData() {
  try {
    if (typeof window === 'undefined' || !window.Capacitor || !window.Capacitor.Plugins || !window.Capacitor.Plugins.DiaryAlarm) return;
    const da = window.Capacitor.Plugins.DiaryAlarm;
    if (typeof da.updateWidget !== 'function') return;

    const td = ymd(new Date());
    const evs = itemsOn(td).map(i => ({
      id: i.id,
      kind: i.kind || 'event',
      kindLabel: kindOf(i.kind).label,
      time: fmtTime(i.time),
      sort: i.time || '99:99',
      title: i.title || '',
      detail: i.detail || '',
      done: !!i.done,
      lockScreen: !!i.lockScreen
    }));
    (S.reps || []).forEach(r => {
      if (!repOn(r, td)) return;
      if (S.skip && S.skip[td + '|' + r.id]) return;
      evs.push({
        id: 'rep_' + r.id,
        kind: 'event',
        kindLabel: '일정',
        time: fmtTime(r.time),
        sort: r.time || '99:99',
        title: r.title || '',
        detail: r.detail || '',
        done: !!(S.rdone && S.rdone[td + '|' + r.id]),
        lockScreen: false
      });
    });
    evs.sort((a, b) => a.sort.localeCompare(b.sort));
    const items = evs.map(({ time, title, done }) => ({ time, title, done }));

    const cfg = S.cfg || {};
    const lFilter = cfg.lockScreenFilter || 'selected';
    const hideDone = cfg.lockScreenHideDone !== false;
    const pinnedAll = (S.items || [])
      .filter(i => !!i.lockScreen)
      .slice()
      .sort((a, b) => {
        if (a.date === td && b.date !== td) return -1;
        if (b.date === td && a.date !== td) return 1;
        if (a.date !== b.date) return (b.date || '').localeCompare(a.date || '');
        return (a.time || '99:99').localeCompare(b.time || '99:99');
      })
      .map(i => ({
        id: i.id,
        kind: i.kind || 'event',
        kindLabel: kindOf(i.kind).label,
        time: fmtTime(i.time),
        title: i.title || '',
        detail: i.detail || '',
        done: !!i.done,
        lockScreen: true
      }))
      .concat(evs.filter(x => String(x.id).startsWith('rep_')).filter(repEv => {
        const repId = String(repEv.id).slice(4);
        const repObj = (S.reps || []).find(r => String(r.id) === repId);
        return !!(repObj && repObj.lockScreen);
      }));

    let lockPool = [];
    if (lFilter === 'selected') {
      lockPool = pinnedAll;
    } else if (lFilter === 'memo_thought') {
      const seen = new Set();
      pinnedAll.concat(evs).forEach(x => {
        if ((x.kind === 'memo' || x.kind === 'thought') && !seen.has(x.id)) {
          seen.add(x.id);
          lockPool.push(x);
        }
      });
    } else if (lFilter === 'event') {
      const seen = new Set();
      pinnedAll.concat(evs).forEach(x => {
        if (x.kind === 'event' && !seen.has(x.id)) {
          seen.add(x.id);
          lockPool.push(x);
        }
      });
    } else {
      const seen = new Set();
      pinnedAll.concat(evs).forEach(x => {
        if (!seen.has(x.id)) {
          seen.add(x.id);
          lockPool.push(x);
        }
      });
    }
    const lockItems = lockPool
      .filter(x => !hideDone || !x.done)
      .map(({ kind, kindLabel, time, title, detail, done }) => ({ kind, kindLabel, time, title, detail, done }));

    const lockScreenEnabled = cfg.lockScreenShow !== false;
    const bgColor = rgbArrToHex(cfg.bg, '#FAF8F4');
    const txColor = rgbArrToHex(cfg.tx, '#2B2A27');
    const lockScreenColor = resolveLockAccentHex(cfg.bg, cfg.lockScreenColor || 'theme');
    const lockScreenShape = cfg.lockScreenShape || 'circle';
    const lockScreenContent = cfg.lockScreenContent || 'title_detail';
    const nd = typeof nearestDday === 'function' ? nearestDday() : null;
    const dday = nd ? `${nd.title} ${nd.label}` : '';
    da.updateWidget({
      date: td,
      items,
      lockItems,
      lockScreenEnabled,
      lockScreenHideDone: hideDone,
      lockScreenColor,
      lockScreenShape,
      lockScreenContent,
      bgColor,
      txColor,
      dday
    }).catch(() => {});
  } catch (e) {}
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch(e) {
    toast('저장 공간이 부족해요');
  }
  if (typeof syKick === 'function') syKick();
  if (typeof syncScheduledNotifications === 'function') syncScheduledNotifications();
  if (typeof updateBgKeepAlive === 'function') updateBgKeepAlive();
  syncWidgetData();
}

const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function isNativeApp() {
  if (typeof window === 'undefined') return false;
  if (window.Capacitor) {
    if (typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) return true;
    if (typeof window.Capacitor.getPlatform === 'function' && window.Capacitor.getPlatform() !== 'web') return true;
  }
  return window.location.protocol === 'capacitor:' || (window.location.hostname === 'localhost' && window.location.port === '');
}

async function openExternalUrl(url) {
  if (!url) return;
  if (isNativeApp() && window.Capacitor && window.Capacitor.isPluginAvailable && window.Capacitor.isPluginAvailable('Browser')) {
    try {
      await window.Capacitor.Plugins.Browser.open({ url });
      return true;
    } catch (e) {
      console.warn('Capacitor Browser plugin error:', e);
    }
  }
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 500);
    return true;
  } catch (e) {
    try { window.open(url, '_blank'); } catch(err) {}
  }
}

const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dg' + s)))].map(b => b.toString(16).padStart(2, '0')).join('');

function itemsOn(d) {
  return S.items.filter(i => i.date === d).sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
}
function addItem(o) {
  S.items.push(Object.assign({ id: uid(), kind: 'event', lockScreen: false, time: null, alarm: null, done: false, detail: '' }, o));
  save();
}
function updItem(id, p) {
  const i = S.items.find(x => x.id === id);
  if (i) { Object.assign(i, p); save(); }
}
function delItem(id) {
  const i = S.items.find(x => x.id === id);
  if (i && i.rid) S.skip[i.date + '|' + i.rid] = 1;
  S.items = S.items.filter(x => x.id !== id);
  save();
}

// 4. 시간 변환 및 알람 옵션
function parseTime(s) {
  s = s.toLowerCase().replace(/\s+/g, '');
  const pm = /오후|pm|p\.m/.test(s), am = /오전|am|a\.m/.test(s);
  s = s.replace(/오전|오후|a\.m\.?|p\.m\.?|am|pm/g, '');
  let h, n = 0, m;
  if (m = s.match(/^(\d{1,2})시반$/)) { h = +m[1]; n = 30; }
  else if (m = s.match(/^(\d{1,2})(?:[:시.](\d{1,2})?)?분?$/)) { h = +m[1]; n = +(m[2] || 0); }
  else if (m = s.match(/^(\d{1,2})(\d{2})$/)) { h = +m[1]; n = +m[2]; }
  else return null;
  if (pm && h < 12) h += 12;
  if (am && h === 12) h = 0;
  return h > 23 || n > 59 ? null : pad(h) + ':' + pad(n);
}

function fmtTime(t) {
  if (!t) return '종일';
  if (!S.fmt12) return t;
  const h = +t.slice(0, 2);
  return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + t.slice(3);
}

const ALARMS = [[null, '알람 없음'], [0, '정시'], [10, '10분 전'], [30, '30분 전']];

// 5. 날짜 공통 연산 및 상태
const WD = '일월화수목금토';
const DAY = 864e5;
let sel = ymd(new Date()), wk = 0;
const dkey = k => new Date(k + 'T12:00:00');
function shift(k, n) {
  const d = dkey(k);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
const ITEM_KINDS = {
  event:   { label: '일정', placeholder: '일정을 적어요 (눌러서 글쓰기)', cls: 'k-ev', color: 'var(--ev)' },
  thought: { label: '생각', placeholder: '생각을 적어요 (눌러서 글쓰기)', cls: 'k-th', color: 'var(--th)' },
  memo:    { label: '메모', placeholder: '메모를 적어요 (눌러서 글쓰기)', cls: 'k-mm', color: 'var(--mm)' }
};
const kindOf = k => ITEM_KINDS[k] || ITEM_KINDS.event;

const star = (fill, stroke) => `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" style="vertical-align:-1px"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="2"`:''}/></svg>`;
function dotsFor(k) {
  const it = itemsOn(k);
  if (!it.length) return '';
  if (it.length >= 5) {
    const allDone = it.every(i => i.done);
    return allDone ? star('var(--ev)', '') : star('none', 'var(--ev)');
  }
  return it.slice(0, 4).map(i => {
    const kd = kindOf(i.kind);
    return `<i class="${kd.cls}${i.done ? ' dn' : ''}"></i>`;
  }).join('');
}

function repOn(r, k) {
  if (k < r.start) return false;
  if (r.kind === 'every') return Math.round((dkey(k) - dkey(r.start)) / DAY) % r.every === 0;
  return r.days.includes(dkey(k).getDay());
}

function ddayInfo(d) {
  if (!d || !d.date) return null;
  const tdStr = ymd(new Date());
  const today = dkey(tdStr);
  let target = dkey(d.date);
  if (d.repeatYear) {
    const [, m, day] = d.date.split('-').map(Number);
    target = new Date(today.getFullYear(), m - 1, day, 12, 0, 0, 0);
    if (target < today) {
      target = new Date(today.getFullYear() + 1, m - 1, day, 12, 0, 0, 0);
    }
  }
  const diff = Math.round((target - today) / DAY);
  const label = diff === 0 ? 'D-Day' : (diff > 0 ? 'D-' + diff : 'D+' + Math.abs(diff));
  return { diff, label, targetDate: ymd(target) };
}

function nearestDday() {
  const list = (S.ddays || []).map(d => {
    const info = ddayInfo(d);
    return info ? { id: d.id, title: d.title, diff: info.diff, label: info.label } : null;
  }).filter(x => x && x.diff >= 0).sort((a, b) => a.diff - b.diff);
  return list[0] || null;
}

// 6. 한국 공휴일 계산
const HX = { '2026-06-03': '지방선거' };
const HC = {};
const iso = t => t.toISOString().slice(0, 10);
const utc = (y, m, d) => new Date(Date.UTC(y, m, d));
function lunar(t) {
  const o = {};
  new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'UTC', month: 'numeric', day: 'numeric' })
    .formatToParts(new Date(t.getTime() + 12 * 36e5))
    .forEach(x => o[x.type] = x.value);
  return { m: parseInt(o.month), leap: /\D/.test(o.month), d: +o.day };
}
function holidaysOf(y) {
  if (HC[y]) return HC[y];
  const M = {}, dup = {}, cand = [];
  const add = (t, n) => { const k = iso(t); if (M[k]) dup[k] = 1; M[k] = n; };
  [[0,1,'신정'],[2,1,'삼일절',1],[4,5,'어린이날',1],[5,6,'현충일'],[7,15,'광복절',1],[9,3,'개천절',1],[9,9,'한글날',1],[11,25,'성탄절',1]]
    .concat(y >= 2026 ? [[6,17,'제헌절',1]] : [], y >= 2027 ? [[4,1,'노동절',1]] : [])
    .forEach(([m, d, n, s]) => { const t = utc(y, m, d); add(t, n); if (s) cand.push({ e: t, n, s: 1 }); });
  for (let t = utc(y, 0, 1); t.getUTCFullYear() === y; t = new Date(t.getTime() + DAY)) {
    const l = lunar(t);
    if (l.leap) continue;
    if (l.m === 4 && l.d === 8) { add(t, '부처님오신날'); cand.push({ e: t, n: '부처님오신날', s: 1 }); }
    else if ((l.m === 1 && l.d === 1) || (l.m === 8 && l.d === 15)) {
      const n = l.m === 1 ? '설날' : '추석', b = [-1, 0, 1].map(i => new Date(t.getTime() + i * DAY));
      b.forEach((x, i) => add(x, i === 1 ? n : n + ' 연휴'));
      cand.push({ e: b[2], n, b });
    }
  }
  Object.keys(HX).forEach(k => { if (+k.slice(0, 4) === y) M[k] = HX[k]; });
  const isWeekend = t => t.getUTCDay() % 6 === 0, nx = t => {
    t = new Date(t.getTime() + DAY);
    while (isWeekend(t) || M[iso(t)]) t = new Date(t.getTime() + DAY);
    return t;
  }, done = {};
  cand.sort((a, b) => a.e - b.e).forEach(c => {
    const k = iso(c.e);
    if (done[k]) return;
    const hit = c.b ? c.b.some(x => x.getUTCDay() === 0 || dup[iso(x)]) : (isWeekend(c.e) || dup[k]);
    if (hit) { done[k] = 1; M[iso(nx(c.e))] = '대체공휴일(' + c.n + ')'; }
  });
  return HC[y] = M;
}
function holiday(k) { return holidaysOf(+k.slice(0, 4))[k] || null; }
function isRed(k) { return new Date(k + 'T12:00:00').getDay() === 0 || !!holiday(k); }
function isSat(k) { return new Date(k + 'T12:00:00').getDay() === 6; }

// 6-1. 음력, 24절기 및 주요 기념일
const LUNAR_CACHE = {};
function lunarOf(k) {
  if (LUNAR_CACHE[k]) return LUNAR_CACHE[k];
  try {
    const [y, m, d] = k.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const o = {};
    new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' })
      .formatToParts(t)
      .forEach(x => { o[x.type] = x.value; });
    const lm = parseInt(o.month);
    const isLeap = /\D/.test(o.month);
    const ld = +o.day;
    const res = { m: lm, d: ld, leap: isLeap, text: (isLeap ? '윤' : '') + lm + '.' + ld, full: '음 ' + (isLeap ? '윤' : '') + lm + '월 ' + ld + '일' };
    return LUNAR_CACHE[k] = res;
  } catch (e) {
    return { m: 1, d: 1, leap: false, text: '', full: '' };
  }
}

const SOLAR_TERMS_C = [
  { n: '소한', m: 1, c: 5.4055 }, { n: '대한', m: 1, c: 20.12 },
  { n: '입춘', m: 2, c: 3.87 },   { n: '우수', m: 2, c: 18.73 },
  { n: '경칩', m: 3, c: 5.63 },   { n: '춘분', m: 3, c: 20.646 },
  { n: '청명', m: 4, c: 4.81 },   { n: '곡우', m: 4, c: 20.1 },
  { n: '입하', m: 5, c: 5.52 },   { n: '소만', m: 5, c: 21.04 },
  { n: '망종', m: 6, c: 5.678 },  { n: '하지', m: 6, c: 21.37 },
  { n: '소서', m: 7, c: 7.108 },  { n: '대서', m: 7, c: 22.83 },
  { n: '입추', m: 8, c: 7.5 },    { n: '처서', m: 8, c: 23.13 },
  { n: '백로', m: 9, c: 7.646 },  { n: '추분', m: 9, c: 23.042 },
  { n: '한로', m: 10, c: 8.318 }, { n: '상강', m: 10, c: 23.438 },
  { n: '입동', m: 11, c: 7.438 }, { n: '소설', m: 11, c: 22.36 },
  { n: '대설', m: 12, c: 7.18 },  { n: '동지', m: 12, c: 21.94 }
];
const TERMS_CACHE = {};
function termsOf(y) {
  if (TERMS_CACHE[y]) return TERMS_CACHE[y];
  const map = {};
  const yDiff = y - 2000;
  SOLAR_TERMS_C.forEach(t => {
    const d = Math.floor(yDiff * 0.2422 + t.c) - Math.floor(yDiff / 4);
    map[y + '-' + pad(t.m) + '-' + pad(d)] = t.n;
  });
  return TERMS_CACHE[y] = map;
}

const SPECIAL_DAYS = {
  '02-14': '밸런타인', '03-14': '화이트데이', '04-05': '식목일', '05-01': '근로자의날',
  '05-08': '어버이날', '05-15': '스승의날', '06-25': '6·25', '07-17': '제헌절',
  '10-01': '국군의날', '10-25': '독도의날', '10-31': '핼러윈', '11-11': '농업인의날', '12-31': '그믐'
};

function dayEvent(k) {
  const h = holiday(k);
  if (h) return { name: h, isHoli: true };
  const md = k.slice(5);
  if (SPECIAL_DAYS[md]) return { name: SPECIAL_DAYS[md], isHoli: false };
  const y = +k.slice(0, 4);
  const term = termsOf(y)[k];
  if (term) return { name: term, isHoli: false };
  const l = lunarOf(k);
  if (!l.leap) {
    if (l.m === 1 && l.d === 15) return { name: '정월대보름', isHoli: false };
    if (l.m === 5 && l.d === 5) return { name: '단오', isHoli: false };
    if (l.m === 7 && l.d === 7) return { name: '칠석', isHoli: false };
  }
  return null;
}

// 7. 실시간 날씨 연동 (wttr.in 초고속 연동 & 로컬 캐싱)
const WX_CACHE_KEY = 'diary.weather.cache';
function loadWeatherCache(){
  try {
    const raw = localStorage.getItem(WX_CACHE_KEY);
    if(raw) return JSON.parse(raw);
  } catch(e){}
  return {};
}
const WX = { lat: 37.5665, lon: 126.9780, data: loadWeatherCache(), state: 'idle' };

function getWttrIcon(code, desc){
  const d = String(desc || '').toLowerCase();
  const c = +code || 113;
  if(c >= 386 || c === 200 || d.includes('thunder')) return '⛈️';
  if(c >= 323 || c >= 227 || d.includes('snow') || d.includes('blizzard') || d.includes('sleet')) return '🌨️';
  if(c >= 263 || c >= 176 || d.includes('rain') || d.includes('drizzle') || d.includes('shower')) return '🌧️';
  if(c === 143 || c === 248 || c === 260 || d.includes('fog') || d.includes('mist')) return '🌫️';
  if(c === 119 || c === 122 || d.includes('overcast') || d.includes('cloudy')) return '☁️';
  if(c === 116 || d.includes('partly')) return '🌤️';
  return '☀️';
}

async function wxLoad() {
  if (WX.state === 'load') return;
  WX.state = 'load';

  let success = false;
  // 1순위: wttr.in (초고속 한국 날씨)
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch('https://wttr.in/Seoul?format=j1', { signal: ctrl.signal });
    clearTimeout(tid);
    if (res && res.ok) {
      const j = await res.json();
      if (j && j.weather && Array.isArray(j.weather)) {
        j.weather.forEach(day => {
          const d = day.date;
          const hi = Math.round(+day.maxtempC);
          const lo = Math.round(+day.mintempC);
          const hItem = (day.hourly && (day.hourly[4] || day.hourly[0])) || {};
          const code = hItem.weatherCode;
          const desc = hItem.weatherDesc && hItem.weatherDesc[0] ? hItem.weatherDesc[0].value : '';
          WX.data[d] = {
            icon: getWttrIcon(code, desc),
            hi,
            lo
          };
        });
        success = true;
      }
    }
  } catch(e) {
    console.warn('wttr.in fetch failed:', e);
  }

  // 2순위: open-meteo 폴백
  if (!success) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 6000);
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FSeoul&past_days=3&forecast_days=7`, { signal: ctrl.signal });
      clearTimeout(tid);
      if (r && r.ok) {
        const j = await r.json();
        const WIC = c => c === 0 ? '☀️' : c <= 2 ? '🌤️' : c === 3 ? '☁️' : c <= 48 ? '🌫️' : c <= 57 ? '🌦️' : c <= 67 ? '🌧️' : c <= 77 ? '🌨️' : c <= 82 ? '🌧️' : c <= 86 ? '🌨️' : '⛈️';
        j.daily.time.forEach((d, i) => {
          WX.data[d] = {
            icon: WIC(j.daily.weather_code[i]),
            hi: Math.round(j.daily.temperature_2m_max[i]),
            lo: Math.round(j.daily.temperature_2m_min[i])
          };
        });
        success = true;
      }
    } catch(err) {
      console.warn('open-meteo fallback failed:', err);
    }
  }

  if (success) {
    WX.state = 'ok';
    if (!S.weather) S.weather = {};
    Object.assign(S.weather, WX.data);
    try {
      localStorage.setItem(WX_CACHE_KEY, JSON.stringify(WX.data));
    } catch(e){}
    save();
  } else {
    WX.state = (Object.keys(WX.data).length || Object.keys(S.weather || {}).length) ? 'ok' : 'fail';
  }

  if (typeof render === 'function' && !T && !R) render();
}

function wxS(k) {
  const w = (S.weather && S.weather[k]) || WX.data[k];
  return w ? `${w.icon} ${w.hi}°/${w.lo}°` : '';
}
const wxT = k => wxS(k) ? ' · ' + wxS(k) : '';

// 8. 전역 모달 상태
let T = null;
let R = null;
let DY = false, GS = false, GE = null;
A.ovx = () => { if (typeof closeSheet === 'function') closeSheet(); };
