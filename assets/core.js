/* Shared behaviour: settings, progress, search, background and small animation helpers. */
(function () {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  const store = {
    get(k, d) { try { const v = localStorage.getItem('bastion.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('bastion.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const B = window.B = { $, $$, store, esc };

  /* theme and motion */
  const savedTheme = store.get('theme', null);
  if (savedTheme) root.setAttribute('data-theme', savedTheme);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let motion = store.get('motion', !reduced);
  root.dataset.motion = motion ? 'on' : 'off';
  const redraws = [];
  B.motion = () => motion;
  B.color = n => getComputedStyle(root).getPropertyValue('--' + n).trim();
  const redrawAll = () => redraws.forEach(f => f());
  new MutationObserver(redrawAll).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });

  $('#themeBtn').addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next); store.set('theme', next);
  });
  $('#motionBtn').addEventListener('click', () => {
    motion = !motion; store.set('motion', motion);
    root.dataset.motion = motion ? 'on' : 'off';
    B.toast(motion ? 'Animations playing' : 'Animations paused');
  });
  const nav = $('#nav'), menuBtn = $('#menuBtn');
  menuBtn.addEventListener('click', () => menuBtn.setAttribute('aria-expanded', nav.classList.toggle('open')));

  /* canvas helper: sizes for the screen, runs only while visible and animating */
  B.canvas = function (cv, draw) {
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, raf = 0, last = 0, t = 0, visible = true;
    function size() {
      const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      paint(0);
    }
    function paint(dt) { if (w && h) draw(ctx, w, h, t, dt); }
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
      paint(dt);
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      cancelAnimationFrame(raf); raf = 0;
      if (motion && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
      else paint(0);
    }
    new ResizeObserver(size).observe(cv);
    new IntersectionObserver(e => { visible = e[0].isIntersecting; sync(); }).observe(cv);
    document.addEventListener('visibilitychange', sync);
    redraws.push(sync);
    size(); sync();
    return { redraw: () => paint(0) };
  };

  /* drifting network behind every page, with packets running along the links */
  (function () {
    const nodes = [], packets = [];
    B.canvas($('#mesh'), (c, w, h, t, dt) => {
      const want = Math.min(70, Math.round(w * h / 22000));
      while (nodes.length < want) nodes.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * 14, vy: (Math.random() - .5) * 14 });
      nodes.length = want;
      c.clearRect(0, 0, w, h);
      const line = B.color('line'), blue = B.color('blue'), red = B.color('red');
      const links = [];
      for (const n of nodes) {
        n.x = (n.x + n.vx * dt + w) % w; n.y = (n.y + n.vy * dt + h) % h;
      }
      c.lineWidth = 1; c.strokeStyle = line;
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 140) { c.globalAlpha = 1 - d / 140; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); links.push([a, b]); }
      }
      c.globalAlpha = .7; c.fillStyle = blue;
      for (const n of nodes) { c.beginPath(); c.arc(n.x, n.y, 1.6, 0, 7); c.fill(); }
      if (dt && links.length && packets.length < 9 && Math.random() < .06) {
        const l = links[Math.random() * links.length | 0];
        packets.push({ a: l[0], b: l[1], p: 0, bad: Math.random() < .22 });
      }
      for (let i = packets.length - 1; i >= 0; i--) {
        const k = packets[i]; k.p += dt * 1.1;
        if (k.p >= 1) { packets.splice(i, 1); continue; }
        c.globalAlpha = 1; c.fillStyle = k.bad ? red : blue;
        c.beginPath(); c.arc(k.a.x + (k.b.x - k.a.x) * k.p, k.a.y + (k.b.y - k.a.y) * k.p, 2.6, 0, 7); c.fill();
      }
      c.globalAlpha = 1;
    });
  })();

  /* toast */
  let toastTimer;
  B.toast = msg => {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };

  /* progress and ranks */
  const RANKS = [[0, 'Rookie'], [40, 'Analyst'], [100, 'Defender'], [170, 'Guardian']];
  let earned = store.get('xp', {});
  const total = () => Object.values(earned).reduce((a, b) => a + b, 0);
  const rankOf = x => RANKS.filter(r => x >= r[0]).pop()[1];
  function paintRank() {
    const x = total(), i = RANKS.findIndex(r => r[1] === rankOf(x)), next = RANKS[i + 1];
    $('#rankName').textContent = rankOf(x);
    $('#rankXp').textContent = x + ' XP';
    $('.rank-ring').style.setProperty('--p', next ? Math.round((x - RANKS[i][0]) / (next[0] - RANKS[i][0]) * 100) : 100);
  }
  B.rank = () => ({ xp: total(), name: rankOf(total()) });
  B.award = (key, pts, label) => {
    if (earned[key]) return;
    const before = rankOf(total());
    earned[key] = pts; store.set('xp', earned); paintRank();
    const chip = $('.rank'); chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump');
    if (rankOf(total()) !== before) { B.toast('Rank up: you are now ' + rankOf(total())); B.confetti(); }
    else if (label) B.toast('+' + pts + ' XP  ' + label);
  };
  paintRank();

  B.confetti = () => {
    if (!motion) return;
    const cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv);
    const c = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
    const cols = ['blue', 'mint', 'amber', 'red'].map(B.color);
    const bits = Array.from({ length: 140 }, (_, i) => ({ x: innerWidth / 2, y: innerHeight * .65, vx: (Math.random() - .5) * 15, vy: -Math.random() * 16 - 4, c: cols[i % 4], r: Math.random() * 6 }));
    let n = 0;
    (function f() {
      c.clearRect(0, 0, cv.width, cv.height);
      for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += .42; b.vx *= .985; b.r += .2; c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = b.c; c.fillRect(-4, -3, 9, 6); c.restore(); }
      if (++n < 110) requestAnimationFrame(f); else cv.remove();
    })();
  };

  /* copy buttons */
  B.copy = (text, fallbackEl) => {
    const fail = () => {
      if (fallbackEl) { const r = document.createRange(); r.selectNodeContents(fallbackEl); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      B.toast('Select the text and copy it');
    };
    try { navigator.clipboard.writeText(text).then(() => B.toast('Copied'), fail); } catch (e) { fail(); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]');
    if (b) B.copy(b.dataset.copy, b.previousElementSibling);
  });

  /* scroll progress, reveals, count-ups, pointer spotlight */
  const bar = $('.progress i');
  const onScroll = () => { const m = root.scrollHeight - innerHeight; bar.style.transform = `scaleX(${m > 0 ? Math.min(1, scrollY / m) : 0})`; };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  function countUp(el) {
    const end = parseFloat(el.dataset.count), dp = (el.dataset.count.split('.')[1] || '').length, start = performance.now();
    if (!motion) return;
    (function f(now) {
      const p = Math.min(1, Math.max(0, (now - start) / 1500)), v = end * (1 - Math.pow(1 - p, 3));
      el.textContent = (el.dataset.pre || '') + v.toFixed(dp) + (el.dataset.post || '');
      if (p < 1) requestAnimationFrame(f);
    })(start);
  }
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target; io.unobserve(el);
    el.classList.add(el.classList.contains('pre') ? 'in' : 'grow');
    $$('[data-count]', el).forEach(countUp);
  }), { rootMargin: '0px 0px -8% 0px' });
  B.reveal = (els) => els.forEach((el, i) => {
    if (motion && el.getBoundingClientRect().top > innerHeight) { el.classList.add('pre'); el.style.transitionDelay = (i % 3) * 90 + 'ms'; }
    el.addEventListener('transitionend', () => { el.style.transitionDelay = ''; }, { once: true });
    io.observe(el);
  });
  B.reveal($$('[data-reveal]'));

  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.card'); if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', e.clientX - r.left + 'px');
    c.style.setProperty('--my', e.clientY - r.top + 'px');
  }, { passive: true });

  /* command palette */
  const ITEMS = [
    ['Home', 'page', 'index.html'], ['Threat atlas', 'page', 'threats.html'], ['Defence builder', 'page', 'defence.html'],
    ['Cyber lab', 'page', 'lab.html'], ['Arcade', 'page', 'arcade.html'], ['Get help now', 'page', 'help.html'],
    ['Phishing', 'threat', 'threats.html#phishing'], ['Ransomware', 'threat', 'threats.html#ransomware'], ['Digital arrest and deepfake calls', 'threat', 'threats.html#impersonation'],
    ['SQL injection', 'threat', 'threats.html#sqli'], ['DDoS', 'threat', 'threats.html#ddos'], ['Man in the middle', 'threat', 'threats.html#mitm'],
    ['Password analyser', 'tool', 'lab.html#password'], ['Hash visualiser', 'tool', 'lab.html#hash'], ['Encryption playground', 'tool', 'lab.html#encrypt'],
    ['Link inspector', 'tool', 'lab.html#link'], ['Training terminal', 'tool', 'lab.html#terminal'],
    ['Phish or real', 'game', 'arcade.html#inbox'], ['Firewall defender', 'game', 'arcade.html#firewall'], ['Quiz and certificate', 'game', 'arcade.html#quiz'],
    ['Switch light or dark theme', 'action', '#theme'], ['Play or pause animations', 'action', '#motion']
  ];
  const dlg = $('#cmd'), input = $('#cmdInput'), list = $('#cmdList');
  let found = [], sel = 0;
  function renderCmd() {
    const q = input.value.trim().toLowerCase();
    found = ITEMS.filter(i => (i[0] + ' ' + i[1]).toLowerCase().includes(q));
    sel = Math.max(0, Math.min(sel, found.length - 1));
    list.innerHTML = found.map((i, n) => `<li data-n="${n}" aria-selected="${n === sel}">${i[0]}<small>${i[1]}</small></li>`).join('') || '<li>No matches. Try another word.</li>';
    const cur = list.children[sel]; if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  function run(item) {
    if (!item) return;
    dlg.close();
    if (item[2] === '#theme') $('#themeBtn').click();
    else if (item[2] === '#motion') $('#motionBtn').click();
    else location.href = item[2];
  }
  function openCmd() { if (dlg.open) return; input.value = ''; sel = 0; renderCmd(); dlg.showModal(); input.focus(); }
  $('#cmdBtn').addEventListener('click', openCmd);
  input.addEventListener('input', () => { sel = 0; renderCmd(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { sel = (sel + 1) % Math.max(1, found.length); renderCmd(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sel = (sel - 1 + found.length) % Math.max(1, found.length); renderCmd(); e.preventDefault(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(found[sel]); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('li[data-n]'); if (li) run(found[+li.dataset.n]); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); }
  });

  const page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  if (['threats', 'defence', 'lab', 'arcade', 'help'].includes(page)) B.award('visit-' + page, 5);
})();
