/* js/calendar.js - [달력] 탭, 월간 목표 및 반복 일정 */

/* 1. 한 달 달력 */
let cm = { y: new Date().getFullYear(), m: new Date().getMonth() };
const MOODS = ['😀', '🙂', '😐', '😟', '😢'];

function setSel(k){
  sel = k;
  const s = dkey(k), t = new Date();
  s.setDate(s.getDate() - s.getDay());
  t.setHours(12, 0, 0, 0);
  t.setDate(t.getDate() - t.getDay());
  wk = Math.round((s - t) / (7 * DAY));
}

function monthHTML(){
  const y = cm.y, m = cm.m, n = new Date(y, m + 1, 0).getDate(), f = new Date(y, m, 1).getDay(), td = ymd(new Date());
  const gd = {};
  Object.values(S.goalsM).flat().forEach(g => { if (g.done && g.doneOn) gd[g.doneOn] = 1; });
  const showL = S.cfg.showLunar !== false;
  let h = `<div class="mg cal-wd">${[...WD].map((w, i) => `<span class="mu${i===0?' hl':i===6?' bl':''}">${w}</span>`).join('')}</div><div class="mg cal-grid">` + '<i></i>'.repeat(f);
  for (let d = 1; d <= n; d++) {
    const k = ymd(new Date(y, m, d));
    const hasD = typeof hasDiary === 'function' ? hasDiary(k) : (S.diary && S.diary[k] && ((S.diary[k].title && S.diary[k].title.trim()) || (S.diary[k].text && S.diary[k].text.trim()) || (S.diary[k].photos && S.diary[k].photos.length > 0)));
    const hasDday = (S.ddays || []).some(dd => {
      const info = typeof ddayInfo === 'function' ? ddayInfo(dd) : null;
      return info ? info.targetDate === k : dd.date === k;
    });
    let subTag = '';
    if (showL) {
      const ev = dayEvent(k);
      const lu = lunarOf(k);
      const nextLu = lunarOf(shift(k, 1));
      const isLunarLast = !!(nextLu && nextLu.d === 1);
      const isSolarLast = d === n;
      if (ev) {
        const showLuOnLast = (isSolarLast || isLunarLast) && !ev.isHoli && lu && lu.text;
        const lbl = showLuOnLast ? lu.text : ev.name;
        subTag = `<span class="sub-lbl${ev.isHoli ? ' hl' : (showLuOnLast ? ' lu' : '')}">${esc(lbl)}</span>`;
      } else if (lu && (lu.d === 1 || isLunarLast || isSolarLast)) {
        subTag = `<span class="sub-lbl lu">${esc(lu.text)}</span>`;
      }
    }
    h += `<button class="mc${k===td?' mt':''}${isRed(k)?' mh':isSat(k)?' mb':''}${k===sel?' ms':''}" data-a="mp" data-d="${k}" aria-label="${k}">${gd[k]?`<span class="gf" aria-label="목표 달성">${typeof ICO!=='undefined'?ICO.flag:'🚩'}</span>`:''}<b>${d}${hasD ? `<span class="cal-diary-icon" title="일기 작성됨">${typeof ICO!=='undefined'?ICO.noteSm:''}</span>` : ''}${hasDday ? `<span class="cal-diary-icon" title="디데이">${typeof ICO!=='undefined'?ICO.ddaySm:''}</span>` : ''}</b>${subTag}<span class="dt">${dotsFor(k)}</span><span class="mo">${S.moods[k]||''}</span></button>`;
  }
  return h + '</div>';
}

function monthDiaryStatHTML(){
  const prefix = cm.y + '-' + pad(cm.m + 1) + '-';
  const cnt = Object.keys(S.diary || {}).filter(k => k.startsWith(prefix) && (typeof hasDiary === 'function' ? hasDiary(k) : false)).length;
  if (!cnt) return '';
  return `<button type="button" class="cal-month-stat" data-a="calsrch" title="이번 달 작성한 일기">${typeof ICO!=='undefined'?ICO.note:''} ${cnt}일</button>`;
}

function dayPanelHTML(){
  const d = dkey(sel), hn = holiday(sel);
  const showL = S.cfg.showLunar !== false;
  const lu = showL ? lunarOf(sel) : null;
  const ev = showL ? dayEvent(sel) : null;
  let subText = WD[d.getDay()] + '요일';
  if (lu && lu.full) subText += ' · ' + lu.full;
  if (ev) subText += ' · ' + ev.name;
  else if (hn) subText += ' · ' + hn;
  const hasD = typeof hasDiary === 'function' ? hasDiary(sel) : false;

  return `<div class="mp"><div class="hd"><div><p class="mu${isRed(sel)?' hl':isSat(sel)?' bl':''}" style="margin:0">${subText}</p><b style="font-size:18px;font-weight:500">${d.getMonth()+1}월 ${d.getDate()}일</b></div><span class="mu">${wxS(sel)}</span></div><div class="mr"><span class="mu" style="font-size:12px;margin-right:2px;flex:none">기분</span>${MOODS.map(e => `<button type="button" class="mm${S.moods[sel]===e?' on':''}" data-a="mood" data-m="${e}" aria-label="기분 ${e}">${e}</button>`).join('')}</div>${goalDoneHTML()}${listHTML()}<div class="rw" style="gap:8px;margin:10px 0 12px"><button class="ch on" style="flex:1" data-a="new">＋ 일정 추가</button><button class="ch" style="display:inline-flex;align-items:center;gap:5px" data-a="gorec">${typeof ICO!=='undefined'?ICO.note:''} ${hasD ? '일기 보기' : '일기 쓰기'}</button><button class="ch" style="display:inline-flex;align-items:center;justify-content:center;padding:0 12px" data-a="dday_quick" title="이 날 디데이 등록">${typeof ICO!=='undefined'?ICO.dday:'D'}</button></div></div>`;
}

