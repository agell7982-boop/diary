/* js/settings.js - [설정] 탭, 테마·글꼴·알람소리·백업 */
/* settings.js: 설정 탭 (실시간 미리보기 & 최종 저장 방식) */
const D0=[250,248,244],DEF={bg:D0,bg2:[236,232,224],tx:[43,42,39]};
const PAL=['#ffffff','#faf8f4','#f1ece3','#e8e4dc','#cfcac0','#8a857c','#4a4640','#2b2a27','#111111','#fde2e4','#fad2e1','#e2ece9','#bee1e6','#dfe7fd','#cddafd','#fff1e6','#fdf2b3','#e9f5db','#cfe1b9','#b7d3a8','#9fc5a0','#f4a6a6','#e57373','#d9534f','#f6b26b','#e0944a','#f1c232','#76a5af','#6fa8dc','#4a7bd0','#8e7cc3','#c27ba0'];
const GRAD_PRESETS=[
  {name:'🌿 아이콘 시그니처',bg:[242,250,244],bg2:[222,240,253],tx:[38,48,46]},
  {name:'온화한 베이지',bg:[250,248,244],bg2:[236,230,218],tx:[43,42,39]},
  {name:'노을빛 코랄',bg:[254,242,238],bg2:[253,226,218],tx:[58,40,36]},
  {name:'새벽 소프트블루',bg:[242,246,252],bg2:[220,233,248],tx:[35,46,58]},
  {name:'라벤더 미스트',bg:[247,243,250],bg2:[232,222,244],tx:[48,38,56]},
  {name:'모던 미드나잇',bg:[28,30,34],bg2:[18,20,24],tx:[240,242,245]}
];

let TEMP_CFG=null, TEMP_LOCK=null, TEMP_SND=null, TEMP_VOL=null, COLOR_DETAIL_OPEN=false, PW_BOX_OPEN=false, EMAIL_LOGIN_OPEN=false, ALARM_GUIDE_OPEN=false;
let NATIVE_ALARM_STATUS={checked:false, canScheduleExactAlarms:true, ignoringBatteryOptimizations:true, notificationsEnabled:true, alarmStreamVolume:1};
function refreshNativeAlarmStatus(){
  const da=typeof getDiaryAlarmPlugin==='function'?getDiaryAlarmPlugin():null;
  if(!da)return;
  da.getNativeStatus().then(st=>{
    if(st){
      NATIVE_ALARM_STATUS=Object.assign({checked:true},st);
      if(typeof tab!=='undefined'&&tab==='설정'&&typeof render==='function')render();
    }
  }).catch(()=>{});
}
let SET_SEC_OPEN={account:false,theme:false,lockscreen:false,alarm:false,font:false,lock:false};
const SOUND_NAMES={chime:'맑은 차임 (기본)',beep:'디지털 시계 비프',bell:'부드러운 종소리',marimba:'경쾌한 마림바',custom:'내 음원 파일'};
const APP_CURRENT_VERSION = '3.3.0';
const LOCK_COLOR_PRESETS = [
  { id: 'theme', name: '화면 테마 연동' },
  { id: '#2E7D5B', name: '초록' },
  { id: '#D64545', name: '빨강' },
  { id: '#D49B00', name: '노랑' },
  { id: '#46688F', name: '블루' },
  { id: '#7B61B8', name: '보라' },
  { id: '#2B2A27', name: '차콜' }
];
const LOCK_SHAPES = [
  ['circle', '● 동그라미'],
  ['rounded', '■ 둥근 네모'],
  ['note', '📝 메모 카드']
];
const LOCK_FILTERS = [
  ['selected', '일정에서 [잠금화면에 표시] 선택한 글만'],
  ['all', '오늘 일정·메모 전체 표시'],
  ['memo_thought', '오늘 메모·생각만 표시'],
  ['event', '오늘 일정만 표시']
];
const LOCK_CONTENTS = [
  ['title_detail', '제목 + 내용 미리보기'],
  ['title', '제목만 깔끔히'],
  ['title_time', '시간 + 제목']
];
function themePick(cfg){
  return {
    bg: cfg && Array.isArray(cfg.bg) ? [...cfg.bg] : null,
    bg2: cfg && Array.isArray(cfg.bg2) ? [...cfg.bg2] : null,
    tx: cfg && Array.isArray(cfg.tx) ? [...cfg.tx] : null,
    grad: !!(cfg && cfg.grad)
  };
}
function lockPick(cfg){
  const c = cfg || {};
  return {
    lockScreenShow: c.lockScreenShow !== false,
    lockScreenFilter: c.lockScreenFilter || 'selected',
    lockScreenColor: c.lockScreenColor || 'theme',
    lockScreenShape: c.lockScreenShape || 'circle',
    lockScreenContent: c.lockScreenContent || 'title_detail',
    lockScreenHideDone: c.lockScreenHideDone !== false
  };
}
let UPDATE_STATUS = {
  checked: false,
  hasUpdate: false,
  latestVersion: APP_CURRENT_VERSION,
  buildDate: '2026-12-03',
  notes: '',
  apkUrl: 'https://github.com/agell7982-boop/diary/raw/main/diary-debug.apk',
  apkShortUrl: 'https://is.gd/mydiaryapk',
  checking: false
};

function normalizeTimeInput(str){
  if(!str)return '08:30';
  let s=String(str).trim().replace(/\s+/g,'');
  if(s.includes(':')){
    const parts=s.split(':');
    if(parts.length>=2){
      const h=parseInt(parts[0],10);
      const m=parseInt(parts[1],10);
      if(!isNaN(h)&&!isNaN(m)&&h>=0&&h<=23&&m>=0&&m<=59){
        return pad(h)+':'+pad(m);
      }
    }
    return null;
  }
  if(/^\d{1,4}$/.test(s)){
    if(s.length<=2){
      const h=parseInt(s,10);
      if(h>=0&&h<=23)return pad(h)+':00';
    }else if(s.length===3){
      const h=parseInt(s.slice(0,1),10);
      const m=parseInt(s.slice(1),10);
      if(h>=0&&h<=23&&m>=0&&m<=59)return pad(h)+':'+pad(m);
    }else if(s.length===4){
      const h=parseInt(s.slice(0,2),10);
      const m=parseInt(s.slice(2),10);
      if(h>=0&&h<=23&&m>=0&&m<=59)return pad(h)+':'+pad(m);
    }
  }
  return null;
}

function isNewerVersion(remote,local){
  if(!remote||!local)return false;
  const r=String(remote).replace(/[^0-9.]/g,'').split('.').map(n=>parseInt(n,10)||0);
  const l=String(local).replace(/[^0-9.]/g,'').split('.').map(n=>parseInt(n,10)||0);
  for(let i=0;i<Math.max(r.length,l.length);i++){
    const rv=r[i]||0,lv=l[i]||0;
    if(rv>lv)return true;
    if(rv<lv)return false;
  }
  return false;
}

const GITHUB_VERSION_URL = 'https://raw.githubusercontent.com/agell7982-boop/diary/main/version.json';
const GITHUB_APK_URL = 'https://github.com/agell7982-boop/diary/raw/main/diary-debug.apk';
const SHORT_APK_URL = 'https://is.gd/mydiaryapk';

function showUpdateModal(ver, notes, isCurrent=false){
  const exist=document.getElementById('update-modal');
  if(exist)exist.remove();

  const div=document.createElement('div');
  div.id='update-modal';
  div.className='ov';
  div.style.zIndex='99999';
  div.innerHTML=`
    <div class="sh" style="text-align:center;padding:24px 20px" role="dialog" aria-modal="true">
      <div style="font-size:44px;margin:0 auto 10px;line-height:1">🚀</div>
      <b style="font-size:18px;display:block;margin-bottom:4px;color:var(--tx)">
        ${isCurrent ? '현재 최신 버전을 사용 중입니다' : '새로운 업데이트가 있습니다!'}
      </b>
      <p class="mu" style="font-size:13px;margin:4px 0 12px">
        버전: <b>v${esc(ver)}</b> ${isCurrent ? '(최신 상태)' : `(현재 설치: v${APP_CURRENT_VERSION})`}
      </p>
      <div style="background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:12px 14px;font-size:13px;line-height:1.55;text-align:left;margin-bottom:16px;white-space:pre-wrap;color:var(--tx)">
        ${esc(notes || '새로운 기능과 안정화 패치가 준비되어 있습니다.')}${isNativeApp() ? '\n\n💡 [지금 자동 업데이트]를 누르면 앱 안에서 바로 다운로드한 뒤 파일을 찾을 필요 없이 설치 확인 창이 자동으로 열립니다.' : ''}
      </div>
      <div class="rw" style="gap:8px">
        <button id="btn-upd-apply" class="ch pr update-btn-highlight" style="flex:1" data-a="applyupdate">
          ${isCurrent ? (isNativeApp() ? '최신 버전 다시 설치 📥' : '최신 버전 새로고침 🔄') : (isNativeApp() ? '지금 자동 업데이트 📥' : '지금 즉시 업데이트 🚀')}
        </button>
        <button id="btn-upd-close" class="ch" data-a="closeupdmodal">닫기</button>
      </div>
    </div>
  `;

  // 직접 이벤트 리스너 바인딩 (이벤트 위임 실패 100% 방지)
  const applyBtn = div.querySelector('#btn-upd-apply');
  if (applyBtn) {
    applyBtn.onclick = (e) => {
      e.stopPropagation();
      A.applyupdate();
    };
  }
  const closeBtn = div.querySelector('#btn-upd-close');
  if (closeBtn) {
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      A.closeupdmodal();
    };
  }
  // 모달 바깥 어두운 배경 터치 시 닫기
  div.onclick = (e) => {
    if (e.target.id === 'update-modal') {
      A.closeupdmodal();
    }
  };

  document.body.appendChild(div);
  try {
    history.pushState({ modal: 'update' }, '');
  } catch(e) {}
}

