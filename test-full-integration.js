const fs = require('fs');
const vm = require('vm');

const files = [
  'js/state.js',
  'js/audio.js',
  'js/alarm.js',
  'js/today.js',
  'js/calendar.js',
  'js/diary.js',
  'js/settings.js',
  'js/sync.js',
  'js/app.js'
];

function createMockDom() {
  const elements = new Map();
  function getEl(id) {
    if (!elements.has(id)) {
      elements.set(id, {
        id,
        innerHTML: '',
        textContent: '',
        value: '',
        style: { setProperty: () => {} },
        classList: { add: () => {}, remove: () => {}, contains: () => false },
        querySelectorAll: () => [],
        querySelector: () => null,
        closest: (sel) => null,
        addEventListener: () => {},
        removeEventListener: () => {},
        appendChild: () => {},
        setAttribute: () => {},
        focus: () => {},
        select: () => {},
        click: () => {},
        remove: () => {},
        scrollIntoView: () => {}
      });
    }
    return elements.get(id);
  }

  const doc = {
    getElementById: getEl,
    createElement: (tag) => {
      const el = {
        tagName: tag.toUpperCase(),
        innerHTML: '',
        textContent: '',
        value: '',
        style: { setProperty: () => {} },
        classList: { add: () => {}, remove: () => {}, contains: () => false },
        querySelectorAll: () => [],
        querySelector: () => null,
        closest: (sel) => null,
        addEventListener: () => {},
        removeEventListener: () => {},
        appendChild: () => {},
        setAttribute: () => {},
        focus: () => {},
        select: () => {},
        click: () => {},
        remove: () => {}
      };
      return el;
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    documentElement: { style: { setProperty: () => {} }, scrollTop: 0 },
    body: { style: {}, appendChild: () => {}, fonts: { add: () => {} } },
    fonts: { add: () => {} },
    addEventListener: () => {},
    removeEventListener: () => {},
    hidden: false
  };

  const lsStore = {};
  const localStorage = {
    getItem: (k) => lsStore[k] || null,
    setItem: (k, v) => { lsStore[k] = String(v); },
    removeItem: (k) => { delete lsStore[k]; }
  };

  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    requestAnimationFrame: (cb) => cb(),
    document: doc,
    localStorage,
    location: { origin: 'https://localhost', protocol: 'capacitor:', hostname: 'localhost', port: '' },
    navigator: {
      serviceWorker: {
        register: () => Promise.resolve({ showNotification: () => Promise.resolve(), getNotifications: () => Promise.resolve([]) }),
        addEventListener: () => {}
      }
    },
    Notification: { permission: 'granted', requestPermission: () => Promise.resolve('granted') },
    Audio: function() { return { play: () => Promise.resolve(), pause: () => {}, loop: false, volume: 1 }; },
    AudioContext: function() {
      return {
        createGain: () => ({ gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} }),
        createOscillator: () => ({ type: 'sine', frequency: { setValueAtTime: () => {} }, connect: () => {}, start: () => {}, stop: () => {} }),
        createBufferSource: () => ({ connect: () => {}, start: () => {}, stop: () => {} }),
        destination: {},
        currentTime: 0,
        state: 'running',
        close: () => {}
      };
    },
    crypto: {
      subtle: {
        digest: async (algo, buf) => new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])
      }
    },
    TextEncoder,
    TextDecoder,
    Uint8Array,
    FileReader: function() { return { readAsDataURL: () => {} }; },
    Image: function() { return {}; },
    FontFace: function() { return { load: () => Promise.resolve() }; },
    fetch: () => Promise.resolve({ json: () => Promise.resolve({ daily: { time: [], weathercode: [], temperature_2m_max: [], temperature_2m_min: [] } }) }),
    firebase: {
      initializeApp: () => {},
      auth: Object.assign(() => ({
        onAuthStateChanged: (cb) => {},
        signInWithPopup: () => Promise.resolve(),
        signInWithRedirect: () => {},
        signInWithEmailAndPassword: () => Promise.resolve(),
        createUserWithEmailAndPassword: () => Promise.resolve(),
        sendPasswordResetEmail: () => Promise.resolve(),
        signOut: () => Promise.resolve()
      }), {
        GoogleAuthProvider: function() {}
      }),
      firestore: () => ({
        collection: () => ({
          doc: () => ({
            set: () => Promise.resolve(),
            get: () => Promise.resolve({ exists: false, data: () => ({}) })
          }),
          get: () => Promise.resolve({ docs: [] })
        })
      })
    },
    Capacitor: {
      isNativePlatform: () => true,
      getPlatform: () => 'android',
      isPluginAvailable: () => true,
      Plugins: {
        LocalNotifications: {
          checkPermissions: () => Promise.resolve({ display: 'granted' }),
          requestPermissions: () => Promise.resolve({ display: 'granted' }),
          getPending: () => Promise.resolve({ notifications: [] }),
          schedule: () => Promise.resolve(),
          cancel: () => Promise.resolve(),
          createChannel: () => Promise.resolve(),
          deleteChannel: () => Promise.resolve(),
          addListener: () => {}
        }
      }
    },
    confirm: () => true,
    alert: () => {},
    Intl,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Set,
    Map,
    Promise,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent
  };

  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  sandbox.addEventListener = () => {};
  sandbox.removeEventListener = () => {};

  return { ctx: vm.createContext(sandbox), sandbox };
}