function calHTML(){
  const t = new Date(), cur = cm.y === t.getFullYear() && cm.m === t.getMonth();
  const nd = typeof nearestDday === 'function' ? nearestDday() : null;
  return `<div id="ls" class="cal-ls"><div class="hd" style="margin-top:14px;flex:none"><div style="min-width:0;flex:1"><p class="mu" style="margin:0">${cm.y}년</p><h1 style="margin:0">${cm.m+1}월</h1></div><div style="display:flex;align-items:center;flex:none;white-space:nowrap">${cur?'':'<button class="tx" data-a="mtoday">오늘</button>'}<button class="nv" data-a="calsrch" aria-label="기록 검색" title="일기·일정 검색">${typeof ICO!=='undefined'?ICO.search:'🔍'}</button><button class="nv" data-a="mm" data-n="-1" aria-label="지난달">${typeof ICO!=='undefined'?ICO.chevL:'‹'}</button><button class="nv" data-a="mm" data-n="1" aria-label="다음달">${typeof ICO!=='undefined'?ICO.chevR:'›'}</button></div></div><div class="cal-subbar">${goalSumHTML()}<button type="button" class="cal-month-stat" data-a="dday_open" title="디데이 관리">${typeof ICO!=='undefined'?ICO.dday:''} ${nd ? esc(nd.title) + ' ' + nd.label : '디데이'}</button>${monthDiaryStatHTML()}</div>${monthHTML()}</div>`;
}

/* 2. 월간 목표 */
const ymOf = () => cm.y + '-' + pad(cm.m + 1), mg = () => S.goalsM[ymOf()] || [];
function migGoals(){
  if (S.goals && S.goals.length) {
    const ym = ymd(new Date()).slice(0, 7), a = S.goalsM[ym] = S.goalsM[ym] || [];
    S.goals.forEach(t => a.push({ id: uid(), t, done: false }));
    S.goals = [];
    save();
  }
}

function goalSumHTML(){
  const g = mg();
  return `<button class="gs" data-a="gtog" aria-label="이번 달 목표">${g.length?`<span class="gt">${g[0].done?'✓ ':''}${esc(g[0].t)}</span>${g.length>1?`<span>외 ${g.length-1}건</span>`:''}`:'<span>＋ 목표</span>'}</button>`;
}

function drawGoals(){
  GS = true;
  const g = mg(), n = g.filter(x => x.done).length;
  if (!SH) return;
  SH.innerHTML = `<div class="ov" data-a="ovx"><div class="sh" role="dialog" aria-modal="true" aria-label="목표"><div class="hd"><div><p class="mu" style="margin:0">${cm.y}년</p><b style="font-size:18px;font-weight:500">${cm.m+1}월 목표</b></div><span class="mu">${g.length?n+'/'+g.length+' 달성':''}</span></div>${g.map(x=>x.id===GE?`<div class="r"><input id="ge" class="in" value="${esc(x.t)}" aria-label="목표 수정" style="margin:6px 0"><button class="ch on" data-a="gsave" data-id="${x.id}">저장</button><button class="ch" data-a="gcancel">취소</button></div>`:`<div class="r"><button class="ck${x.done?' dn':''}" role="checkbox" aria-checked="${!!x.done}" aria-label="달성 표시" data-a="gdone" data-id="${x.id}"></button><button class="rb" data-a="gedit" data-id="${x.id}"><span class="ti${x.done?' dd':''}">${esc(x.t)}</span></button><button class="rd" data-a="gedit" data-id="${x.id}">수정</button><button class="rd" data-a="gdel" data-id="${x.id}">삭제</button></div>`).join('')||'<p class="mu">이번 달 목표를 적어 보세요.</p>'}<div class="rw" style="margin:12px 0"><input id="gi" class="in" placeholder="목표 추가" aria-label="목표 입력" enterkeyhint="done"><button class="ch on" data-a="gadd">추가</button></div><button class="ch" data-a="dyc">닫기</button></div></div>`;
}

function goalDoneHTML(){
  const t = Object.values(S.goalsM).flat().filter(g => g.done && g.doneOn === sel).map(g => esc(g.t));
  return t.length ? `<p class="mu" style="margin:0 0 8px">🚩 달성한 목표 · ${t.join(', ')}</p>` : '';
}

A.gtog = () => drawGoals();
A.gadd = () => {
  const e = $('gi'), v = e ? e.value.trim() : '';
  if (!v) return;
  (S.goalsM[ymOf()] = mg()).push({ id: uid(), t: v, done: false });
  save(); drawGoals(); render(); $('gi').focus();
};
A.gdone = d => {
  const x = mg().find(y => y.id === d.id);
  x.done = !x.done;
  x.doneOn = x.done ? ymd(new Date()) : null;
  save(); drawGoals(); render();
};
A.gdel = d => {
  const a = mg(), i = a.findIndex(y => y.id === d.id), x = a[i];
  S.goalsM[ymOf()] = a.filter(y => y.id !== d.id);
  save(); drawGoals(); render();
  toast('삭제했어요', '되돌리기', () => {
    const b = mg(); b.splice(Math.min(i, b.length), 0, x);
    S.goalsM[ymOf()] = b; save(); drawGoals(); render();
  });
};
A.gedit = d => { GE = d.id; drawGoals(); const e = $('ge'); if (e) { e.focus(); e.select(); } };
A.gsave = d => {
  const e = $('ge'), v = e ? e.value.trim() : '';
  if (!v) { toast('내용을 적어 주세요'); return; }
  const item = mg().find(y => y.id === d.id);
  if (item) item.t = v;
  GE = null; save(); drawGoals(); render();
};
A.gcancel = () => { GE = null; drawGoals(); };
document.addEventListener('keydown', e => { if (e.target.id === 'ge' && e.key === 'Enter' && GE) A.gsave({ id: GE }); });

