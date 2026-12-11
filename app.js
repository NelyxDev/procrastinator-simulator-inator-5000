(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const MP3 = [
    ['dio-wryyyyyy', 'DIO – WRYYYY'], ['dio-timemovesagain', 'DIO – Time moves again'], ['twitter-sound', 'Twitter'],
    ['messenger-notification-android-iphone', 'Messenger'], ['magic-mirror-terraria', 'Terraria – Magic Mirror'],
    ['steam_notification', 'Steam'], ['android-notification-loud', 'Android (loud)'], ['samsung-spaceline-notification', 'Samsung Spaceline'],
    ['formula-1-radio-notification', 'Formula 1 radio'], ['whatsapp-notification-sound-meme', 'WhatsApp (meme)'],
    ['fears-to-fathom-notification-sound', 'Fears to Fathom'], ['snapchat-message', 'Snapchat'], ['notification_o14egLP', 'Generic notification'],
    ['discord-notification', 'Discord'], ['baka-cirno', 'Baka (Cirno)'], ['when-someone-is-suspicious', 'Suspicious'], ['luigi-scream', 'Luigi scream']
  ];
  const DEF = { lang: 'pt', personality: 'random', intervalSec: 900, sessionMin: 0, endAt: 0, stack: false,
    soundOn: false, mute: false, volume: 60, notifySound: 'random', dismissSound: 'synth',
    running: false, nextAt: 0, lastFired: 0, history: [], recent: [] };
  let S = Object.assign({}, DEF);
  try { Object.assign(S, JSON.parse(localStorage.getItem('pe-settings') || '{}')); } catch (e) {}
  if (S.intervalMin) { S.intervalSec = S.intervalMin * 60; delete S.intervalMin; }
  let reg = null;

  function save() {
    try { localStorage.setItem('pe-settings', JSON.stringify(S)); } catch (e) {}
    const w = (reg && reg.active) || (navigator.serviceWorker && navigator.serviceWorker.controller);
    if (w) w.postMessage({ type: 'SETTINGS', settings: S });
  }

  // ---------- sound ----------
  function src(choice, fallback) {
    if (choice === 'random') return 'sounds/mp3/' + MP3[Math.floor(Math.random() * MP3.length)][0] + '.mp3';
    if (choice === 'synth') return 'sounds/' + fallback + '.wav';
    return 'sounds/mp3/' + choice + '.mp3';
  }
  function playSrc(url, force) {
    if (S.mute || (!force && !S.soundOn)) return;
    const a = new Audio(url); a.volume = Math.min(1, Math.max(0, S.volume / 100));
    a.play().catch(() => {});
  }
  const play = (kind, force) => {
    if (kind === 'notify') return playSrc(src(S.notifySound, 'notify'), force);
    if (kind === 'dismiss') return playSrc(src(S.dismissSound, 'dismiss'), force);
    playSrc('sounds/click.wav', force);
  };

  // ---------- messages ----------
  function pickMessage() {
    const lang = PE_MESSAGES[S.lang] ? S.lang : 'pt';
    const cats = Object.keys(PE_MESSAGES[lang]);
    const cat = S.personality === 'random' ? cats[Math.floor(Math.random() * cats.length)] : S.personality;
    const list = PE_MESSAGES[lang][cat];
    const pool = list.filter((m) => !S.recent.includes(m));
    const arr = pool.length ? pool : list;
    const m = arr[Math.floor(Math.random() * arr.length)];
    S.recent = [m].concat(S.recent).slice(0, 10);
    return m;
  }

  // ---------- notifications ----------
  async function notify(body, isTest) {
    const now = Date.now();
    if (!isTest && now - S.lastFired < 200) return; // duplicate guard (allows 1s intervals)
    S.lastFired = now;
    S.history = [{ t: now, m: body }].concat(S.history).slice(0, 10);
    let shown = false;
    if ('Notification' in window && Notification.permission === 'granted') {
      const opts = { body, tag: S.stack ? 'pe-' + now : 'pe-nag', renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' };
      try { const r = reg || (await navigator.serviceWorker.ready); await r.showNotification('Procrastination Engine', opts); shown = true; }
      catch (e) { try { new Notification('Procrastination Engine', opts); shown = true; } catch (e2) {} }
    }
    play('notify');
    save(); renderHistory();
    if (!shown) $('status').textContent = '⚠️ No system notification (permission missing?): ' + body;
  }

  const endTimes = () => { S.nextAt = Date.now() + S.intervalSec * 1000; };
  function startSession() { S.endAt = S.sessionMin > 0 ? Date.now() + S.sessionMin * 60000 : 0; }
  function stop() { S.running = false; S.endAt = 0; save(); renderRun(); }
  function tick() {
    if (!S.running) return;
    const now = Date.now();
    if (S.endAt && now >= S.endAt) {
      notify(S.lang === 'en' ? "SESSION OVER. NOW GO DO REAL THINGS 🏁🎉😤" : "SESSÃO ACABOU. AGORA VAI FAZER COISA DE VERDADE 🏁🎉😤", true);
      return stop();
    }
    if (now >= S.nextAt) { notify(pickMessage(), false); endTimes(); save(); }
    renderNext();
  }
  setInterval(tick, 250);
  document.addEventListener('visibilitychange', tick);

  // ---------- UI ----------
  function fmt(sec) { sec = Math.max(0, Math.ceil(sec)); const m = Math.floor(sec / 60); return m ? m + 'm ' + (sec % 60) + 's' : sec + 's'; }
  function renderPerm() {
    const el = $('perm'), help = $('permHelp'), btn = $('askPerm');
    if (!('Notification' in window)) {
      el.textContent = '❌ This browser has no Notification API.';
      help.textContent = 'On iPhone/iPad, add the app to the Home Screen first (iOS 16.4+), then open it from there.';
      btn.hidden = true; return;
    }
    const p = Notification.permission;
    btn.hidden = p !== 'default';
    el.textContent = { granted: '✅ Granted', denied: '🚫 Blocked', default: '❓ Not asked yet' }[p];
    help.textContent = p === 'denied' ? 'Blocked. Re-enable in the site/app settings of your browser or OS, then reload.' :
      p === 'default' ? 'Click the button; the browser will ask you.' : 'Do Not Disturb/Focus modes can silence them. At very short intervals the OS may throttle or merge notifications.';
  }
  function renderNext() {
    if (!S.running) { $('next').textContent = ''; return; }
    let t = 'Next nag in ' + fmt((S.nextAt - Date.now()) / 1000);
    if (S.endAt) t += ' · session ends in ' + fmt((S.endAt - Date.now()) / 1000);
    $('next').textContent = t + ' (counts only while the app is alive)';
  }
  function renderHistory() {
    const ul = $('history'); ul.innerHTML = '';
    if (!S.history.length) { ul.innerHTML = '<li>Nothing yet. Suspiciously peaceful.</li>'; return; }
    S.history.forEach((h) => {
      const li = document.createElement('li'); li.textContent = h.m + ' ';
      const s = document.createElement('small'); s.textContent = new Date(h.t).toLocaleTimeString();
      li.appendChild(s); ul.appendChild(li);
    });
  }
  function renderRun() {
    const b = $('toggle'); b.textContent = S.running ? '⏹ STOP' : '▶ START'; b.classList.toggle('on', S.running);
    $('status').textContent = S.running ? 'Engine running. Resistance is futile. 😈' : 'Idle. Your excuses are safe. For now.';
    renderNext();
  }
  function fillSelect(id, extra) {
    const sel = $(id); sel.innerHTML = '';
    extra.concat(MP3).forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; sel.appendChild(o); });
  }
  function setInterval_() {
    const v = Math.max(1, Math.floor(+$('ivVal').value || 1)), u = +$('ivUnit').value;
    S.intervalSec = v * u; if (S.running) endTimes(); save(); renderNext();
  }
  function showInterval() {
    const s = S.intervalSec, u = s % 3600 === 0 ? 3600 : s % 60 === 0 ? 60 : 1;
    $('ivUnit').value = String(u); $('ivVal').value = s / u;
  }
  function bind() {
    fillSelect('notifySound', [['random', '🎲 Random (all)'], ['synth', '🔔 Built-in blip']]);
    fillSelect('dismissSound', [['synth', '🔔 Built-in blip']]);
    $('lang').value = S.lang; $('personality').value = S.personality; showInterval();
    $('session').value = S.sessionMin; $('stack').checked = S.stack;
    $('soundOn').checked = S.soundOn; $('mute').checked = S.mute; $('volume').value = S.volume;
    $('notifySound').value = S.notifySound; $('dismissSound').value = S.dismissSound;
    $('lang').onchange = (e) => { S.lang = e.target.value; play('click'); save(); };
    $('personality').onchange = (e) => { S.personality = e.target.value; play('click'); save(); };
    $('ivVal').oninput = setInterval_; $('ivUnit').onchange = setInterval_;
    $('session').oninput = (e) => {
      S.sessionMin = Math.max(0, +e.target.value || 0);
      if (S.running) startSession(); // editing while running restarts the countdown
      save(); renderNext();
    };
    $('stack').onchange = (e) => { S.stack = e.target.checked; save(); };
    $('soundOn').onchange = (e) => { S.soundOn = e.target.checked; save(); play('click'); };
    $('mute').onchange = (e) => { S.mute = e.target.checked; save(); };
    $('volume').oninput = (e) => { S.volume = +e.target.value; save(); };
    $('notifySound').onchange = (e) => { S.notifySound = e.target.value; save(); play('notify', true); };
    $('dismissSound').onchange = (e) => { S.dismissSound = e.target.value; save(); play('dismiss', true); };
    $('testSound').onclick = () => play('notify', true);
    $('test').onclick = async () => {
      play('click');
      if ('Notification' in window && Notification.permission === 'default') await askPerm();
      notify(pickMessage(), true);
    };
    $('askPerm').onclick = askPerm;
    $('clearHist').onclick = () => { S.history = []; save(); renderHistory(); play('click'); };
    $('toggle').onclick = async () => {
      if (S.running) { play('click'); return stop(); }
      S.running = true; play('click');
      if ('Notification' in window && Notification.permission === 'default') await askPerm();
      endTimes(); startSession(); registerPeriodic(); save(); renderRun();
    };
    renderPerm(); renderHistory(); renderRun();
  }
  async function askPerm() { try { await Notification.requestPermission(); } catch (e) {} renderPerm(); }

  // ---------- PWA ----------
  async function registerPeriodic() {
    try {
      const r = await navigator.serviceWorker.ready;
      if ('periodicSync' in r) await r.periodicSync.register('pe-nag', { minInterval: S.intervalSec * 1000 });
    } catch (e) { /* best effort */ }
  }
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('install').hidden = false; });
  window.addEventListener('appinstalled', () => { $('install').hidden = true; $('installHelp').textContent = 'Installed! 🎉'; });
  $('install').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('install').hidden = true; };
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('installHelp').textContent = standalone ? 'Running as an installed app. 👍' :
    'No install button? Chrome/Edge: install icon in the address bar or menu · Android: "Install app" · iOS Safari: Share → "Add to Home Screen".';

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then((r) => {
      reg = r; save();
      const offer = (w) => { $('update').hidden = false; $('reload').onclick = () => w.postMessage({ type: 'SKIP_WAITING' }); };
      if (r.waiting && navigator.serviceWorker.controller) offer(r.waiting);
      r.addEventListener('updatefound', () => {
        const w = r.installing;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
      });
      if (S.running) registerPeriodic();
    }).catch((e) => console.warn('SW registration failed', e));
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'NOTIF_DISMISSED') play('dismiss'); });
  }
  bind();
})();