async function runTest() {
  console.log('--- 1. LOADING MODULES ---');
  const { ctx, sandbox } = createMockDom();

  files.forEach(f => {
    const code = fs.readFileSync(f, 'utf8');
    try {
      vm.runInContext(code, ctx);
      console.log(`[PASS] ${f}`);
    } catch (e) {
      console.error(`[FAIL] ${f}:`, e);
      process.exit(1);
    }
  });

  console.log('\n--- 2. APP INITIALIZATION & TABS ---');
  vm.runInContext(`
    console.log('Initial tab:', tab);
    A.tab({ t: '일정' });
    console.log('App HTML length for 일정:', app.innerHTML.length);
    A.tab({ t: '달력' });
    console.log('App HTML length for 달력:', app.innerHTML.length);
    A.tab({ t: '기록' });
    console.log('App HTML length for 기록:', app.innerHTML.length);
    A.tab({ t: '설정' });
    console.log('App HTML length for 설정:', app.innerHTML.length);
  `, ctx);

  console.log('\n--- 3. SCHEDULE (일정) ACTIONS ---');
  vm.runInContext(`
    A.tab({ t: '일정' });
    addItem({ date: sel, title: '테스트 일정 1', time: '14:30', alarm: 10 });
    console.log('Added item count:', S.items.length);
    const item = S.items[0];
    A.done({ id: item.id });
    console.log('Item done state:', S.items[0].done);
    openSheet(item.id);
    console.log('Sheet opened for item, T.title:', T.title);
    closeSheet();
    console.log('Sheet closed, T is null:', T === null);
  `, ctx);

  console.log('\n--- 4. CALENDAR (달력) ACTIONS ---');
  vm.runInContext(`
    A.tab({ t: '달력' });
    A.mp({ d: sel });
    console.log('Day modal open state (DY):', DY);
    if (!DY) throw new Error('Day modal did not open');
    A.mood({ m: '😀' });
    console.log('Mood saved for sel:', S.moods[sel]);
    if (S.moods[sel] !== '😀' || !app.innerHTML.includes('😀')) throw new Error('Mood selection failed');
    closeSheet();
    drawGoals();
    console.log('Goals modal open state (GS):', GS);
    closeSheet();
    A.rnew();
    console.log('Repeat modal open state (R.mode):', R.mode);
    closeSheet();
  `, ctx);

  console.log('\n--- 5. DIARY (기록) ACTIONS ---');
  await vm.runInContext(`
    (async () => {
      A.tab({ t: '기록' });
      console.log('Locked state:', U === false);
      // set password
      $('pw').value = '1234';
      $('pw2').value = '1234';
      await A.unlock();
      console.log('Unlocked state:', U === true);
      A.relock();
      console.log('Relocked state:', U === false);
    })()
  `, ctx);

  console.log('\n--- 6. SETTINGS & NATIVE LOGIN UI ---');
  await vm.runInContext(`(async () => {
    SY.ready = true;
    A.tab({ t: '설정' });
    console.log('Native isNativeApp():', isNativeApp());
    const cardHtmlNative = accCardHTML();
    console.log('Native accCardHTML contains [앱 계정 로그인]:', cardHtmlNative.includes('앱 계정 로그인'));
    console.log('Native accCardHTML does NOT contain [Google로 간편 로그인]:', !cardHtmlNative.includes('Google로 간편 로그인'));

    // Test web mode: delete Capacitor or make it web
    delete window.Capacitor;
    location.protocol = 'https:';
    location.hostname = 'agell7982-boop.github.io';
    console.log('Web mode isNativeApp():', isNativeApp());
    const cardHtmlWeb = accCardHTML();
    console.log('Web accCardHTML contains [Google로 간편 로그인]:', cardHtmlWeb.includes('Google로 간편 로그인'));

    // Test Schedule Kind & Lockscreen Selection + Dots + Popup Reset
    console.log("=== SCHEDULE KIND & LOCKSCREEN TEST ===");
    A.kindtog();
    if (!KIND_POP) throw new Error('KIND_POP did not open');
    A.open({ id: S.items[0].id });
    if (KIND_POP) throw new Error('KIND_POP stayed open after entering item sheet');
    closeSheet();
    A.kindtog();
    A.setkind({ k: 'memo' });
    if (DR.kind !== 'memo' || KIND_POP) throw new Error('Kind selection failed');
    const bar = barHTML();
    if (!bar.includes('data-a="new"') || !bar.includes('ib-write') || !bar.includes('kind-dot k-mm')) throw new Error('Bottom bar invalid');
    addItem({ date: sel, kind: 'thought', lockScreen: true, title: '테스트 생각', detail: '생각 본문' });
    addItem({ date: sel, kind: 'memo', lockScreen: true, title: '테스트 메모', detail: '메모 본문' });
    const dotsUn = dotsFor(sel);
    if (!dotsUn.includes('class="k-ev dn"') || !dotsUn.includes('class="k-th"') || !dotsUn.includes('class="k-mm"')) {
      throw new Error('Calendar dots missing kind classes: ' + dotsUn);
    }
    const listHtml = itemsListHTML();
    if (listHtml.includes('kind-tag')) throw new Error('Old rectangular kind-tag should not appear in list');
    if (!listHtml.includes('ck k-th') || !listHtml.includes('ck k-mm')) throw new Error('Circle kind classes missing on checklist');
    A.done({ id: S.items.find(x => x.kind === 'memo').id });
    if (!dotsFor(sel).includes('class="k-mm dn"')) throw new Error('Done state dot class missing');

    openSheet(null, 'new');
    if (!T.full) throw new Error('Full sheet did not open');
    A.skindtog();
    A.tkind({ k: 'memo' });
    A.tlocktog();
    T.title = '';
    T.detail = '제목 없이 본문만 적은 메모\\n둘째 줄 내용';
    A.ok();
    const autoItem = S.items.find(x => x.title === '제목 없이 본문만 적은 메모');
    if (!autoItem || !autoItem.lockScreen || autoItem.kind !== 'memo') {
      throw new Error('Auto-title from detail or lockScreen save failed');
    }

    // Test Repeat lockscreen & label consistency
    A.rnew();
    R.title = '반복 잠금 테스트';
    R.detail = '반복 상세';
    A.rlocktog();
    if (!R.lockScreen) throw new Error('Repeat lockScreen toggle failed');
    A.rsave();
    if (repListHTML().includes('메모 ')) throw new Error('Repeat list still has stale 메모 label');

    // Test Separated Lockscreen Card, Save Isolation & Pinned Unpin Manager
    console.log("=== THEME & LOCKSCREEN SETTINGS TEST ===");
    SET_SEC_OPEN.theme = true;
    SET_SEC_OPEN.lockscreen = true;
    const setView = setHTML();
    if (!setView.includes('🎨 화면 테마 & 색상') || !setView.includes('🔒 잠금화면 표시 설정')) {
      throw new Error('Separated theme / lockscreen cards missing');
    }
    if (!setView.includes('잠금화면에 선택된 글') || !setView.includes('제목 없이 본문만 적은 메모')) {
      throw new Error('Pinned items list missing in lockscreen settings');
    }
    A.lswunpin({ id: autoItem.id });
    if (S.items.find(x => x.id === autoItem.id).lockScreen !== false) {
      throw new Error('lswunpin did not clear item lockScreen flag');
    }
    if (setView.includes('하루 일정 조절 알림')) throw new Error('Removed daily routine card still present in settings');
    await A.lswcol({ c: '#D49B00' });
    await A.lswhidedone();
    await A.lswsave();
    if (S.cfg.lockScreenColor !== '#D49B00' || S.cfg.lockScreenHideDone !== false) throw new Error('Lockscreen save failed');
    A.preset({ i: 0 });
    A.cfgsave();
    if (S.cfg.lockScreenColor !== '#D49B00' || S.cfg.lockScreenHideDone !== false) throw new Error('Theme save clobbered lockscreen config');
    await A.lswhidedone();
    await A.lswsave();
    SET_SEC_OPEN.theme = false;
    SET_SEC_OPEN.lockscreen = false;
  })()`, ctx);

  console.log('\n--- 7. ALARM CHECKS & NATIVE SYNC ---');
  await vm.runInContext(`
    (async () => {
      // Re-enable native capacitor
      window.Capacitor = {
        isNativePlatform: () => true,
        getPlatform: () => 'android',
        isPluginAvailable: () => true,
        Plugins: {
          LocalNotifications: {
            checkPermissions: () => Promise.resolve({ display: 'granted' }),
            requestPermissions: () => Promise.resolve({ display: 'granted' }),
            getPending: () => Promise.resolve({ notifications: [] }),
            schedule: (opts) => {
              console.log('Scheduled notifications count:', opts.notifications.length);
              console.log('Channel ID used:', opts.notifications[0] && opts.notifications[0].channelId);
              console.log('Sound used:', opts.notifications[0] && opts.notifications[0].sound);
              return Promise.resolve();
            },
            cancel: () => Promise.resolve(),
            createChannel: (ch) => {
              console.log('Created Notification Channel:', ch.id, 'importance:', ch.importance, 'sound:', ch.sound);
              return Promise.resolve();
            },
            deleteChannel: () => Promise.resolve(),
            addListener: () => {}
          }
        }
      };

      checkAlarms();
      console.log('checkAlarms executed successfully');
      const nativeOk = await syncNativeAlarms();
      console.log('syncNativeAlarms result:', nativeOk);

      // Test custom audio
      await playAlarmSound('custom', 90, false);
      console.log('playAlarmSound(custom) executed without error');
    })()
  `, ctx);

  console.log('\n--- 8. LUNAR LAST DAY & CALENDAR SEARCH TESTS ---');
  await vm.runInContext(`
    (async () => {
      // 1) Check lunar last day rendering in monthHTML (November 2026: 30 days, February 2026: 28 days)
      S.cfg.showLunar = true;
      cm = { y: 2026, m: 10 }; // Nov 2026 (has 30 days)
      const novHtml = monthHTML();
      const novLastLu = lunarOf('2026-11-30').text;
      if (!novHtml.includes(novLastLu)) {
        throw new Error('Nov 30 lunar date missing: ' + novLastLu);
      }
      console.log('Nov 30 lunar label present:', novLastLu);

      // 2) Check lunar month last day (day before next lunar 1st)
      let foundLunarLast = false;
      for (let d = 1; d <= 30; d++) {
        const k = ymd(new Date(2026, 10, d));
        const nx = lunarOf(shift(k, 1));
        if (nx.d === 1) {
          const curLu = lunarOf(k).text;
          if (!novHtml.includes(curLu)) throw new Error('Lunar month last day missing: ' + curLu);
          console.log('Lunar month last day label present:', k, '->', curLu);
          foundLunarLast = true;
          break;
        }
      }
      if (!foundLunarLast) throw new Error('Could not verify lunar month last day');

      // 3) Check Calendar Search (diary + schedule + lock security)
      S.diary['2026-11-29'] = { title: '제주도 여행 기록', text: '바다 바람이 참 좋았던 하루였다.', weather: '☀️ 맑음', photos: [] };
      S.cfg.lock = true;
      U = false;
      A.calsrch();
      if (!SRCH) throw new Error('Search modal failed to open');
      const lockedRes = collectSearchMatches();
      if (!lockedRes.isLocked || lockedRes.diaries.length !== 0) {
        throw new Error('Locked diary leaked into search results!');
      }
      console.log('Search respects diary lock when locked: PASS');

      // Unlock and search keyword
      U = true;
      SRCH_Q = '제주도';
      const unlockedRes = collectSearchMatches();
      if (unlockedRes.diaries.length !== 1 || unlockedRes.diaries[0].date !== '2026-11-29') {
        throw new Error('Diary search failed after unlock');
      }
      const { bodyHtml } = searchTabsAndBodyHTML();
      if (!bodyHtml.includes('<mark class="srch-hl">제주도</mark>')) {
        throw new Error('Search keyword highlight missing');
      }
      console.log('Diary search & highlight after unlock: PASS');

      // Schedule search
      SRCH_Q = '테스트 일정';
      const itemRes = collectSearchMatches();
      if (itemRes.items.length < 1) throw new Error('Schedule search failed');
      console.log('Schedule search match count:', itemRes.items.length);

      A.srch_close();
      if (SRCH !== false) throw new Error('Search failed to close');
      console.log('Search close: PASS');

      // Period filter & D-Day tests
      A.calsrch();
      SRCH_Q = '';
      A.srch_per({ p: 'year' });
      const yearEmptyRes = collectSearchMatches();
      if (!yearEmptyRes.hasRange || yearEmptyRes.diaries.length !== 0 || yearEmptyRes.items.length !== 0) {
        throw new Error('Empty query with period filter should not dump all data');
      }
      SRCH_Q = '제주도';
      const yearWithQ = collectSearchMatches();
      if (yearWithQ.diaries.length !== 1) throw new Error('Period filter with query failed');
      SRCH_Q = '';
      A.srch_per({ p: 'all' });
      A.srch_close();

      S.ddays.push({ id: 'dd1', title: '연말 여행', date: '2026-12-25', repeatYear: false });
      const nd = nearestDday();
      if (!nd || nd.title !== '연말 여행') throw new Error('D-Day nearest failed');
      console.log('D-Day nearest:', nd.title, nd.label);
    })()
  `, ctx);

  console.log('\n=======================================');
  console.log('ALL INTEGRATION TESTS PASSED 100%!');
  console.log('=======================================');
  process.exit(0);
}

runTest().catch(e => {
  console.error('Test crashed:', e);
  process.exit(1);
});
