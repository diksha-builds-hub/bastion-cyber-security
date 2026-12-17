/* Home: boot intro, attack globe, ticker and the scroll-driven attack chain. */
(function () {
  'use strict';
  const { $, $$ } = B;

  /* short intro, once per visit */
  const boot = $('#boot');
  let seen = false;
  try { seen = sessionStorage.getItem('bastion.boot'); sessionStorage.setItem('bastion.boot', '1'); } catch (e) { seen = true; }
  if (!seen && B.motion()) {
    boot.hidden = false;
    const done = () => { boot.classList.add('done'); setTimeout(() => boot.remove(), 600); };
    boot.addEventListener('click', done); setTimeout(done, 1500);
  }

  const words = ['Phishing', 'Passkeys', 'Ransomware', 'Encryption', 'Zero-day', 'Firewall', 'Deepfake', 'Backups', 'Botnet', 'Patching', 'Spyware', 'Zero trust'];
  const html = words.map((w, i) => `<span class="${i % 2 ? '' : 't'}">${w}</span>`).join('');
  $('#ticker').innerHTML = html + html;
  $('#searchCard').addEventListener('click', () => $('#cmdBtn').click());

  /* globe */
  const rad = Math.PI / 180;
  const vec = (lat, lon) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
  const dots = [];
  for (let i = 0; i < LAND.length; i += 2) dots.push(vec(LAND[i] / 10, LAND[i + 1] / 10));
  const hubs = [[28.6, 77.2], [19.1, 72.9], [13, 77.6], [1.35, 103.8], [35.7, 139.7], [-33.9, 151.2], [25.2, 55.3], [51.5, -.1], [50.1, 8.7], [-1.3, 36.8], [6.5, 3.4], [40.7, -74], [37.8, -122.4], [-23.5, -46.6], [19.4, -99.1], [55.8, 37.6]].map(h => vec(h[0], h[1]));
  const KINDS = [['phishing wave', 'mail gateway'], ['password stuffing', 'login page'], ['ransomware loader', 'file server'], ['DDoS flood', 'web server'], ['SQL injection', 'database API'], ['exploit probe', 'VPN gateway']];
  let rotY = -75 * rad, tilt = 18 * rad, shields = true, arcs = [], bursts = [], clock = 0;
  const count = { sent: 0, blocked: 0, hit: 0 };
  const feed = $('#feed');

  function log(text, cls) {
    const li = document.createElement('li');
    li.innerHTML = `<b class="${cls}">${cls === 'mint' ? 'BLOCKED' : cls === 'red' ? 'BREACH ' : 'INCOMING'}</b>  ${text}`;
    feed.prepend(li);
    while (feed.children.length > 4) feed.lastChild.remove();
  }
  function slerp(a, b, t) {
    const d = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), o = Math.acos(d), s = Math.sin(o) || 1;
    const p = Math.sin((1 - t) * o) / s, q = Math.sin(t * o) / s;
    return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
  }
  function launch(start) {
    const a = hubs[Math.random() * hubs.length | 0];
    let b = a; while (b === a) b = hubs[Math.random() * hubs.length | 0];
    const ang = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    const k = KINDS[Math.random() * KINDS.length | 0];
    arcs.push({ a, b, t: start || 0, h: .08 + ang * .16, speed: .34 + Math.random() * .2, k });
    count.sent++; show();
  }
  function show() { $('#tSent').textContent = count.sent; $('#tBlocked').textContent = count.blocked; $('#tHit').textContent = count.hit; }
  function turn(p) {
    const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(tilt), sx = Math.sin(tilt);
    const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy;
    return [x, p[1] * cx - z * sx, p[1] * sx + z * cx];
  }
  const point = (arc, t) => { const p = slerp(arc.a, arc.b, t), k = 1 + arc.h * Math.sin(Math.PI * t); return turn([p[0] * k, p[1] * k, p[2] * k]); };
  const seen3 = p => p[2] > 0 || Math.hypot(p[0], p[1]) > 1;

  for (let i = 0; i < 6; i++) launch(Math.random() * .6);
  log('monitoring started', 'amber');

  let drag = null, velocity = 0;
  const cv = $('#globe');
  const globe = B.canvas(cv, (c, w, h, t, dt) => {
    const R = Math.min(w, h) * .41, X = w / 2, Y = h / 2;
    const blue = B.color('blue'), red = B.color('red'), mint = B.color('mint'), line = B.color('line'), panel = B.color('panel'), bg = B.color('bg');
    if (dt) {
      if (!drag) { rotY += dt * .09 + velocity; velocity *= .93; }
      clock += dt;
      if (clock > .55 && arcs.length < 11) { clock = 0; launch(); }
    }
    c.clearRect(0, 0, w, h);
    let g = c.createRadialGradient(X, Y, R * .8, X, Y, R * 1.22);
    g.addColorStop(0, shields ? blue : red); g.addColorStop(1, 'transparent');
    c.globalAlpha = .22; c.fillStyle = g; c.beginPath(); c.arc(X, Y, R * 1.22, 0, 7); c.fill();
    g = c.createRadialGradient(X - R * .4, Y - R * .4, R * .1, X, Y, R);
    g.addColorStop(0, panel); g.addColorStop(1, bg);
    c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill();

    c.fillStyle = blue;
    const s = Math.max(1.2, R / 130);
    for (const d of dots) {
      const p = turn(d); if (p[2] < 0) continue;
      c.globalAlpha = .18 + p[2] * .72;
      c.fillRect(X + p[0] * R - s / 2, Y - p[1] * R - s / 2, s, s);
    }
    /* radar sweep and orbit ring */
    c.globalAlpha = .5; c.strokeStyle = line; c.lineWidth = 1;
    c.beginPath(); c.arc(X, Y, R * 1.13, 0, 7); c.stroke();
    c.strokeStyle = shields ? mint : red; c.lineWidth = 2; c.globalAlpha = .9;
    c.beginPath(); c.arc(X, Y, R * 1.13, t * .9, t * .9 + .8); c.stroke();

    for (let i = arcs.length - 1; i >= 0; i--) {
      const arc = arcs[i];
      arc.t += dt * arc.speed;
      const end = shields ? .76 : 1;
      if (arc.t >= end) {
        const at = slerp(arc.a, arc.b, end), k = 1 + arc.h * Math.sin(Math.PI * end);
        bursts.push({ p: [at[0] * k, at[1] * k, at[2] * k], age: 0, ok: shields });
        if (shields) { count.blocked++; log(`${arc.k[0]} at ${arc.k[1]}`, 'mint'); }
        else { count.hit++; log(`${arc.k[0]} reached ${arc.k[1]}`, 'red'); }
        arcs.splice(i, 1); show(); continue;
      }
      const from = Math.max(0, arc.t - .34);
      c.strokeStyle = red; c.lineWidth = 2.6;
      let prev = null;
      for (let n = 0; n <= 24; n++) {
        const p = point(arc, from + (arc.t - from) * n / 24);
        if (prev && seen3(p) && seen3(prev)) {
          c.globalAlpha = n / 24; c.beginPath(); c.moveTo(X + prev[0] * R, Y - prev[1] * R); c.lineTo(X + p[0] * R, Y - p[1] * R); c.stroke();
        }
        prev = p;
      }
      if (seen3(prev)) { c.globalAlpha = 1; c.fillStyle = red; c.beginPath(); c.arc(X + prev[0] * R, Y - prev[1] * R, 3, 0, 7); c.fill(); }
      const dest = turn(arc.b);
      if (dest[2] > 0) { c.globalAlpha = .9; c.fillStyle = mint; c.beginPath(); c.arc(X + dest[0] * R, Y - dest[1] * R, 2.6, 0, 7); c.fill(); }
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.age += dt;
      if (b.age > .9) { bursts.splice(i, 1); continue; }
      const p = turn(b.p); if (!seen3(p)) continue;
      const x = X + p[0] * R, y = Y - p[1] * R, r = 5 + b.age * 26;
      c.globalAlpha = 1 - b.age / .9; c.strokeStyle = b.ok ? blue : red; c.lineWidth = 2; c.beginPath();
      if (b.ok) { for (let n = 0; n <= 6; n++) { const a = n * Math.PI / 3; c[n ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } }
      else c.arc(x, y, r, 0, 7);
      c.stroke();
    }
    c.globalAlpha = 1;
  });

  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; velocity = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    rotY += dx * .006; velocity = dx * .0012;
    tilt = Math.max(-.9, Math.min(.9, tilt + dy * .004));
    drag = { x: e.clientX, y: e.clientY }; globe.redraw();
  });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { drag = null; }));

  const shieldBtn = $('#shieldBtn');
  shieldBtn.addEventListener('click', () => {
    shields = !shields;
    shieldBtn.setAttribute('aria-pressed', shields);
    shieldBtn.textContent = shields ? 'Shields on. Click to drop them' : 'Shields down. Click to raise them';
    shieldBtn.className = 'btn small ' + (shields ? 'safe' : 'danger');
    $('#status').classList.toggle('off', !shields);
    $('#statusText').textContent = shields ? 'Simulation running, shields up' : 'Simulation running, you are exposed';
    log(shields ? 'shields restored' : 'shields switched off', shields ? 'mint' : 'red');
    B.award('shields', 10, 'You tested the shields');
    globe.redraw();
  });

  /* attack chain */
  const nodes = $$('.n'), links = $$('.link'), guards = $$('.guard'), steps = $$('.chain-step'), packet = $('#packet');
  const at = [[80, 80], [260, 80], [440, 80], [440, 340], [260, 340], [80, 340]];
  let showGuards = false, current = 0;
  function setStep(n) {
    current = n;
    steps.forEach((s, i) => s.classList.toggle('on', i === n));
    nodes.forEach((g, i) => g.classList.toggle('n-on', i <= n + 1));
    links.forEach((l, i) => l.classList.toggle('on', i <= n));
    guards.forEach((g, i) => g.classList.toggle('on', showGuards && i <= n));
    const stop = showGuards ? [(at[n][0] + at[n + 1][0]) / 2, (at[n][1] + at[n + 1][1]) / 2] : at[n + 1];
    packet.style.transform = `translate(${stop[0]}px,${stop[1]}px)`;
  }
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setStep(+e.target.dataset.s); }), { rootMargin: '-55% 0px -35% 0px' });
  steps.forEach(s => spy.observe(s));
  setStep(0);
  $('#guardBtn').addEventListener('click', e => {
    showGuards = !showGuards;
    e.currentTarget.setAttribute('aria-pressed', showGuards);
    e.currentTarget.textContent = showGuards ? 'Hide the defences' : 'Show the defences';
    setStep(current);
  });
})();