/* 3. 날짜 상세 모달 */
function drawDay(){
  DY = true;
  if (!SH) return;
  SH.innerHTML = `<div class="ov" data-a="ovx"><div class="sh" role="dialog" aria-modal="true" aria-label="선택한 날">${dayPanelHTML()}<button class="ch" style="margin:0 0 8px" data-a="dyc">닫기</button></div></div>`;
}
A.mp = d => { setSel(d.d); DY = true; render(); };
A.dyc = () => closeSheet();
A.gorec = () => {
  if (typeof closeSheet === 'function') closeSheet();
  DY = false;
  A.tab({ t: '기록' });
};
A.mm = d => {
  const x = new Date(cm.y, cm.m + +d.n, 1), t = new Date();
  cm = { y: x.getFullYear(), m: x.getMonth() };
  setSel(cm.y === t.getFullYear() && cm.m === t.getMonth() ? ymd(t) : ymd(x));
  render();
};
A.mtoday = () => { const t = new Date(); cm = { y: t.getFullYear(), m: t.getMonth() }; setSel(ymd(t)); render(); };
A.mood = d => {
  const cleared = S.moods[sel] === d.m;
  if (cleared) delete S.moods[sel];
  else S.moods[sel] = d.m;
  save(); render();
  toast(cleared ? '기분 표시를 지웠어요' : `${d.m} 기분을 달력에 기록했어요`);
};
document.addEventListener('keydown', e => { if (e.target.id === 'gi' && e.key === 'Enter') A.gadd(); });

/* 4. 반복 일정 */
const rerr = m => {
  if (!R) return;
  R.msg = m;
  const e = $('r-m');
  if (e) { e.textContent = m; e.style.color = 'var(--rd)'; e.scrollIntoView({ block: 'center' }); }
  toast(m);
};
const rdays = r => r.kind === 'every' ? r.every + '일마다' : (r.days.length === 7 ? '매일' : r.days.map(i => WD[i]).join('·'));