async function checkForUpdates(manual=false){
  if(UPDATE_STATUS.checking)return;
  UPDATE_STATUS.checking=true;
  if(manual)toast('최신 업데이트를 확인하고 있어요... 🔍');
  render();

  try{
    let data=null;
    try{
      const res=await fetch(GITHUB_VERSION_URL+'?_t='+Date.now(),{cache:'no-store'});
      if(res&&res.ok){
        data=await res.json();
      }
    }catch(e){
      console.warn('GitHub version fetch failed, fallback to local',e);
    }

    if(!data){
      try{
        const localRes=await fetch('./version.json?_t='+Date.now(),{cache:'no-store'});
        if(localRes&&localRes.ok) data=await localRes.json();
      }catch(e){}
    }

    if(data&&data.version){
      UPDATE_STATUS.latestVersion=data.version;
      UPDATE_STATUS.notes=data.releaseNotes||'새로운 기능 및 안정화 패치가 준비되었어요.';
      UPDATE_STATUS.apkUrl=data.apkUrl||GITHUB_APK_URL;
      UPDATE_STATUS.apkShortUrl=data.apkShortUrl||SHORT_APK_URL;
      UPDATE_STATUS.buildDate=data.buildDate||UPDATE_STATUS.buildDate;
      UPDATE_STATUS.hasUpdate=isNewerVersion(data.version,APP_CURRENT_VERSION);
    }

    if('serviceWorker' in navigator&&window.SW_REG){
      window.SW_REG.update().catch(()=>{});
    }

    UPDATE_STATUS.checked=true;
    UPDATE_STATUS.checking=false;
    render();

    // 사용자가 직접 확인 버튼을 눌렀을 때만 모달 팝업을 띄움 (자동 체크 시 강제 팝업 방지)
    if(manual){
      if(UPDATE_STATUS.hasUpdate){
        showUpdateModal(UPDATE_STATUS.latestVersion,UPDATE_STATUS.notes,false);
      }else{
        showUpdateModal(APP_CURRENT_VERSION,'현재 최신 버전을 이용 중입니다.\n필요하신 경우 최신 안드로이드 설치 파일(APK)을 다시 다운로드할 수 있습니다.',true);
      }
    }
  }catch(err){
    UPDATE_STATUS.checking=false;
    if(manual)toast('업데이트 확인 중 인터넷 연결을 확인해 주세요.');
    render();
  }
}

function getActiveCfg(){return TEMP_CFG||S.cfg}
const rgbOf=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hex=c=>'#'+c.map(n=>pad(n.toString(16))).join('');

async function useFont(buf){try{const f=new FontFace('UserFont',buf);await f.load();document.fonts.add(f);document.body.style.fontFamily="'UserFont','Noto Sans KR',system-ui,sans-serif"}catch(e){toast('글꼴을 읽지 못했어요')}}

function applyCfg(customCfg){
  const c=customCfg||getActiveCfg(),r=document.documentElement.style,g=a=>a?'rgb('+a+')':'';
  r.setProperty('--bg',g(c.bg));
  r.setProperty('--tx',g(c.tx));
  document.body.style.background=c.grad&&c.bg2?`linear-gradient(160deg,${g(c.bg||D0)},${g(c.bg2)}) fixed`:g(c.bg||D0);
  document.getElementById('app').style.zoom=(c.fs||15)/15;
}

function updateColorPreview(k,c,box){
  if(!TEMP_CFG)TEMP_CFG=themePick(S.cfg);
  TEMP_CFG[k]=c;
  applyCfg(TEMP_CFG);
  box=box||document.querySelector(`.cp[data-k="${k}"]`);
  if(box){
    box.querySelectorAll('[data-i]').forEach(x=>{if(x!==document.activeElement)x.value=c[+x.dataset.i]});
    box.querySelector('.sw').style.background='rgb('+c+')';
    box.querySelector('.hx').textContent=hex(c);
    const pk=box.querySelector('.pk');if(pk)pk.value=hex(c);
  }
  const sv=document.getElementById('color-save-status');
  if(sv)sv.textContent='🎨 미리보기 중 (저장해야 영구 적용돼요)';
}

function rgbRow(k,label){
  const c=getActiveCfg()[k]||DEF[k];
  return `<div class="cp" data-k="${k}" style="margin:8px 0"><p class="mu" style="margin:0">${label}</p><div class="sw" style="background:rgb(${c})"></div>${['R','G','B'].map((n,i)=>`<label class="mu">${n}<input type="range" class="rg" min="0" max="255" value="${c[i]}" data-k="${k}" data-i="${i}" aria-label="${label} ${n}"><input type="number" class="in rn" min="0" max="255" value="${c[i]}" data-k="${k}" data-i="${i}" aria-label="${label} ${n} 숫자"></label>`).join('')}<div class="pal">${PAL.map(h=>`<button class="pc" style="background:${h}" data-a="pcol" data-k="${k}" data-h="${h}" aria-label="색 ${h}"></button>`).join('')}</div><label class="mu">직접 고르기 <input type="color" class="pk" data-k="${k}" value="${hex(c)}" aria-label="${label} 색 선택"></label><p class="mu hx" style="margin:0">${hex(c)}</p></div>`;
}

function notiStatusText(){
  if(isNativeApp()){
    return S.cfg.bgKeepAlive!==false?'✅ 안드로이드 시스템 알람 켜짐 (화면 꺼짐 100% 보장)':'꺼짐 (화면 꺼짐 시 알람 제한)';
  }
  if(!("Notification" in window))return '⚠️ 현재 브라우저는 백그라운드 푸시 알림 미지원';
  if(Notification.permission==='granted'){
    return S.cfg.bgKeepAlive!==false?'✅ 알림 허용됨 · 백그라운드 유지 켜짐':'꺼짐 (알림 권한은 허용됨)';
  }
  if(Notification.permission==='denied')return '❌ 알림 차단됨 (브라우저 주소창 설정 확인)';
  return '⚠️ 알림 권한 필요 (버튼 터치하여 허용)';
}

function secCardHead(secId, title, summary, badgeText){
  const isOpen=!!SET_SEC_OPEN[secId];
  return `<button class="set-card-toggle" data-a="settog" data-sec="${secId}" aria-expanded="${isOpen}">
    <div style="flex:1;min-width:0;text-align:left">
      <div class="set-card-title">
        <span>${title}</span>
        ${badgeText?`<span class="set-card-badge">${badgeText}</span>`:''}
      </div>
      <div class="set-card-summary">${summary}</div>
    </div>
    <div class="set-card-chevron">${isOpen?(typeof ICO!=='undefined'?ICO.chevU:'▲'):(typeof ICO!=='undefined'?ICO.chevD:'▼')}</div>
  </button>`;
}

function setHTML(){
  if(!TEMP_CFG)TEMP_CFG=themePick(S.cfg);
  if(!TEMP_LOCK)TEMP_LOCK=lockPick(S.cfg);
  const c=getActiveCfg(),has=!!S.cfg.pw;
  const isModified=JSON.stringify(themePick(TEMP_CFG))!==JSON.stringify(themePick(S.cfg));
  const lk=TEMP_LOCK;
  const isLockModified=JSON.stringify(lockPick(TEMP_LOCK))!==JSON.stringify(lockPick(S.cfg));
  const curSound=TEMP_SND||S.cfg.alarmSound||'chime';
  const curVol=TEMP_VOL!==null?TEMP_VOL:(S.cfg.alarmVol!==undefined?S.cfg.alarmVol:80);
  const isVolModified=TEMP_VOL!==null&&TEMP_VOL!==(S.cfg.alarmVol!==undefined?S.cfg.alarmVol:80);
  const isSndModified=(TEMP_SND!==null&&TEMP_SND!==(S.cfg.alarmSound||'chime'))||isVolModified;
  const hasCustomAudio=!!S.cfg.customAudioName;
  const lShow = lk.lockScreenShow !== false;
  const lFilter = lk.lockScreenFilter || 'selected';
  const lColor = lk.lockScreenColor || 'theme';
  const lShape = lk.lockScreenShape || 'circle';
  const lCont = lk.lockScreenContent || 'title_detail';
  const lHideDone = lk.lockScreenHideDone !== false;
  const savedLockShow = S.cfg.lockScreenShow !== false;
  const savedHideDone = S.cfg.lockScreenHideDone !== false;
  const pinnedRawItems = (S.items || []).filter(i => !!i.lockScreen);
  const pinnedRawReps = (S.reps || []).filter(r => !!r.lockScreen);
  const pinnedCnt = pinnedRawItems.filter(i => !savedHideDone || !i.done).length + pinnedRawReps.length;
  const pinnedListHTML = (pinnedRawItems.length || pinnedRawReps.length) ? `
    <div style="margin-top:10px;padding:10px 12px;border-radius:14px;background:var(--bg);border:1px solid var(--bd)">
      <div class="mu" style="font-size:12px;margin-bottom:6px;font-weight:500">잠금화면에 선택된 글 (${pinnedRawItems.length + pinnedRawReps.length}건)</div>
      ${pinnedRawItems.map(i => {
        const kd = typeof kindOf === 'function' ? kindOf(i.kind) : { cls: 'k-ev' };
        const dLbl = i.date ? i.date.slice(5).replace('-', '/') : '';
        return `<div class="set-row" style="padding:6px 0;min-height:36px;gap:8px"><span class="kind-dot ${kd.cls}"></span><span style="flex:1;min-width:0;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${dLbl ? `<span class="mu">${dLbl}</span> ` : ''}${esc(i.title)}${i.done ? ' <span class="mu">(완료)</span>' : ''}</span><button type="button" class="ch" data-a="lswunpin" data-id="${i.id}" style="min-height:28px;font-size:11.5px;padding:0 10px;flex:none">해제</button></div>`;
      }).join('')}
      ${pinnedRawReps.map(r => `<div class="set-row" style="padding:6px 0;min-height:36px;gap:8px"><span class="mu" style="flex:none">↻</span><span style="flex:1;min-width:0;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.title)} <span class="mu">(반복)</span></span><button type="button" class="ch" data-a="lswunpin" data-rep="1" data-id="${r.id}" style="min-height:28px;font-size:11.5px;padding:0 10px;flex:none">해제</button></div>`).join('')}
    </div>
  ` : '';

  return `<div class="hd"><h1>설정</h1></div><div id="ls">

<!-- 앱 상단 프로필 바 -->
<div style="display:flex;align-items:center;gap:14px;margin:12px 0 14px;padding:12px 16px;border-radius:18px;background:var(--sf);border:1px solid var(--bd)">
  <img src="icon-192.png" alt="앱 아이콘" style="width:48px;height:48px;border-radius:12px;flex:none;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.06))">
  <div style="flex:1;min-width:0">
    <input id="sn" style="border:0;outline:0;font-size:16px;font-weight:500;background:none;width:100%;color:var(--tx);padding:0" placeholder="내 이름 쓰기" value="${esc(S.cfg.name||'')}" aria-label="이름">
    <span class="mu" style="font-size:12px">나만의 감성 다이어리</span>
  </div>
</div>

<!-- 새 업데이트 알림 배너 (새 버전 감지 시 상단에 즉시 활성화) -->
${UPDATE_STATUS.hasUpdate ? `
  <div class="update-banner">
    <div style="flex:1;min-width:0">
      <div style="display:flex;align-items:center;gap:6px">
        <span style="font-size:18px">🚀</span>
        <b style="font-size:14px;color:var(--tx)">새로운 버전(v${esc(UPDATE_STATUS.latestVersion)}) 업데이트</b>
      </div>
      <p class="mu" style="font-size:12px;margin:3px 0 0;line-height:1.4">${esc(UPDATE_STATUS.notes||'새로운 기능 및 안정화 패치가 준비되었어요.')}</p>
    </div>
    <button class="ch pr update-btn-highlight" data-a="applyupdate" style="flex:none;white-space:nowrap">${isNativeApp() ? '지금 자동 업데이트' : '지금 자동 업데이트'}</button>
  </div>
` : ''}

<!-- 1. 계정 & 백업 카드 -->
<div class="set-card${SET_SEC_OPEN.account?'':' closed'}">
  ${secCardHead('account', '☁️ 계정 & 백업', 'Firebase 계정 로그인, 클라우드 동기화 및 앱 버전 업데이트', UPDATE_STATUS.hasUpdate ? `<b style="color:var(--ac)">새 버전 v${esc(UPDATE_STATUS.latestVersion)}</b>` : (SYMSG[SY.st]||(SY.user?esc(SY.user.displayName||SY.user.email):'로그인 필요')))}
  ${SET_SEC_OPEN.account ? `
    <div class="set-card-body">
      ${accCardHTML()}

      <!-- 앱 버전 및 자동 업데이트 행 -->
      <div class="set-row" style="margin-top:8px">
        <div>
          <div style="font-size:14px;font-weight:500">앱 버전 및 업데이트</div>
          <div class="mu" style="font-size:12px;margin-top:2px">
            현재 v${APP_CURRENT_VERSION} ${UPDATE_STATUS.hasUpdate ? `· <b style="color:var(--ac)">새 버전 v${esc(UPDATE_STATUS.latestVersion)} 출시!</b>` : '· 최신 상태'}
          </div>
        </div>
        <button class="ch ${UPDATE_STATUS.hasUpdate ? 'on update-btn-highlight' : ''}" data-a="chkupdate" style="white-space:nowrap;flex:none">
          ${UPDATE_STATUS.checking ? '확인 중...' : (UPDATE_STATUS.hasUpdate ? '🚀 새 버전 업데이트' : '버전 확인 & 업데이트')}
        </button>
      </div>
    </div>
  ` : ''}
</div>

<!-- 2. 화면 테마 & 색상 카드 -->
<div class="set-card${SET_SEC_OPEN.theme?'':' closed'}">
  ${secCardHead('theme', '🎨 화면 테마 & 색상', '배경색, 은은한 그라데이션, 다크모드 및 프리셋 테마', c.grad?'그라데이션 ON':'단색 배경')}
  ${SET_SEC_OPEN.theme ? `
    <div class="set-card-body">
      <p class="set-card-desc">원하는 감성 테마를 터치하고 아래 <b>[색상 저장]</b>을 눌러주세요.</p>
      
      <div class="presets">${GRAD_PRESETS.map((p,idx)=>`<button class="pbtn" data-a="preset" data-i="${idx}"><span class="pdot" style="background:linear-gradient(135deg,rgb(${p.bg}),rgb(${p.bg2}))"></span><span>${p.name}</span></button>`).join('')}</div>

      <div class="set-row">
        <span style="font-size:14px">부드러운 그라데이션</span>
        <button class="ch${c.grad?' on':''}" data-a="grad">${c.grad?'켜짐':'꺼짐'}</button>
      </div>

      <button class="set-tog-btn" data-a="colortog">${COLOR_DETAIL_OPEN?'▲ 직접 색상 상세 설정 닫기':'▼ 직접 색상 상세 설정하기 (RGB / 팔레트)'}</button>

      ${COLOR_DETAIL_OPEN ? `
        <div style="margin-top:8px">
          ${rgbRow('bg','배경색')}
          ${c.grad?rgbRow('bg2','그라데이션 끝색'):''}
          ${rgbRow('tx','글자색')}
          <div style="text-align:right;margin:6px 0"><button class="ch" data-a="cfgreset">색상 기본값으로</button></div>
        </div>
      ` : ''}

      <div class="save-bar">
        <div style="flex:1"><span id="color-save-status" class="mu" style="font-size:12px">${isModified?'🎨 미리보기 중 (저장해야 유지돼요)':'현재 색상 적용됨'}</span></div>
        <button class="ch" data-a="cfgcancel">되돌리기</button>
        <button class="ch on" data-a="cfgsave">색상 저장</button>
      </div>
    </div>
  ` : ''}
</div>