let RPO = true;
function repListHTML(){
  const rs = S.reps.filter(r => repOn(r, sel)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  if (!rs.length) return '';
  const rows = rs.map(r => {
    const dn = !!S.rdone[sel + '|' + r.id];
    return `<div class="r"><button class="ck${dn?' dn':''}" role="checkbox" aria-checked="${dn}" aria-label="완료 표시" data-a="rtg" data-id="${r.id}"></button><button class="rb" data-a="redit" data-id="${r.id}"><span class="mu tm">${fmtTime(r.time)}</span><span class="ti${dn?' dd':''}">${esc(r.title)}</span><span class="mu" style="display:inline-flex;align-items:center;gap:4px">${r.lockScreen?(typeof ICO!=='undefined'?ICO.lock:'🔒'):''}${r.detail?'내용 ':''}${r.alarm!==null&&r.alarm!==undefined?'⏰ ':''}${rdays(r)}</span></button></div>`;
  }).join('');
  return `<div class="rpn"><button class="rph" data-a="rptog" aria-expanded="${RPO}"><span>↻ 반복 일정 ${rs.length}</span><span class="mu">${RPO?'접기':'펼치기'}</span></button>${RPO?`<div class="rpl">${rows}</div>`:''}</div>`;
}
A.rptog = () => { RPO = !RPO; render(); };

function drawRep(){
  if (!SH || !R) return;
  const L = R.mode === 'list';
  SH.innerHTML = `<div class="ov" data-a="ovx"><div class="sh" role="dialog" aria-modal="true" aria-label="반복 일정">` + (L ?
    (S.reps.map(r => `<div class="r"><button type="button" class="rb" data-a="redit" data-id="${r.id}"><span class="mu tm">${fmtTime(r.time)}</span><span class="ti">${esc(r.title)}</span><span class="mu" style="display:inline-flex;align-items:center;gap:4px">${r.lockScreen?(typeof ICO!=='undefined'?ICO.lock:'🔒'):''}${r.detail?'내용 ':''}${r.alarm!==null&&r.alarm!==undefined?'⏰ ':''}${rdays(r)}</span></button><button type="button" class="rd" data-a="rdel" data-id="${r.id}">삭제</button></div>`).join('') || '<p class="mu">아직 반복 일정이 없어요.</p>') + `<p class="mu" style="font-size:12px;margin:8px 0 14px">반복 일정은 일정 화면 아래에 날짜별로 표시됩니다. 목록을 누르면 바로 수정/삭제할 수 있어요.</p><div class="rw"><button type="button" class="ch on" data-a="rnew">＋ 새 반복 추가</button></div>`
    : `<label class="mu" for="r-t">내용</label><input id="r-t" class="in" value="${esc(R.title)}" placeholder="반복할 일정 제목 (예: 독서, 운동)">`
    + `<label class="mu" for="r-x">시간 (비우면 종일)</label><input id="r-x" class="in" value="${R.time?fmtTime(R.time):''}" placeholder="예: 7:30, 오후 7시 30분"><p class="mu" id="r-m" style="margin:0 0 8px">${R.msg||''}</p>`
    + `<label class="mu" for="r-l">알람</label><select id="r-l" class="in"${R.time?'':' disabled'}>${ALARMS.map(([v, l]) => `<option value="${v===null?'':v}"${R.alarm===v?' selected':''}>${l}</option>`).join('')}</select><p class="mu" style="margin:4px 0 8px">반복 일정 당일 설정한 시간에 소리와 알림창으로 알려드려요.</p>`
    + `<div class="rw" style="margin-bottom:6px"><button type="button" class="ch${R.kind==='wd'?' on':''}" data-a="rkind" data-v="wd">요일마다</button><button type="button" class="ch${R.kind==='every'?' on':''}" data-a="rkind" data-v="every">며칠마다</button></div>`
    + (R.kind === 'wd' ? `<div class="rw" style="flex-wrap:wrap;gap:6px;margin:8px 0 12px">${[0,1,2,3,4,5,6].map(i => `<button type="button" class="ch${(R.days||[]).map(Number).includes(i)?' on':''}" data-a="rday" data-d="${i}" style="min-width:38px;padding:0 10px">${WD[i]}</button>`).join('')}</div>` : `<label class="mu" for="r-n">몇 일에 한 번</label><input id="r-n" class="in" type="number" min="1" max="365" value="${R.every}">`)
    + `<label class="mu" for="r-s">시작일</label><input id="r-s" class="in" type="date" value="${R.start}"><label class="mu" for="r-d">자세히 쓰기 (선택)</label><textarea id="r-d" class="in" rows="3" placeholder="내용이 있다면 적어보세요">${esc(R.detail||'')}</textarea>`
    + `<div class="set-row" style="margin:4px 0 6px;padding:8px 12px;border:1px solid var(--bd);border-radius:12px;background:var(--bg)"><div style="padding-right:8px"><div style="font-size:13.5px;font-weight:500">${typeof ICO!=='undefined'?ICO.lock:''} 잠금화면에 표시</div><div class="mu" style="font-size:11.5px">해당 반복 요일/날짜에 잠금화면에 띄워요</div></div><button type="button" id="rep-lock-btn" class="ch${R.lockScreen?' on':''}" data-a="rlocktog" style="min-height:34px;padding:0 14px;flex:none">${R.lockScreen?'표시함':'안 함'}</button></div>`
    + `<div class="rw" style="margin-top:14px;align-items:center"><button type="button" class="ch" data-a="rback">목록</button>${R.id ? `<button type="button" class="ch" style="color:var(--no);border-color:color-mix(in srgb,var(--no) 40%,var(--bd))" data-a="rdelcur" data-id="${R.id}">반복 삭제</button>` : ''}<button type="button" class="ch on" style="margin-left:auto" data-a="rsave">저장</button></div>`) + `</div></div>`;
}

A.rp = () => { if (typeof closeKindPopups === 'function') closeKindPopups(null); R = { mode: 'list' }; drawRep(); };
A.rnew = () => { R = { mode: 'edit', id: null, title: '', time: null, alarm: null, kind: 'wd', days: [0, 1, 2, 3, 4, 5, 6], every: 2, start: ymd(new Date()), detail: '', lockScreen: false, msg: '' }; drawRep(); };
A.redit = d => {
  const r = S.reps.find(x => String(x.id) === String(d.id));
  if (!r) return;
  R = {
    mode: 'edit',
    id: r.id,
    title: r.title || '',
    time: r.time,
    alarm: r.alarm !== undefined ? r.alarm : null,
    kind: r.kind || 'wd',
    days: Array.isArray(r.days) ? r.days.map(Number) : [0, 1, 2, 3, 4, 5, 6],
    every: r.every || 2,
    start: r.start || ymd(new Date()),
    detail: r.detail || '',
    lockScreen: !!r.lockScreen,
    msg: ''
  };
  drawRep();
};
A.rlocktog = () => {
  if (!R) return;
  R.lockScreen = !R.lockScreen;
  const btn = document.getElementById('rep-lock-btn');
  if (btn) {
    btn.classList[R.lockScreen ? 'add' : 'remove']('on');
    btn.textContent = R.lockScreen ? '표시함' : '안 함';
  }
};
A.rdel = d => {
  const targetId = d.id;
  if (!targetId) return;
  S.reps = S.reps.filter(x => String(x.id) !== String(targetId));
  save();
  drawRep();
  render();
  toast('반복 일정을 삭제했어요');
};
A.rdelcur = d => {
  const targetId = (d && d.id) || (R && R.id);
  if (!targetId) return;
  if (!confirm('이 반복 일정을 삭제하시겠습니까?')) return;
  S.reps = S.reps.filter(x => String(x.id) !== String(targetId));
  R = null;
  save();
  closeSheet();
  render();
  toast('반복 일정을 삭제했어요');
};
A.rkind = d => {
  if (!R) return;
  const tEl = $('r-t'); if (tEl) R.title = tEl.value;
  const xEl = $('r-x'); if (xEl) {
    const v = xEl.value.trim();
    R.time = v ? parseTime(v) : null;
  }
  const nEl = $('r-n'); if (nEl) R.every = Math.floor(+nEl.value);
  const sEl = $('r-s'); if (sEl) R.start = sEl.value;
  const dEl = $('r-d'); if (dEl) R.detail = dEl.value;
  const lEl = $('r-l'); if (lEl) R.alarm = lEl.value === '' ? null : +lEl.value;
  R.kind = d.v;
  drawRep();
};
A.rday = d => {
  if (!R) return;
  const tEl = $('r-t'); if (tEl) R.title = tEl.value;
  const xEl = $('r-x'); if (xEl) {
    const v = xEl.value.trim();
    R.time = v ? parseTime(v) : null;
  }
  const nEl = $('r-n'); if (nEl) R.every = Math.floor(+nEl.value);
  const sEl = $('r-s'); if (sEl) R.start = sEl.value;
  const dEl = $('r-d'); if (dEl) R.detail = dEl.value;
  const lEl = $('r-l'); if (lEl) R.alarm = lEl.value === '' ? null : +lEl.value;

  if (!Array.isArray(R.days)) R.days = [];
  R.days = R.days.map(Number);
  const i = Number(d.d);
  const k = R.days.indexOf(i);
  if (k < 0) {
    R.days.push(i);
  } else {
    R.days.splice(k, 1);
  }
  R.days.sort((a, b) => a - b);

  const btn = SH ? SH.querySelector(`[data-a="rday"][data-d="${i}"]`) : null;
  if (btn) {
    if (R.days.includes(i)) {
      btn.classList.add('on');
    } else {
      btn.classList.remove('on');
    }
  } else {
    drawRep();
  }
};
A.rback = () => { R = { mode: 'list' }; drawRep(); };
A.rtg = d => { const k = sel + '|' + d.id; S.rdone[k] ? delete S.rdone[k] : S.rdone[k] = 1; save(); render(); };
A.rsave = () => {
  if (!R) return;
  const g = id => { const e = $(id); return e ? e.value : null; };
  const tVal = g('r-t'); if (tVal !== null) R.title = tVal;
  const dVal = g('r-d'); if (dVal !== null) R.detail = dVal;
  const x = g('r-x');
  if (x !== null) {
    const v = x.trim(), p = v ? parseTime(v) : null;
    if (!v) R.time = null;
    else if (p) R.time = p;
    else { rerr('시간을 이해하지 못했어요. 예: 7:30, 오후 7시 30분'); return; }
  }
  const alEl = $('r-l');
  if (alEl) R.alarm = alEl.value === '' ? null : +alEl.value;
  if (!R.time) R.alarm = null;
  if (g('r-n') !== null) R.every = Math.floor(+g('r-n'));
  if (g('r-s')) R.start = g('r-s');
  const bad = !R.title.trim() ? '내용을 적어 주세요.' : R.kind === 'wd' && (!R.days || !R.days.length) ? '요일을 하나 이상 골라 주세요.' : R.kind === 'every' && !(R.every >= 1) ? '1 이상의 숫자를 적어 주세요.' : !R.start ? '시작일을 골라 주세요.' : '';
  if (bad) { rerr(bad); return; }
  if (R.alarm !== null || R.lockScreen) {
    if (typeof requestAlarmPermission === 'function') requestAlarmPermission();
    else if ("Notification" in window && Notification.permission === 'default') Notification.requestPermission();
  }
  if (R.lockScreen && S.cfg && S.cfg.lockScreenShow === false) {
    S.cfg.lockScreenShow = true;
  }
  const o = { title: R.title.trim(), time: R.time, alarm: R.alarm, kind: R.kind, days: [...(R.days||[])].map(Number).sort((a,b)=>a-b), every: R.every, start: R.start, detail: R.detail, lockScreen: !!R.lockScreen };
  if (R.id) {
    const existing = S.reps.find(x => String(x.id) === String(R.id));
    if (existing) Object.assign(existing, o);
  } else {
    S.reps.push(Object.assign({ id: uid() }, o));
  }
  R = null;
  save(); closeSheet(); render(); toast('반복 일정을 저장했어요');
};
A.tpl = d => {
  const r = S.reps.find(x => x.id === d.id);
  if (!r || !T) return;
  T.title = r.title; T.time = r.time; T.alarm = r.alarm !== undefined ? r.alarm : null; T.detail = r.detail || T.detail;
  drawSheet();
};

if (SH) {
  SH.addEventListener('change', e => {
    if (!R) return;
    const i = e.target.id;
    if (i === 'r-x') {
      const v = e.target.value.trim(), p = v ? parseTime(v) : null;
      if (!v) { R.time = null; R.alarm = null; const m = $('r-m'); if (m) m.textContent = ''; const el = $('r-l'); if (el) { el.disabled = true; el.value = ''; } }
      else if (p) { R.time = p; const m = $('r-m'); if (m) m.textContent = ''; const el = $('r-l'); if (el) el.disabled = false; }
      else { const m = $('r-m'); if (m) m.textContent = '시간을 이해하지 못했어요. 예: 7:30, 오후 7시 30분'; }
    } else if (i === 'r-l') { R.alarm = e.target.value === '' ? null : +e.target.value; }
  });
  SH.addEventListener('input', e => {
    if (!R) return;
    const i = e.target.id;
    if (i === 'r-t') R.title = e.target.value;
    if (i === 'r-d') R.detail = e.target.value;
    if (i === 'r-n') R.every = Math.floor(+e.target.value);
    if (i === 'r-s') R.start = e.target.value;
  });
}

/* 5. 달력 통합 검색 (일기 제목·내용 & 일정 + 기간 필터) */
let SRCH = false, SRCH_Q = '', SRCH_TAB = 'all', SRCH_PER = 'all', SRCH_PER_OPEN = false, SRCH_FROM = '', SRCH_TO = '', SRCH_PHOTO = false;

function getSearchDateRange(){
  const now = new Date();
  const td = ymd(now);
  if (SRCH_PER === 'day') return { from: td, to: td };
  if (SRCH_PER === 'week') {
    const d = new Date(now);
    const s = new Date(d); s.setDate(d.getDate() - d.getDay());
    const e = new Date(s); e.setDate(s.getDate() + 6);
    return { from: ymd(s), to: ymd(e) };
  }
  if (SRCH_PER === 'month') {
    const y = now.getFullYear(), m = now.getMonth();
    return { from: ymd(new Date(y, m, 1)), to: ymd(new Date(y, m + 1, 0)) };
  }
  if (SRCH_PER === 'year') {
    const y = now.getFullYear();
    return { from: `${y}-01-01`, to: `${y}-12-31` };
  }
  if (SRCH_PER === 'custom') {
    return { from: SRCH_FROM || '', to: SRCH_TO || '' };
  }
  return { from: '', to: '' };
}

function inSearchRange(dateStr, range){
  if (!dateStr) return false;
  if (range.from && dateStr < range.from) return false;
  if (range.to && dateStr > range.to) return false;
  return true;
}

function srchHighlight(text, q){
  const raw = String(text || '');
  if (!q) return esc(raw);
  const qLower = q.toLowerCase();
  const rLower = raw.toLowerCase();
  let out = '', pos = 0, idx;
  while ((idx = rLower.indexOf(qLower, pos)) !== -1) {
    out += esc(raw.slice(pos, idx)) + `<mark class="srch-hl">${esc(raw.slice(idx, idx + q.length))}</mark>`;
    pos = idx + q.length;
  }
  return out + esc(raw.slice(pos));
}

function srchSnippet(text, q){
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (!q) return clean.length > 68 ? clean.slice(0, 68) + '…' : clean;
  const idx = clean.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return clean.length > 68 ? clean.slice(0, 68) + '…' : clean;
  const start = Math.max(0, idx - 22);
  const end = Math.min(clean.length, idx + q.length + 46);
  return (start > 0 ? '…' : '') + clean.slice(start, end) + (end < clean.length ? '…' : '');
}

function collectSearchMatches(){
  const q = SRCH_Q.trim();
  const ql = q.toLowerCase();
  const range = getSearchDateRange();
  const hasRange = !!(range.from || range.to);
  const isLocked = !!(S.cfg && S.cfg.lock && (typeof U === 'undefined' || !U));
  const shouldSearch = !!(ql || SRCH_PHOTO);

  const diaries = [];
  if (!isLocked && (shouldSearch || !hasRange)) {
    const keys = Object.keys(S.diary || {}).filter(k => {
      if (typeof hasDiary === 'function') return hasDiary(k);
      const d = S.diary[k];
      return !!(d && ((d.title && d.title.trim()) || (d.text && d.text.trim()) || (d.photos && d.photos.length)));
    }).sort((a, b) => b.localeCompare(a));

    keys.forEach(k => {
      if (hasRange && !inSearchRange(k, range)) return;
      const dy = S.diary[k];
      if (SRCH_PHOTO && !(dy.photos && dy.photos.length > 0)) return;
      const title = dy.title || '';
      const text = dy.text || '';
      const wx = dy.weather || '';
      const dateDot = k.replace(/-/g, '.');
      if (!ql || title.toLowerCase().includes(ql) || text.toLowerCase().includes(ql) || wx.toLowerCase().includes(ql) || k.includes(ql) || dateDot.includes(ql)) {
        diaries.push({ date: k, dy });
      }
    });
  }

  const items = [];
  if (ql) {
    (S.items || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.time || '').localeCompare(b.time || '')).forEach(it => {
      if (hasRange && !inSearchRange(it.date, range)) return;
      const t = it.title || '', d = it.detail || '', dt = it.date || '';
      if (t.toLowerCase().includes(ql) || d.toLowerCase().includes(ql) || dt.includes(ql)) {
        items.push({ kind: 'item', item: it });
      }
    });
    if (!hasRange) {
      (S.reps || []).forEach(r => {
        const t = r.title || '', d = r.detail || '';
        if (t.toLowerCase().includes(ql) || d.toLowerCase().includes(ql)) {
          items.push({ kind: 'rep', rep: r });
        }
      });
    }
  }

  return { diaries, items, isLocked, q, hasRange };
}

function searchTabsAndBodyHTML(){
  const { diaries, items, isLocked, q, hasRange } = collectSearchMatches();
  const showDiary = SRCH_TAB === 'all' || SRCH_TAB === 'diary';
  const showItem = SRCH_TAB === 'all' || SRCH_TAB === 'item';

  const periods = [['all','전체'],['day','일(오늘)'],['week','주(이번 주)'],['month','월(이번 달)'],['year','년(올해)'],['custom','직접 지정']];
  const curPerLabel = (periods.find(p => p[0] === SRCH_PER) || periods[0])[1];
  const periodHtml = `
    <div class="srch-periods">
      <button type="button" class="ch${SRCH_PER!=='all'?' on':''}" data-a="srch_pertog" style="display:inline-flex;align-items:center;gap:4px">${typeof ICO!=='undefined'?ICO.dday:''} 기간: ${curPerLabel} ${SRCH_PER_OPEN?(typeof ICO!=='undefined'?ICO.chevU:'▲'):(typeof ICO!=='undefined'?ICO.chevD:'▼')}</button>
      <button type="button" class="ch${SRCH_PHOTO?' on':''}" data-a="srch_pho" style="display:inline-flex;align-items:center;gap:4px" title="사진이 첨부된 일기만 보기">${typeof ICO!=='undefined'?ICO.camera:''} 사진만</button>
    </div>
    ${SRCH_PER_OPEN ? `
      <div class="srch-periods" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:8px">
        ${periods.map(([v, l]) => `<button type="button" class="ch${SRCH_PER===v?' on':''}" data-a="srch_per" data-p="${v}">${l}</button>`).join('')}
      </div>
    ` : ''}
    ${SRCH_PER === 'custom' ? `
      <div class="srch-date-range">
        <input id="srch-from" class="in" type="date" value="${esc(SRCH_FROM)}" aria-label="시작일">
        <span class="mu">~</span>
        <input id="srch-to" class="in" type="date" value="${esc(SRCH_TO)}" aria-label="종료일">
      </div>
    ` : ''}
  `;

  const tabsHtml = periodHtml + `
    <div class="srch-tabs">
      <button type="button" class="ch${SRCH_TAB==='all'?' on':''}" data-a="srch_tab" data-t="all">전체 (${(isLocked ? 0 : diaries.length) + items.length})</button>
      <button type="button" class="ch${SRCH_TAB==='diary'?' on':''}" data-a="srch_tab" data-t="diary">일기 (${isLocked ? '잠금' : diaries.length})</button>
      <button type="button" class="ch${SRCH_TAB==='item'?' on':''}" data-a="srch_tab" data-t="item">일정 (${items.length})</button>
    </div>
  `;

  let bodyHtml = '';
  if (showDiary && isLocked) {
    bodyHtml += `
      <div class="srch-lock-box">
        <div style="font-size:13px;font-weight:600;margin-bottom:4px">🔒 일기장이 잠겨 있어요</div>
        <p class="mu" style="font-size:12px;margin:0 0 8px">작성한 일기 제목과 내용을 검색하려면 비밀번호를 입력해 주세요.</p>
        <div class="rw" style="gap:6px">
          <input id="srch-pw" class="in" type="password" placeholder="비밀번호" style="margin:0;flex:1" autocomplete="off" aria-label="일기 비밀번호">
          <button type="button" class="ch on" data-a="srch_unlock" style="flex:none">열기</button>
        </div>
        <p id="srch-pwm" class="mu" style="font-size:12px;color:var(--no);margin:4px 0 0"></p>
      </div>
    `;
  }

  if (showDiary && !isLocked) {
    if (!q && !SRCH_PHOTO && hasRange) {
      bodyHtml += `<p class="mu" style="text-align:center;padding:24px 0;font-size:13px">선택한 기간(<b>${curPerLabel}</b>) 내에서 찾을 검색어를 입력해 주세요 🔍</p>`;
    } else {
      const shownDiaries = (q || SRCH_PHOTO) ? diaries : diaries.slice(0, 10);
      if (!q && !SRCH_PHOTO && shownDiaries.length > 0) {
        bodyHtml += `<p class="mu" style="font-size:12px;margin:2px 0 8px">최근 작성한 일기 (${shownDiaries.length}편) · 검색어를 입력하면 전체 일기에서 찾아요</p>`;
      }
      if (shownDiaries.length > 0) {
        bodyHtml += shownDiaries.map(({ date, dy }) => {
          const dObj = dkey(date);
          const dateStr = `${dObj.getFullYear()}.${pad(dObj.getMonth() + 1)}.${pad(dObj.getDate())} (${WD[dObj.getDay()]})`;
          const titleTxt = (dy.title && dy.title.trim()) ? dy.title : '(제목 없음)';
          const snippet = srchSnippet(dy.text || '', q);
          const photoCnt = (dy.photos && dy.photos.length) ? dy.photos.length : 0;
          return `
            <button type="button" class="srch-card" data-a="srch_gody" data-d="${date}">
              <div class="srch-meta">
                <span>${dateStr}${dy.weather ? ' · ' + esc(dy.weather) : ''}${photoCnt ? ' · 📷' + photoCnt : ''}</span>
                <span class="srch-badge">일기</span>
              </div>
              <div class="srch-title">${srchHighlight(titleTxt, q)}</div>
              ${snippet ? `<p class="srch-body">${srchHighlight(snippet, q)}</p>` : ''}
            </button>
          `;
        }).join('');
      } else if (SRCH_TAB === 'diary' || (SRCH_TAB === 'all' && !items.length)) {
        bodyHtml += `<p class="mu" style="text-align:center;padding:24px 0;font-size:13px">${q ? `'${esc(q)}'에 해당하는 일기가 없어요.` : '해당 조건의 일기가 없어요.'}</p>`;
      }
    }
  }

  if (showItem) {
    if (!q) {
      if (SRCH_TAB === 'item') {
        bodyHtml += `<p class="mu" style="text-align:center;padding:24px 0;font-size:13px">일정 제목이나 키워드를 입력해 주세요 🔍</p>`;
      }
    } else if (items.length > 0) {
      bodyHtml += items.map(entry => {
        if (entry.kind === 'rep') {
          const r = entry.rep;
          const snippet = srchSnippet(r.detail || '', q);
          return `
            <button type="button" class="srch-card" data-a="srch_gorep" data-id="${r.id}">
              <div class="srch-meta">
                <span>↻ ${rdays(r)} · ${fmtTime(r.time)}</span>
                <span class="srch-badge item">반복 일정</span>
              </div>
              <div class="srch-title">${srchHighlight(r.title || '', q)}</div>
              ${snippet ? `<p class="srch-body">${srchHighlight(snippet, q)}</p>` : ''}
            </button>
          `;
        }
        const it = entry.item;
        const dObj = dkey(it.date);
        const dateStr = `${dObj.getFullYear()}.${pad(dObj.getMonth() + 1)}.${pad(dObj.getDate())} (${WD[dObj.getDay()]})`;
        const snippet = srchSnippet(it.detail || '', q);
        return `
          <button type="button" class="srch-card" data-a="srch_goitem" data-d="${it.date}">
            <div class="srch-meta">
              <span>${dateStr} · ${fmtTime(it.time)}${it.done ? ' · ✓ 완료' : ''}</span>
              <span class="srch-badge item">일정</span>
            </div>
            <div class="srch-title">${srchHighlight(it.title || '', q)}</div>
            ${snippet ? `<p class="srch-body">${srchHighlight(snippet, q)}</p>` : ''}
          </button>
        `;
      }).join('');
    } else if (SRCH_TAB === 'item') {
      bodyHtml += `<p class="mu" style="text-align:center;padding:24px 0;font-size:13px">'${esc(q)}'에 해당하는 일정이 없어요.</p>`;
    }
  }

  return { tabsHtml, bodyHtml };
}