<!-- 3. 잠금화면 표시 설정 카드 -->
<div class="set-card${SET_SEC_OPEN.lockscreen?'':' closed'}">
  ${secCardHead('lockscreen', '🔒 잠금화면 표시 설정', '일정·메모에서 선택한 글의 잠금화면 표시, 색깔·모양·완료 글 숨기기', savedLockShow ? `켜짐 · 선택 ${pinnedCnt}건` : '꺼짐')}
  ${SET_SEC_OPEN.lockscreen ? `
    <div class="set-card-body">
      <div class="set-row">
        <div style="padding-right:10px">
          <div style="font-size:14px;font-weight:600">잠금화면에 선택한 글 표시</div>
          <div class="mu" style="font-size:12px;margin-top:2px">일정 작성·수정 시 '잠금화면에 표시'를 켠 글만 잠금화면에 띄워요.</div>
        </div>
        <button class="ch${lShow?' on':''}" data-a="lswtog" style="flex:none;white-space:nowrap">${lShow?'켜짐':'꺼짐'}</button>
      </div>

      ${lShow ? `
        <div style="margin-top:8px;padding:12px;border-radius:14px;background:var(--bg);border:1px solid var(--bd)">
          <label class="mu" for="lsw-filter" style="display:block;font-size:12px;margin-bottom:4px">표시할 대상</label>
          <select id="lsw-filter" class="in" style="min-height:38px;font-size:13px;margin:0 0 10px">
            ${LOCK_FILTERS.map(([v,l])=>`<option value="${v}"${lFilter===v?' selected':''}>${l}</option>`).join('')}
          </select>

          <label class="mu" style="display:block;font-size:12px;margin-bottom:6px">잠금화면 배지·강조 색깔</label>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            ${LOCK_COLOR_PRESETS.map(p => {
              const on = lColor === p.id;
              const dotBg = p.id === 'theme'
                ? `linear-gradient(135deg,${rgbArrToHex(c.bg,'#FAF8F4')},${rgbArrToHex(c.bg2,'#DCE8F5')})`
                : p.id;
              return `<button type="button" class="pc" data-a="lswcol" data-c="${p.id}" title="${p.name}" style="background:${dotBg};${on?'outline:2.5px solid var(--ac);outline-offset:2px;':''}">${p.id==='theme'?'<span style="font-size:11px;font-weight:700;color:var(--tx)">T</span>':''}</button>`;
            }).join('')}
            <span class="mu" style="font-size:12px">${(LOCK_COLOR_PRESETS.find(x=>x.id===lColor)||{}).name||'사용자 색상'}</span>
          </div>

          <label class="mu" for="lsw-shape" style="display:block;font-size:12px;margin-bottom:4px">잠금화면 배지·기호 모양</label>
          <select id="lsw-shape" class="in" style="min-height:38px;font-size:13px;margin:0 0 10px">
            ${LOCK_SHAPES.map(([v,l])=>`<option value="${v}"${lShape===v?' selected':''}>${l}</option>`).join('')}
          </select>

          <label class="mu" for="lsw-content" style="display:block;font-size:12px;margin-bottom:4px">잠금화면 표시 형식</label>
          <select id="lsw-content" class="in" style="min-height:38px;font-size:13px;margin:0 0 8px">
            ${LOCK_CONTENTS.map(([v,l])=>`<option value="${v}"${lCont===v?' selected':''}>${l}</option>`).join('')}
          </select>

          <div class="set-row" style="padding:6px 0 0;min-height:36px">
            <span style="font-size:13px">완료한 글은 잠금화면에서 숨기기</span>
            <button type="button" class="ch${lHideDone?' on':''}" data-a="lswhidedone" style="min-height:32px;font-size:12px;padding:0 12px">${lHideDone?'숨김':'함께 표시'}</button>
          </div>
          <p class="mu" style="font-size:11px;margin:8px 0 0;line-height:1.45">💡 안드로이드 잠금화면 정책상 알림 카드 배경색 자체는 기기 테마를 따르며, 선택한 색깔·모양은 배지 아이콘·강조색·글머리 기호와 홈 위젯에 적용돼요.</p>
        </div>
      ` : `<p class="mu" style="font-size:12px;margin:6px 0 0">꺼짐 상태입니다. 아래 <b>[설정 저장]</b>을 누르면 잠금화면 표시가 완전히 꺼집니다.</p>`}

      ${pinnedListHTML}

      <div class="save-bar">
        <div style="flex:1"><span class="mu" style="font-size:12px">${isLockModified?'🔒 변경됨 (저장해야 적용돼요)':'현재 잠금화면 설정 적용됨'}</span></div>
        <button class="ch" data-a="lswcancel">되돌리기</button>
        <button class="ch on" data-a="lswsave">설정 저장</button>
      </div>
    </div>
  ` : ''}
</div>