function updateSearchResults(){
  const tabsWrap = $('srch-tabs-wrap');
  const resWrap = $('srch-results-wrap');
  const clearBtn = $('srch-clear-btn');
  if (clearBtn) clearBtn.style.display = SRCH_Q ? 'inline-flex' : 'none';
  if (!tabsWrap || !resWrap) return;
  const { tabsHtml, bodyHtml } = searchTabsAndBodyHTML();
  tabsWrap.innerHTML = tabsHtml;
  resWrap.innerHTML = bodyHtml;
}

function drawSearch(){
  SRCH = true;
  if (!SH) return;
  const { tabsHtml, bodyHtml } = searchTabsAndBodyHTML();
  SH.innerHTML = `
    <div class="ov" data-a="ovx">
      <div class="sh" role="dialog" aria-modal="true" aria-label="기록 검색">
        <div class="hd">
          <div>
            <p class="mu" style="margin:0">달력 · 일기 · 일정</p>
            <b style="font-size:18px;font-weight:500">내 기록 검색하기 🔍</b>
          </div>
          <button type="button" class="ch" data-a="srch_close" style="min-height:36px;padding:0 12px;font-size:13px">닫기</button>
        </div>
        <div class="srch-bar">
          <span style="display:inline-flex;opacity:.6;color:var(--mu)">${typeof ICO!=='undefined'?ICO.search:'🔍'}</span>
          <input id="srch-in" type="search" value="${esc(SRCH_Q)}" placeholder="제목, 일기 내용, 일정 키워드를 입력하세요" aria-label="검색어 입력" autocomplete="off">
          <button type="button" id="srch-clear-btn" class="tx" data-a="srch_clear" style="display:${SRCH_Q?'inline-flex':'none'};align-items:center;min-height:34px;font-size:12px">지우기</button>
        </div>
        <div id="srch-tabs-wrap">${tabsHtml}</div>
        <div id="srch-results-wrap" class="srch-results">${bodyHtml}</div>
      </div>
    </div>
  `;
  const inp = $('srch-in');
  if (inp) {
    setTimeout(() => { try { inp.focus(); } catch(e) {} }, 40);
  }
}