<!-- 3. 알람 및 사운드 카드 (통합 백그라운드 & 시스템 알람) -->
<div class="set-card${SET_SEC_OPEN.alarm?'':' closed'}">
  ${secCardHead('alarm', '🔔 알람 및 사운드', '화면 꺼짐 시 알람 유지, 알람 벨소리 선택 및 음량 조절', `${curSound==='custom'&&(S.cfg.customAudioName)?esc(S.cfg.customAudioName):SOUND_NAMES[curSound]||curSound} · ${curVol}%`)}
  ${SET_SEC_OPEN.alarm ? `
    <div class="set-card-body">
      <!-- 통합된 화면 꺼짐 및 백그라운드 알람 스위치 -->
      <div class="set-row">
        <div style="padding-right:10px">
          <div style="font-size:14px;font-weight:500">화면 꺼짐 및 백그라운드 알람 유지</div>
          <div class="mu" style="font-size:12px;margin-top:2px">${notiStatusText()}</div>
          <div class="mu" style="font-size:11px;margin-top:2px;line-height:1.35">
            ${isNativeApp() 
              ? '안드로이드 시스템 알람 엔진으로 앱이 닫히거나 화면이 꺼져도 100% 정시에 울려요.' 
              : ('Notification' in window 
                ? '화면 꺼짐 시 절전 방지 무음 재생 및 정시 푸시 알림으로 소리를 울려요.' 
                : '현재 브라우저는 화면 꺼짐 푸시 알림을 지원하지 않습니다. 100% 정시 알람을 위해 전용 APK 앱 이용을 권장합니다.')}
          </div>
        </div>
        ${!isNativeApp() && !("Notification" in window) ? `
          <a href="https://github.com/agell7982-boop/diary/raw/main/diary-debug.apk" class="ch on" style="text-decoration:none;font-size:12px;padding:6px 10px;white-space:nowrap;flex:none">APK 받기</a>
        ` : `
          <button class="ch${(isNativeApp() ? S.cfg.bgKeepAlive!==false : (('Notification' in window && Notification.permission==='granted') && S.cfg.bgKeepAlive!==false)) ? ' on' : ''}" data-a="bgalmtog" style="flex:none;white-space:nowrap">
            ${(isNativeApp() 
              ? (S.cfg.bgKeepAlive!==false ? '켜짐' : '꺼짐') 
              : (!('Notification' in window) 
                ? '미지원' 
                : (Notification.permission!=='granted' ? '권한 허용 & 켜기' : (S.cfg.bgKeepAlive!==false ? '켜짐' : '꺼짐'))))}
          </button>
        `}
      </div>

      <!-- 알람 소리 선택 및 커스텀 MP3 -->
      <div class="set-col">
        <label class="mu" for="sel-snd" style="display:block;margin-bottom:6px">알람 소리 선택</label>
        <select id="sel-snd" class="in" style="margin:0 0 8px">
          <option value="chime"${curSound==='chime'?' selected':''}>맑은 차임 (기본)</option>
          <option value="beep"${curSound==='beep'?' selected':''}>디지털 시계 비프</option>
          <option value="bell"${curSound==='bell'?' selected':''}>부드러운 종소리</option>
          <option value="marimba"${curSound==='marimba'?' selected':''}>경쾌한 마림바</option>
          <option value="custom"${curSound==='custom'?' selected':''}${hasCustomAudio?'':' disabled'}>내 음원 파일 ${hasCustomAudio?'('+esc(S.cfg.customAudioName)+')':'(파일 등록 필요)'}</option>
        </select>
        <div class="rw" style="margin:4px 0">
          <button class="ch${isPreviewPlaying?' on':''}" data-a="testsnd">${isPreviewPlaying?'⏹️ 재생 정지':'소리 미리듣기 🔔'}</button>
          <button class="ch on" data-a="audp">내 음원(mp3) 첨부</button>
          ${hasCustomAudio?'<button class="ch" data-a="audx">음원 삭제</button>':''}
        </div>
        <p class="mu" style="font-size:12px;margin:6px 0 10px">내 폰에 있는 mp3 음악 파일을 알람음으로 등록할 수 있어요.</p>

        <!-- 알람 음량 조절 슬라이더 -->
        <div style="background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:10px 14px;margin:8px 0 10px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <span style="font-size:13px;font-weight:500">${curVol===0?'🔇 음소거':curVol<40?'🔈 알람 음량 (작게)':curVol<75?'🔉 알람 음량 (중간)':'🔊 알람 음량 (크게)'}</span>
            <b id="vol-val" style="font-size:13px;color:var(--ac)">${curVol}%</b>
          </div>
          <input id="alm-vol" type="range" min="0" max="100" step="5" value="${curVol}" style="width:100%" aria-label="알람 음량">
        </div>

        <div class="save-bar" style="margin:10px 0 4px">
          <div style="flex:1">
            <span id="snd-save-status" class="mu" style="font-size:12px">
              ${isSndModified?'🎵 소리/음량이 변경되었어요 (저장 필요)':`현재 적용: ${curSound==='custom'&&(S.cfg.customAudioName)?esc(S.cfg.customAudioName):SOUND_NAMES[curSound]||curSound} · ${curVol}%`}
            </span>
          </div>
          ${isSndModified?'<button class="ch" data-a="sndcancel">취소</button>':''}
          <button class="ch on" data-a="sendsave">알람 소리 저장</button>
        </div>
      </div>

      <!-- 꺼진 상태 / 백그라운드 알람 가이드 및 5초 테스트 -->
      <div class="set-col" style="margin-top:6px">
        ${isNativeApp() && NATIVE_ALARM_STATUS.checked && (!NATIVE_ALARM_STATUS.ignoringBatteryOptimizations || !NATIVE_ALARM_STATUS.canScheduleExactAlarms || NATIVE_ALARM_STATUS.alarmStreamVolume === 0) ? `
          <div style="background:color-mix(in srgb,var(--no) 12%,var(--sf));border:1px solid color-mix(in srgb,var(--no) 35%,var(--bd));border-radius:14px;padding:12px 14px;margin-bottom:10px;font-size:12px;line-height:1.5">
            <b style="color:var(--tx);display:block;margin-bottom:4px">⚠️ 화면 꺼짐 시 정시 알람을 위한 기기 점검</b>
            ${!NATIVE_ALARM_STATUS.ignoringBatteryOptimizations ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px"><span class="mu">배터리 절전 제한으로 알람이 지연될 수 있어요</span><button class="ch on" data-a="reqbattery" style="flex:none;font-size:12px;padding:0 12px">절전 예외 허용</button></div>` : ''}
            ${!NATIVE_ALARM_STATUS.canScheduleExactAlarms ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px"><span class="mu">정확한 알람 및 리마인더 권한이 필요해요</span><button class="ch on" data-a="reqexact" style="flex:none;font-size:12px;padding:0 12px">권한 켜기</button></div>` : ''}
            ${NATIVE_ALARM_STATUS.alarmStreamVolume === 0 ? `<div class="mu" style="margin-top:6px;color:var(--no)">🔇 현재 스마트폰 시스템의 <b>'알람' 음량이 0</b>입니다. 폰 볼륨 버튼으로 알람 음량을 올려주세요.</div>` : ''}
          </div>
        ` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="font-size:14px;font-weight:500">📱 꺼진 상태 / 백그라운드 알람 가이드</div>
            <div class="mu" style="font-size:12px">화면이 꺼져도 100% 알람을 받는 방법</div>
          </div>
          <button class="ch" data-a="almtog">${ALARM_GUIDE_OPEN?'닫기':'보기'}</button>
        </div>

        ${ALARM_GUIDE_OPEN ? `
          <div style="margin-top:10px;background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:12px 14px;font-size:13px;line-height:1.6">
            ${isNativeApp() ? `
              <div style="background:var(--bg2,#f5f2eb);border:1px solid var(--bd);border-radius:12px;padding:10px 12px;text-align:center;margin:4px 0 10px;font-weight:600;color:var(--tx)">
                📱 현재 안드로이드 전용 알람 앱(APK) 실행 중입니다 ✅
              </div>
            ` : `
              <a href="https://github.com/agell7982-boop/diary/raw/main/diary-debug.apk" style="display:block;text-align:center;text-decoration:none;background:var(--ac);color:#fff;border-radius:12px;padding:12px;font-weight:600;font-size:14px;margin:4px 0 6px;">📥 안드로이드 전용 알람 앱(APK) 다운로드</a>
              <p class="mu" style="font-size:11px;margin:0 0 12px;text-align:center">화면이 완전히 꺼져도 100% 울리는 안드로이드 전용 설치 파일입니다.</p>
            `}
            <b style="color:var(--tx);display:block;margin-bottom:6px">📌 확실한 알람을 위한 팁:</b>
            <ol style="margin:0 0 10px;padding-left:18px" class="mu">
              ${isNativeApp() ? `
                <li><b>배터리 절전 예외 설정</b>: 스마트폰 설정 > 애플리케이션 > <b>다이어리</b> > 배터리 > <b>[제한 없음]</b>으로 설정하시면 기기가 깊은 절전(Doze) 모드에 들어가도 정시에 정확히 알람이 울립니다.</li>
                <li><b>알림 및 진동 권한 확인</b>: 스마트폰 알림 설정에서 소리와 팝업 알림이 켜져 있는지 확인해 주세요.</li>
              ` : `
                <li><b>홈 화면에 앱 설치 (PWA)</b>: 브라우저 메뉴에서 <b>[홈 화면에 추가]</b> 또는 <b>[앱 설치]</b>를 눌러주세요. 백그라운드 유지력이 대폭 강화됩니다.</li>
                <li><b>배터리 절전 예외 설정</b>: 스마트폰 설정 > 애플리케이션 > <b>다이어리(또는 브라우저)</b> > 배터리 > <b>[제한 없음]</b>으로 변경하면 기기가 잠들어도 알람이 중단되지 않습니다.</li>
                <li><b>전용 앱 사용 권장</b>: 웹 브라우저는 백그라운드 제약이 있을 수 있으므로 정밀한 알람이 필요할 때는 상단의 [전용 APK 앱] 설치를 권장합니다.</li>
              `}
            </ol>
            <button class="ch on" style="width:100%;margin-top:6px" data-a="testbg">⚡ 5초 뒤 백그라운드 알람 테스트하기</button>
            <p class="mu" style="font-size:11px;margin:6px 0 0;text-align:center">버튼 터치 후 즉시 화면을 끄거나 홈 화면으로 나가서 알람과 진동을 확인해 보세요.</p>
          </div>
        ` : ''}
      </div>
    </div>
  ` : ''}
</div>

<!-- 4. 글꼴 & 보기 설정 카드 -->
<div class="set-card${SET_SEC_OPEN.font?'':' closed'}">
  ${secCardHead('font', '🔤 글꼴 & 보기 설정', '글자 크기 조절, 나만의 글꼴(TTF) 첨부, 음력 및 시간 표기', `${S.cfg.fs||15}px · ${S.cfg.showLunar!==false?'음력 켜짐':'음력 꺼짐'}`)}
  ${SET_SEC_OPEN.font ? `
    <div class="set-card-body">
      <div class="set-col">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <span style="font-size:14px">글자 크기</span>
          <b id="fsv" style="font-size:14px;color:var(--ac)">${S.cfg.fs||15}px</b>
        </div>
        <input id="fs" type="range" min="12" max="22" value="${S.cfg.fs||15}" style="width:100%" aria-label="글자 크기">
      </div>

      <div class="set-row">
        <div>
          <div style="font-size:14px">음력 및 24절기·기념일 표시</div>
          <div class="mu" style="font-size:12px">달력과 일정에 음력 날짜와 기념일을 표시해요</div>
        </div>
        <button class="ch${S.cfg.showLunar!==false?' on':''}" data-a="lunartog">${S.cfg.showLunar!==false?'켜짐':'꺼짐'}</button>
      </div>

      <div class="set-row">
        <div>
          <div style="font-size:14px">글꼴 파일</div>
          <div class="mu" style="font-size:12px">${esc(S.cfg.fontName||'기본 글꼴 (Noto Sans)')}</div>
        </div>
        <div class="rw" style="gap:6px">
          <button class="ch" data-a="fontp">파일 첨부</button>
          ${S.cfg.fontName?'<button class="ch" data-a="fontx">기본으로</button>':''}
        </div>
      </div>

      <div class="set-row">
        <div>
          <div style="font-size:14px">시간 표기 방식</div>
          <div class="mu" style="font-size:12px">${S.fmt12?'오전/오후 12시간제':'24시간제'}</div>
        </div>
        <button class="ch on" data-a="fmt2">변경</button>
      </div>
    </div>
  ` : ''}
</div>

<!-- 6. 일기 보안 & 비밀번호 카드 -->
<div class="set-card${SET_SEC_OPEN.lock?'':' closed'}" style="margin-bottom:28px">
  ${secCardHead('lock', '🔐 일기 보안 & 비밀번호', '비밀번호 설정 및 타인의 일기 열람 방지 잠금', S.cfg.lock ? '🔒 잠금 켜짐' : '🔓 잠금 꺼짐')}
  ${SET_SEC_OPEN.lock ? `
    <div class="set-card-body">
      <div class="set-row">
        <div>
          <div style="font-size:14px;font-weight:500">일기장 비밀번호 잠금</div>
          <div class="mu" style="font-size:12px">${S.cfg.lock ? '기록 탭 진입 시 비밀번호를 입력해야 열려요.' : '비밀번호 없이 일기를 바로 볼 수 있어요.'}</div>
        </div>
        <button class="ch${S.cfg.lock?' on':''}" data-a="lockt">${S.cfg.lock?'잠금 켜짐':'잠금 꺼짐'}</button>
      </div>

      <div class="set-col">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="font-size:14px;font-weight:500">비밀번호 관리</div>
            <div class="mu" style="font-size:12px">${has?'비밀번호 설정됨':'아직 설정되지 않음'}</div>
          </div>
          <button class="ch" data-a="pwtog">${PW_BOX_OPEN?'닫기':(has?'비밀번호 변경':'비밀번호 등록')}</button>
        </div>
        ${PW_BOX_OPEN ? `
          <div style="margin-top:10px">
            <input id="sp0" class="in" type="password" placeholder="현재 비밀번호"${has?'':' hidden'} aria-label="현재 비밀번호">
            <input id="sp1" class="in" type="password" placeholder="새 비밀번호 (4자 이상)" aria-label="새 비밀번호" style="margin-top:4px">
            <button class="ch on" style="width:100%;margin-top:8px" data-a="chpw">비밀번호 저장</button>
          </div>
        ` : ''}
      </div>

      <div style="margin-top:12px;background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:10px 12px;font-size:12px;line-height:1.5">
        <b style="color:var(--tx)">💡 비밀번호 분실 시 안내:</b>
        <p class="mu" style="margin:4px 0 0">
          비밀번호를 분실하셨을 경우, 기록 잠금 화면의 [비밀번호를 분실하셨나요?]를 통해 안전하게 초기화 및 재설정하실 수 있습니다. 작성된 일기 데이터는 그대로 보존됩니다.
        </p>
      </div>
    </div>
  ` : ''}
</div>

</div>`;
}

A.colortog=()=>{COLOR_DETAIL_OPEN=!COLOR_DETAIL_OPEN;render()};
A.pwtog=()=>{PW_BOX_OPEN=!PW_BOX_OPEN;render()};
A.emailtog=()=>{EMAIL_LOGIN_OPEN=!EMAIL_LOGIN_OPEN;render()};

A.preset=d=>{
  const p=GRAD_PRESETS[+d.i];
  if(!p)return;
  if(!TEMP_CFG)TEMP_CFG=themePick(S.cfg);
  TEMP_CFG.bg=[...p.bg];
  TEMP_CFG.bg2=[...p.bg2];
  TEMP_CFG.tx=[...p.tx];
  TEMP_CFG.grad=true;
  applyCfg(TEMP_CFG);
  render();
  toast(`[${p.name}] 미리보기가 적용되었어요. 저장을 눌러주세요.`);
};
A.pcol=d=>updateColorPreview(d.k,rgbOf(d.h));
A.grad=()=>{
  if(!TEMP_CFG)TEMP_CFG=themePick(S.cfg);
  TEMP_CFG.grad=!TEMP_CFG.grad;
  if(!TEMP_CFG.bg2)TEMP_CFG.bg2=[...DEF.bg2];
  applyCfg(TEMP_CFG);
  render();
};
A.cfgreset=()=>{
  TEMP_CFG={ bg:null, bg2:null, tx:null, grad:false };
  applyCfg(TEMP_CFG);
  render();
  toast('색상을 기본값으로 되돌렸어요. 저장을 눌러주세요.');
};
A.cfgsave=()=>{
  if(TEMP_CFG){
    if(TEMP_CFG.bg) S.cfg.bg=[...TEMP_CFG.bg]; else delete S.cfg.bg;
    if(TEMP_CFG.bg2) S.cfg.bg2=[...TEMP_CFG.bg2]; else delete S.cfg.bg2;
    if(TEMP_CFG.tx) S.cfg.tx=[...TEMP_CFG.tx]; else delete S.cfg.tx;
    S.cfg.grad=!!TEMP_CFG.grad;
    TEMP_CFG=null;
    save();
    applyCfg();
    render();
    toast('화면 색상이 성공적으로 저장되었어요 ✨');
  }
};
A.cfgcancel=()=>{
  TEMP_CFG=null;
  applyCfg();
  render();
  toast('원래 색상으로 되돌렸어요');
};

A.fmt2=()=>{S.fmt12=!S.fmt12;save();render()};
A.lswtog=()=>{
  if(!TEMP_LOCK)TEMP_LOCK=lockPick(S.cfg);
  TEMP_LOCK.lockScreenShow = TEMP_LOCK.lockScreenShow === false;
  render();
};
A.lswcol=d=>{
  if(!TEMP_LOCK)TEMP_LOCK=lockPick(S.cfg);
  TEMP_LOCK.lockScreenColor = d.c || 'theme';
  render();
};
A.lswhidedone=()=>{
  if(!TEMP_LOCK)TEMP_LOCK=lockPick(S.cfg);
  TEMP_LOCK.lockScreenHideDone = !TEMP_LOCK.lockScreenHideDone;
  render();
};
A.lswcancel=()=>{
  TEMP_LOCK=null;
  render();
  toast('잠금화면 설정을 원래대로 되돌렸어요');
};
A.lswunpin=d=>{
  if(d.rep==='1'){
    const r=(S.reps||[]).find(x=>String(x.id)===String(d.id));
    if(r){r.lockScreen=false;save();}
  }else{
    updItem(d.id,{lockScreen:false});
  }
  render();
  toast('잠금화면에서 내렸어요');
};
A.lswsave=async()=>{
  if(!TEMP_LOCK)TEMP_LOCK=lockPick(S.cfg);
  Object.assign(S.cfg, lockPick(TEMP_LOCK));
  S.cfg.lockScreenV321 = true;
  TEMP_LOCK = null;
  if(S.cfg.lockScreenShow && isNativeApp() && window.Capacitor && window.Capacitor.isPluginAvailable('LocalNotifications')){
    const { LocalNotifications } = window.Capacitor.Plugins;
    try{
      const perm = await LocalNotifications.checkPermissions();
      if(perm.display !== 'granted') await LocalNotifications.requestPermissions();
    }catch(e){}
  }
  save();
  render();
  toast(S.cfg.lockScreenShow ? '잠금화면 설정이 저장·반영되었어요 🔒' : '잠금화면 표시가 꺼짐 상태로 저장되었어요');
};
A.lunartog=()=>{
  S.cfg.showLunar = S.cfg.showLunar === false;
  save();
  render();
  toast(S.cfg.showLunar ? '음력 및 절기·기념일을 표시해요 ✨' : '음력 및 절기·기념일 표시를 껐어요');
};
A.settog=d=>{const s=d.sec;if(s){SET_SEC_OPEN[s]=!SET_SEC_OPEN[s];if(s==='alarm'&&SET_SEC_OPEN[s])refreshNativeAlarmStatus();render()}};
A.reqbattery=async()=>{
  const da=typeof getDiaryAlarmPlugin==='function'?getDiaryAlarmPlugin():null;
  if(da){await da.requestBatteryExemption().catch(()=>{});setTimeout(refreshNativeAlarmStatus,1200);}
};
A.reqexact=async()=>{
  const da=typeof getDiaryAlarmPlugin==='function'?getDiaryAlarmPlugin():null;
  if(da){await da.openExactAlarmSettings().catch(()=>{});setTimeout(refreshNativeAlarmStatus,1200);}
};
A.bgalmtog=async()=>{
  if(isNativeApp()){
    if(window.Capacitor && window.Capacitor.isPluginAvailable('LocalNotifications')){
      const { LocalNotifications } = window.Capacitor.Plugins;
      try{
        const perm = await LocalNotifications.checkPermissions();
        if(perm.display !== 'granted'){
          const req = await LocalNotifications.requestPermissions();
          if(req.display !== 'granted'){
            toast('안드로이드 시스템 알림 권한이 허용되지 않았어요');
            return;
          }
        }
      }catch(e){
        console.warn('Native permission error:', e);
      }
    }
    S.cfg.bgKeepAlive = S.cfg.bgKeepAlive === false ? true : false;
    save();
    updateBgKeepAlive();
    if(typeof syncScheduledNotifications === 'function') syncScheduledNotifications();
    render();
    toast(S.cfg.bgKeepAlive ? '화면 꺼짐 시 시스템 알람 유지가 켜졌어요 🔔' : '화면 꺼짐 알람 유지가 꺼졌어요');
    return;
  }

  if(!("Notification" in window)){
    S.cfg.bgKeepAlive = S.cfg.bgKeepAlive === false ? true : false;
    save();
    updateBgKeepAlive();
    render();
    toast(S.cfg.bgKeepAlive ? '앱 켜진 상태 알람 유지가 켜졌어요 🔋 (화면 꺼짐 알람은 전용 APK 앱 권장)' : '알람 유지가 꺼졌어요');
    return;
  }

  if(Notification.permission !== 'granted'){
    const p = await Notification.requestPermission();
    if(p === 'granted'){
      S.cfg.bgKeepAlive = true;
      save();
      updateBgKeepAlive();
      if(typeof syncScheduledNotifications === 'function') syncScheduledNotifications();
      render();
      toast('알림 권한이 허용되고 화면 꺼짐 알람 유지가 켜졌어요! 🔔');
    }else{
      render();
      toast('알림 권한이 허용되지 않아 백그라운드 알람이 제한될 수 있어요');
    }
  }else{
    S.cfg.bgKeepAlive = S.cfg.bgKeepAlive === false ? true : false;
    save();
    updateBgKeepAlive();
    if(typeof syncScheduledNotifications === 'function') syncScheduledNotifications();
    render();
    toast(S.cfg.bgKeepAlive ? '백그라운드 알람 유지가 켜졌어요 🔋' : '백그라운드 알람 유지가 꺼졌어요');
  }
};
A.reqnoti=A.bgalmtog;
A.bgaktog=A.bgalmtog;
A.almtog=()=>{ALARM_GUIDE_OPEN=!ALARM_GUIDE_OPEN;render()};
A.testsnd=()=>{
  if(isPreviewPlaying){
    stopAlarmSound();
    toast('재생을 멈췄어요 ⏹️');
  }else{
    const v=TEMP_VOL!==null?TEMP_VOL:(S.cfg.alarmVol!==undefined?S.cfg.alarmVol:80);
    playAlarmSound(TEMP_SND||S.cfg.alarmSound||'chime',v,true);
    toast(`소리를 재생 중이에요 🔔 (음량 ${v}%)`);
  }
};
A.sendsave=()=>{
  stopAlarmSound();
  let changed=false;
  if(TEMP_SND!==null){S.cfg.alarmSound=TEMP_SND;TEMP_SND=null;changed=true}
  if(TEMP_VOL!==null){S.cfg.alarmVol=TEMP_VOL;TEMP_VOL=null;changed=true}
  if(changed){
    save();
    const da=typeof getDiaryAlarmPlugin==='function'?getDiaryAlarmPlugin():null;
    if(da){
      da.setSoundConfig({soundType:S.cfg.alarmSound||'chime',volume:S.cfg.alarmVol!==undefined?S.cfg.alarmVol:80}).catch(()=>{});
    }
    render();
    toast('알람 소리 및 음량이 성공적으로 저장되었어요 🔔');
  }else{
    toast('현재 설정이 이미 적용되어 있어요.');
  }
};
A.sndcancel=()=>{
  stopAlarmSound();
  TEMP_SND=null;
  TEMP_VOL=null;
  render();
  toast('소리 및 음량 변경을 취소했어요.');
};
A.testbg=async()=>{
  if(isNativeApp()){
    const da = typeof getDiaryAlarmPlugin==='function' ? getDiaryAlarmPlugin() : null;
    if(da){
      try{
        if(window.Capacitor && window.Capacitor.isPluginAvailable('LocalNotifications')){
          const { LocalNotifications } = window.Capacitor.Plugins;
          const perm = await LocalNotifications.checkPermissions();
          if(perm.display !== 'granted'){
            const req = await LocalNotifications.requestPermissions();
            if(req.display !== 'granted'){
              toast('안드로이드 알림 권한을 먼저 허용해 주세요');
              return;
            }
          }
        }
        const snd = TEMP_SND || S.cfg.alarmSound || 'chime';
        const vol = TEMP_VOL !== null ? TEMP_VOL : (S.cfg.alarmVol !== undefined ? S.cfg.alarmVol : 80);
        if(snd === 'custom' && typeof syncCustomAudioToNativeIfNeeded === 'function'){
          await syncCustomAudioToNativeIfNeeded();
        }
        await da.testNativeAlarm({ delaySec: 5, soundType: snd, volume: vol });
        toast('5초 뒤 선택한 알람 소리로 시스템 알람이 울려요! 지금 바로 화면을 끄고 확인해 보세요 🔔');
        return;
      }catch(e){
        console.warn('Native DiaryAlarm test error:', e);
      }
    }
    if(window.Capacitor && window.Capacitor.isPluginAvailable('LocalNotifications')){
      const { LocalNotifications } = window.Capacitor.Plugins;
      try{
        const perm = await LocalNotifications.checkPermissions();
        if(perm.display !== 'granted'){
          const req = await LocalNotifications.requestPermissions();
          if(req.display !== 'granted'){
            toast('안드로이드 알림 권한을 먼저 허용해 주세요');
            return;
          }
        }
        await ensureAlarmChannel(LocalNotifications);
        const targetTime = new Date(Date.now() + 5000);
        await LocalNotifications.schedule({
          notifications: [{
            id: 999999,
            title: '[다이어리 알람 테스트] 🔔',
            body: '화면이 꺼진 상태에서도 안드로이드 시스템 알람이 성공적으로 도착했어요!',
            schedule: { at: targetTime, allowWhileIdle: true },
            channelId: ALARM_CHANNEL_ID,
            sound: 'alarm_bell.wav',
            foreground: true
          }]
        });
        toast('5초 뒤 시스템 알람이 울려요! 지금 바로 화면을 끄고 소리를 확인해 보세요 🔔');
        return;
      }catch(e){
        console.warn('Native test alarm error:', e);
      }
    }
  }

  if(!("Notification" in window)){
    toast('5초 뒤 소리 알람이 울려요! (이 브라우저는 푸시 팝업을 지원하지 않아 소리만 울립니다)');
    setTimeout(()=>{
      const v=TEMP_VOL!==null?TEMP_VOL:(S.cfg.alarmVol!==undefined?S.cfg.alarmVol:80);
      playAlarmSound(TEMP_SND||S.cfg.alarmSound||'chime',v);
      showAlarmModal('알람 테스트','소리 알람 테스트 성공!','웹 브라우저에서 알람 소리가 정상 재생되었습니다.');
    },5000);
    return;
  }

  if(Notification.permission!=='granted'){
    const p=await Notification.requestPermission();
    if(p!=='granted'){toast('알림 권한을 먼저 허용해 주세요');return}
  }
  toast('5초 뒤 알람이 울려요! 지금 바로 화면을 끄거나 홈 화면으로 나가보세요.');
  
  // 백그라운드 무음 오디오를 즉시 활성화하여 화면이 꺼져도 브라우저가 잠들지 않도록 방지
  initBgAudio();
  if(bgAudio){bgAudio.play().catch(()=>{})}

  const targetTime=Date.now()+5000;
  if(('showTrigger' in Notification.prototype)&&('TimestampTrigger' in window)&&window.SW_REG){
    try{
      await window.SW_REG.showNotification('[다이어리 알람 테스트] 🔔',{
        body:'화면이 꺼진 상태에서도 알람이 성공적으로 도착했어요!',
        icon:'icon-192.png',
        badge:'favicon.png',
        tag:'test_alarm_'+targetTime,
        showTrigger:new TimestampTrigger(targetTime),
        vibrate:[500,200,500,200,500],
        requireInteraction:true,
        data:{url:'./index.html'}
      });
    }catch(e){}
  }
  setTimeout(()=>{
    if(bgAudio){try{bgAudio.pause()}catch(e){}}
    const v=TEMP_VOL!==null?TEMP_VOL:(S.cfg.alarmVol!==undefined?S.cfg.alarmVol:80);
    playAlarmSound(TEMP_SND||S.cfg.alarmSound||'chime',v);
    const notiOpts={
      body:'화면이 꺼진 상태에서도 알람이 성공적으로 도착했어요!',
      icon:'icon-192.png',
      badge:'favicon.png',
      tag:'test_alarm_now_'+Date.now(),
      vibrate:[500,200,500,200,500],
      requireInteraction:true,
      data:{url:'./index.html'}
    };
    if(window.SW_REG&&window.SW_REG.showNotification){
      window.SW_REG.showNotification('[다이어리 알람 테스트] 🔔',notiOpts);
    }else{
      try{new Notification('[다이어리 알람 테스트] 🔔',notiOpts);}catch(e){}
    }
  },5000);
};

/* 앱 버전 확인 및 자동 업데이트 액션 핸들러 */
A.chkupdate=()=>{
  checkForUpdates(true);
};

let _apkProgListenerAttached = false;

function showApkProgressModal(){
  const exist=document.getElementById('update-modal');
  if(exist)exist.remove();

  const div=document.createElement('div');
  div.id='update-modal';
  div.className='ov';
  div.style.zIndex='99999';
  div.innerHTML=`
    <div class="sh" style="text-align:center;padding:24px 20px" role="dialog" aria-modal="true">
      <div id="apk-prog-icon" style="font-size:42px;margin:0 auto 10px;line-height:1">📥</div>
      <b id="apk-prog-title" style="font-size:17px;display:block;margin-bottom:6px;color:var(--tx)">최신 버전 다운로드 중...</b>
      <p id="apk-prog-text" class="mu" style="font-size:13px;margin:4px 0 14px;line-height:1.5">다운로드가 끝나면 자동으로 설치 확인 창이 열립니다.</p>
      <div style="width:100%;height:10px;background:var(--ln);border-radius:999px;overflow:hidden;margin-bottom:8px">
        <div id="apk-prog-bar" style="width:0%;height:100%;background:var(--ac);transition:width 0.18s ease"></div>
      </div>
      <div id="apk-prog-size" class="mu" style="font-size:12px;margin-bottom:14px">준비 중...</div>
      <div id="apk-prog-actions" class="rw" style="gap:8px;justify-content:center">
        <button id="apk-prog-close" class="ch" type="button">닫기</button>
      </div>
    </div>
  `;
  const closeBtn = div.querySelector('#apk-prog-close');
  if(closeBtn) closeBtn.onclick = () => div.remove();
  document.body.appendChild(div);
}

function handleApkProgressEvent(ev){
  if(!ev) return;
  let modal = document.getElementById('update-modal');
  if(!modal && (ev.status === 'need_permission' || ev.status === 'installing')){
    showApkProgressModal();
    modal = document.getElementById('update-modal');
  }
  if(!modal) return;
  const iconEl = modal.querySelector('#apk-prog-icon');
  const titleEl = modal.querySelector('#apk-prog-title');
  const textEl = modal.querySelector('#apk-prog-text');
  const barEl = modal.querySelector('#apk-prog-bar');
  const sizeEl = modal.querySelector('#apk-prog-size');
  const actEl = modal.querySelector('#apk-prog-actions');

  if(ev.status === 'downloading'){
    const pct = Math.max(0, Math.min(100, ev.percent || 0));
    if(barEl) barEl.style.width = pct + '%';
    const loadedMb = ((ev.loaded || 0) / (1024 * 1024)).toFixed(1);
    const totalMb = ev.total > 0 ? ((ev.total) / (1024 * 1024)).toFixed(1) : '?';
    if(sizeEl) sizeEl.textContent = `${pct}% (${loadedMb} MB / ${totalMb} MB)`;
  } else if(ev.status === 'need_permission'){
    if(iconEl) iconEl.textContent = '🔒';
    if(titleEl) titleEl.textContent = '앱 설치 권한 허용이 필요해요 (최초 1회)';
    if(textEl) textEl.textContent = '파일을 찾지 않고 바로 설치하려면, 아래 버튼을 눌러 [이 출처에서 앱 설치 허용] 스위치를 켜주세요. 돌아오면 설치 창이 바로 뜹니다!';
    if(barEl) barEl.style.width = '100%';
    if(sizeEl) sizeEl.textContent = '다운로드 완료 (100%)';
    if(actEl){
      actEl.innerHTML = `<button id="apk-perm-btn" class="ch pr" style="flex:1" type="button">설치 권한 허용하러 가기 🔓</button><button id="apk-prog-close2" class="ch" type="button">닫기</button>`;
      const pBtn = actEl.querySelector('#apk-perm-btn');
      if(pBtn) pBtn.onclick = () => {
        const da = typeof getDiaryAlarmPlugin === 'function' ? getDiaryAlarmPlugin() : null;
        if(da && da.openInstallPermissionSettings) da.openInstallPermissionSettings();
      };
      const cBtn = actEl.querySelector('#apk-prog-close2');
      if(cBtn) cBtn.onclick = () => modal.remove();
    }
  } else if(ev.status === 'installing'){
    if(iconEl) iconEl.textContent = '📲';
    if(titleEl) titleEl.textContent = '설치 확인 창을 여는 중입니다!';
    if(textEl) textEl.textContent = '화면에 뜨는 안내에서 [업데이트] 또는 [설치]를 눌러주세요.';
    if(barEl) barEl.style.width = '100%';
    if(sizeEl) sizeEl.textContent = '준비 완료';
    setTimeout(()=>{ const m=document.getElementById('update-modal'); if(m)m.remove(); }, 2500);
  } else if(ev.status === 'error'){
    if(iconEl) iconEl.textContent = '⚠️';
    if(titleEl) titleEl.textContent = '자동 다운로드 중 문제가 발생했어요';
    if(textEl) textEl.textContent = ev.message || '인터넷 연결을 확인하거나 브라우저로 직접 다운로드해 주세요.';
    if(sizeEl) sizeEl.textContent = '';
    if(actEl){
      actEl.innerHTML = `<button id="apk-fallback-btn" class="ch pr" style="flex:1" type="button">브라우저로 다운로드 📥</button><button id="apk-prog-close3" class="ch" type="button">닫기</button>`;
      const fBtn = actEl.querySelector('#apk-fallback-btn');
      if(fBtn) fBtn.onclick = async () => {
        modal.remove();
        await openExternalUrl(UPDATE_STATUS.apkShortUrl || SHORT_APK_URL);
      };
      const cBtn = actEl.querySelector('#apk-prog-close3');
      if(cBtn) cBtn.onclick = () => modal.remove();
    }
  }
}

A.applyupdate=async()=>{
  const modal=document.getElementById('update-modal');
  if(modal)modal.remove();

  if(isNativeApp()){
    const da = typeof getDiaryAlarmPlugin === 'function' ? getDiaryAlarmPlugin() : null;
    if(da && typeof da.downloadAndInstallApk === 'function'){
      if(!_apkProgListenerAttached && typeof da.addListener === 'function'){
        _apkProgListenerAttached = true;
        da.addListener('apkDownloadProgress', handleApkProgressEvent);
      }
      showApkProgressModal();
      const dlUrl = UPDATE_STATUS.apkUrl || GITHUB_APK_URL;
      da.downloadAndInstallApk({ url: dlUrl }).catch(async () => {
        const m = document.getElementById('update-modal');
        if(m) m.remove();
        toast('기본 브라우저에서 최신 APK 다운로드를 시작합니다 📥');
        await openExternalUrl(UPDATE_STATUS.apkShortUrl || SHORT_APK_URL);
      });
      return;
    }

    toast('기본 브라우저에서 최신 APK 다운로드를 시작합니다 📥');
    const dlUrl=UPDATE_STATUS.apkShortUrl||SHORT_APK_URL;
    await openExternalUrl(dlUrl);
    setTimeout(()=>{
      toast('다운로드 완료 후 상단 알림창을 눌러 설치를 완료해 주세요 📲');
    },1500);
    return;
  }

  toast('최신 버전으로 자동 업데이트를 적용하고 새로고침합니다... 🔄');
  try{
    if('caches' in window){
      caches.keys().then(keys=>Promise.all(keys.map(k=>caches.delete(k))));
    }
    if('serviceWorker' in navigator&&window.SW_REG){
      window.SW_REG.unregister().catch(()=>{});
    }
  }catch(e){}

  setTimeout(()=>{
    const cleanUrl=window.location.origin+window.location.pathname+'?_upd='+Date.now();
    window.location.replace(cleanUrl);
  },500);
};

A.closeupdmodal=()=>{
  const modal=document.getElementById('update-modal');
  if(modal)modal.remove();
};

document.addEventListener('change', e => {
  const id = e.target && e.target.id;
  if (id === 'lsw-filter') {
    if(!TEMP_LOCK)TEMP_LOCK=lockPick(S.cfg);
    TEMP_LOCK.lockScreenFilter = e.target.value || 'selected';
    render();
  } else if (id === 'lsw-shape') {
    if(!TEMP_LOCK)TEMP_LOCK=lockPick(S.cfg);
    TEMP_LOCK.lockScreenShape = e.target.value || 'circle';
    render();
  } else if (id === 'lsw-content') {
    if(!TEMP_LOCK)TEMP_LOCK=lockPick(S.cfg);
    TEMP_LOCK.lockScreenContent = e.target.value || 'title_detail';
    render();
  }
});

/* 커스텀 음원 파일 업로드 및 삭제 */
const AF=document.createElement('input');AF.type='file';AF.accept='audio/*';AF.hidden=true;document.body.appendChild(AF);
AF.onchange=async()=>{
  const f=AF.files[0];AF.value='';if(!f)return;
  if(f.size>35*1024*1024){toast('35MB 이하의 음원 파일만 가능해요');return}
  const reader=new FileReader();
  reader.onload=async()=>{
    try{
      const dataUrl=reader.result;
      await idb('put','alarmSoundCustom',{url:dataUrl,name:f.name});
      S.cfg.customAudioName=f.name;
      S.cfg.alarmSound='custom'; // 즉시 저장 반영
      TEMP_SND='custom';
      const v=TEMP_VOL!==null?TEMP_VOL:(S.cfg.alarmVol!==undefined?S.cfg.alarmVol:80);
      const da=typeof getDiaryAlarmPlugin==='function'?getDiaryAlarmPlugin():null;
      if(da){
        await da.saveCustomAudio({base64:dataUrl,name:f.name}).catch(()=>{});
        await da.setSoundConfig({soundType:'custom',volume:v}).catch(()=>{});
      }
      save();
      render();
      toast(`🎵 [${f.name}] 음악이 알람 소리로 등록 및 저장되었어요!`);
      playAlarmSound('custom',v,true);
    }catch(e){
      toast('음원 저장 중 오류가 발생했어요');
    }
  };
  reader.onerror=()=>toast('음원 파일을 읽지 못했어요');
  reader.readAsDataURL(f);
};
A.audp=()=>AF.click();
A.audx=async()=>{
  await idb('put','alarmSoundCustom',null);
  delete S.cfg.customAudioName;
  if(S.cfg.alarmSound==='custom')S.cfg.alarmSound='chime';
  if(TEMP_SND==='custom')TEMP_SND='chime';
  const da=typeof getDiaryAlarmPlugin==='function'?getDiaryAlarmPlugin():null;
  if(da){
    await da.clearCustomAudio().catch(()=>{});
    await da.setSoundConfig({soundType:S.cfg.alarmSound||'chime',volume:S.cfg.alarmVol!==undefined?S.cfg.alarmVol:80}).catch(()=>{});
  }
  save();
  render();
  toast('등록한 음원을 삭제했어요');
};

A.lockt=async()=>{if(S.cfg.lock&&S.cfg.pw&&await hash($('sp0').value)!==S.cfg.pw){toast('아래 현재 비밀번호 칸에 적고 눌러 주세요');return}S.cfg.lock=!S.cfg.lock;save();render()};
A.chpw=async()=>{const n=$('sp1').value;if(S.cfg.pw&&await hash($('sp0').value)!==S.cfg.pw){toast('현재 비밀번호가 달라요');return}if(n.length<4){toast('새 비밀번호는 4자 이상이에요');return}S.cfg.pw=await hash(n);save();render();toast('비밀번호를 저장했어요')};
const FF=document.createElement('input');FF.type='file';FF.accept='.ttf,.otf,.woff,.woff2';FF.hidden=true;document.body.appendChild(FF);
FF.onchange=async()=>{const f=FF.files[0];FF.value='';if(!f)return;const b=await f.arrayBuffer();await idb('put','font',b);S.cfg.fontName=f.name;save();await useFont(b);render()};
A.fontp=()=>FF.click();
A.fontx=async()=>{await idb('put','font',null);S.cfg.fontName='';save();document.body.style.fontFamily='';render()};

document.addEventListener('change',e=>{
  if(e.target.id==='sel-snd'){
    TEMP_SND=e.target.value;
    const v=TEMP_VOL!==null?TEMP_VOL:(S.cfg.alarmVol!==undefined?S.cfg.alarmVol:80);
    playAlarmSound(e.target.value,v,true);
    render();
  }else if(e.target.id==='alm-vol'){
    TEMP_VOL=+e.target.value;
    if(activeMasterGain&&activeAudioCtx&&activeAudioCtx.state==='running'){
      updatePlayingVolume(TEMP_VOL);
    }else{
      playAlarmSound(TEMP_SND||S.cfg.alarmSound||'chime',TEMP_VOL,true);
    }
  }
});

document.addEventListener('input',e=>{const t=e.target,k=t.dataset.k;
if(k&&(t.classList.contains('rg')||t.classList.contains('rn'))){
  if(!TEMP_CFG)TEMP_CFG=JSON.parse(JSON.stringify(S.cfg));
  const i=+t.dataset.i,v=Math.max(0,Math.min(255,Math.round(+t.value||0))),c=[...(TEMP_CFG[k]||DEF[k])];c[i]=v;
  updateColorPreview(k,c,t.closest('.cp'));
}
else if(k&&t.classList.contains('pk'))updateColorPreview(k,rgbOf(t.value),t.closest('.cp'))
else if(t.id==='alm-vol'){
  TEMP_VOL=+t.value;
  const el=$('vol-val');if(el)el.textContent=t.value+'%';
  const st=$('snd-save-status');if(st)st.textContent='🎵 소리/음량이 변경되었어요 (저장 필요)';
  if(activeMasterGain&&activeAudioCtx&&activeAudioCtx.state==='running'){
    updatePlayingVolume(TEMP_VOL);
  }
}
else if(t.id==='fs'){S.cfg.fs=+t.value;save();applyCfg();$('fsv').textContent=t.value+'px'}
else if(t.id==='sn'){S.cfg.name=t.value;save()}});
idb('get','font').then(b=>{if(b)useFont(b)});