A.calsrch = () => {
  SRCH = true;
  SRCH_TAB = 'all';
  try { history.pushState({ modal: 'search' }, ''); } catch (e) {}
  drawSearch();
};
A.srch_close = () => { SRCH = false; closeSheet(); };
A.srch_tab = d => { SRCH_TAB = d.t || 'all'; updateSearchResults(); };
A.srch_pertog = () => { SRCH_PER_OPEN = !SRCH_PER_OPEN; updateSearchResults(); };
A.srch_per = d => {
  SRCH_PER = d.p || 'all';
  SRCH_PER_OPEN = false;
  if (SRCH_PER === 'custom' && !SRCH_FROM && !SRCH_TO) {
    const td = ymd(new Date());
    SRCH_FROM = td.slice(0, 8) + '01';
    SRCH_TO = td;
  }
  updateSearchResults();
};
A.srch_pho = () => { SRCH_PHOTO = !SRCH_PHOTO; updateSearchResults(); };
A.srch_clear = () => {
  SRCH_Q = '';
  const inp = $('srch-in');
  if (inp) { inp.value = ''; inp.focus(); }
  updateSearchResults();
};
A.srch_gody = d => {
  if (!d || !d.d) return;
  SRCH = false;
  closeSheet();
  if (typeof EDITING_DAY !== 'undefined') EDITING_DAY = null;
  setSel(d.d);
  A.tab({ t: '기록' });
  toast(`[${d.d}] 일기로 이동했어요 📖`);
};
A.srch_goitem = d => {
  if (!d || !d.d) return;
  SRCH = false;
  closeSheet();
  const dt = dkey(d.d);
  cm = { y: dt.getFullYear(), m: dt.getMonth() };
  setSel(d.d);
  DY = true;
  render();
};
A.srch_gorep = d => {
  if (!d || !d.id) return;
  SRCH = false;
  A.redit({ id: d.id });
};
A.srch_unlock = async () => {
  const pwEl = $('srch-pw'), msgEl = $('srch-pwm');
  if (!pwEl) return;
  const p = pwEl.value;
  if (S.cfg.pw) {
    if (await hash(p) === S.cfg.pw) {
      if (typeof U !== 'undefined') U = true;
      updateSearchResults();
      toast('일기장 잠금이 해제되었어요 🔓');
    } else if (msgEl) {
      msgEl.textContent = '비밀번호가 달라요.';
    }
  } else {
    if (typeof U !== 'undefined') U = true;
    updateSearchResults();
  }
};

if (SH) {
  SH.addEventListener('change', e => {
    if (!e.target) return;
    if (e.target.id === 'srch-from') { SRCH_FROM = e.target.value; updateSearchResults(); }
    else if (e.target.id === 'srch-to') { SRCH_TO = e.target.value; updateSearchResults(); }
  });
  SH.addEventListener('input', e => {
    if (e.target && e.target.id === 'srch-in') {
      SRCH_Q = e.target.value;
      updateSearchResults();
    }
  });
  SH.addEventListener('keydown', e => {
    if (e.target && e.target.id === 'srch-pw' && e.key === 'Enter') {
      e.preventDefault();
      A.srch_unlock();
    }
  });
}

/* 6. 디데이(D-Day) 관리 모달 */
function drawDdays(defaultDate){
  if (!SH) return;
  const list = (S.ddays || []).map(d => {
    const info = typeof ddayInfo === 'function' ? ddayInfo(d) : { label: '', diff: 0 };
    return `<div class="r"><div class="rb" style="cursor:default"><span class="dday-pill" style="flex:none">${info ? info.label : ''}</span><span class="ti">${esc(d.title)}</span><span class="mu" style="font-size:12px">${d.date}${d.repeatYear ? ' · 매년' : ''}</span></div><button type="button" class="rd" data-a="dday_del" data-id="${d.id}">삭제</button></div>`;
  }).join('') || '<p class="mu" style="margin:8px 0 12px">등록된 디데이가 없어요. 여행, 기념일, 시험 등을 등록해 보세요!</p>';

  const initDate = defaultDate || sel || ymd(new Date());
  SH.innerHTML = `<div class="ov" data-a="ovx"><div class="sh" role="dialog" aria-modal="true" aria-label="디데이 관리">
    <div class="hd"><div><p class="mu" style="margin:0">일정 · 위젯 연동</p><b style="font-size:18px;font-weight:500">⏳ 디데이(D-Day) 관리</b></div><button type="button" class="ch" data-a="dyc" style="min-height:36px;padding:0 12px;font-size:13px">닫기</button></div>
    <div style="max-height:32vh;overflow:auto;margin:8px 0 12px">${list}</div>
    <div style="border-top:1px solid var(--ln);padding-top:10px">
      <input id="dd-title" class="in" placeholder="디데이 제목 (예: 제주도 여행, 생일)" aria-label="디데이 제목">
      <div class="rw" style="align-items:center;margin:4px 0 10px">
        <input id="dd-date" class="in" type="date" value="${esc(initDate)}" style="margin:0;flex:1" aria-label="디데이 날짜">
        <label class="mu" style="display:flex;align-items:center;gap:4px;font-size:12px;flex:none;cursor:pointer"><input id="dd-rep" type="checkbox"> 매년 반복</label>
      </div>
      <button type="button" class="ch on" style="width:100%" data-a="dday_add">＋ 디데이 추가</button>
    </div>
  </div></div>`;
}

A.dday_open = () => {
  try { history.pushState({ modal: 'dday' }, ''); } catch (e) {}
  drawDdays();
};
A.dday_quick = () => {
  DY = false;
  try { history.pushState({ modal: 'dday' }, ''); } catch (e) {}
  drawDdays(sel);
};
A.dday_add = () => {
  const t = ($('dd-title')?.value || '').trim();
  const dt = $('dd-date')?.value || '';
  const rep = !!($('dd-rep')?.checked);
  if (!t) { toast('디데이 제목을 적어 주세요'); return; }
  if (!dt) { toast('날짜를 골라 주세요'); return; }
  if (!Array.isArray(S.ddays)) S.ddays = [];
  S.ddays.push({ id: uid(), title: t, date: dt, repeatYear: rep });
  save();
  drawDdays(dt);
  render();
  toast('디데이를 추가했어요 ⏳');
};
A.dday_del = d => {
  S.ddays = (S.ddays || []).filter(x => x.id !== d.id);
  save();
  drawDdays();
  render();
  toast('디데이를 삭제했어요');
};
