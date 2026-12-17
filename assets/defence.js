/* Defence builder: habits strengthen rings; a simulated attack tests them. */
(function () {
  'use strict';
  const { $, $$ } = B;
  const L = [
    ['People', 'the message or call', [['pause', 'I check before acting on urgent messages', 'I call back or open the official app first.'], ['otp', 'I never share an OTP, PIN or password', 'Not with "bank staff", police or friends.']]],
    ['Network', 'your connection', [['wifi', 'My Wi-Fi uses WPA2 or WPA3 with a new router password', 'The factory password is changed.'], ['public', 'I avoid banking on public Wi-Fi', 'I use mobile data for anything sensitive.']]],
    ['Device', 'your phone and computer', [['update', 'Automatic updates are on', 'Phone, computer, browser and apps.'], ['stores', 'I install apps only from official stores', 'No files from chats or random sites.']]],
    ['Account', 'your logins', [['unique', 'Each important account has its own password', 'A password manager remembers them.'], ['mfa', 'Email and banking use a passkey or second step', 'An authenticator app or passkey where offered.']]],
    ['Backup', 'your files', [['backup', 'I keep a backup that is not always connected', 'A drive or a cloud copy with version history.'], ['restore', 'I have tried restoring from it', 'An untested backup is only a hope.']]]
  ];
  const on = B.store.get('habits', {});
  $('#layers').innerHTML = L.map((l, i) => `<div class="layer" data-l="${i}"><h3>${l[0]} <small>${l[1]}</small></h3>${l[2].map(h =>
    `<label class="habit"><input type="checkbox" id="h-${h[0]}" data-h="${h[0]}"${on[h[0]] ? ' checked' : ''}><span>${h[1]}<small>${h[2]}</small></span></label>`).join('')}</div>`).join('');

  const rings = $$('.ring');
  const strength = i => L[i][2].filter(h => on[h[0]]).length;
  let shown = 0;
  function paint() {
    const n = Object.values(on).filter(Boolean).length, score = n * 10;
    rings.forEach((r, i) => { r.classList.toggle('full', strength(i) === 2); r.classList.toggle('half', strength(i) === 1); r.classList.remove('hit'); });
    const from = shown, t0 = performance.now(); shown = score;
    const el = $('#score');
    if (!B.motion()) el.textContent = score;
    else (function f(now) { const p = Math.max(0, Math.min(1, (now - t0) / 500)); el.textContent = Math.round(from + (score - from) * p); if (p < 1) requestAnimationFrame(f); })(t0);
    el.className = score >= 80 ? 'mint' : score >= 40 ? 'amber' : 'red';
    let next = null;
    for (let i = L.length - 1; i >= 0 && !next; i--) if (strength(i) === 0) next = L[i];
    for (let i = L.length - 1; i >= 0 && !next; i--) if (strength(i) === 1) next = L[i];
    const tip = next && next[2].find(h => !on[h[0]]);
    $('#verdict').textContent = !tip ? 'Full wall. Review it every few months, attacks change.'
      : `${score >= 80 ? 'Strong.' : score >= 40 ? 'Getting there.' : 'Wide open.'} Next best fix: ${tip[1].replace(/^I /, '').replace(/^\w/, c => c.toUpperCase())}.`;
  }
  $('#layers').addEventListener('change', e => {
    const key = e.target.dataset.h; if (!key) return;
    on[key] = e.target.checked; B.store.set('habits', on);
    if (on[key]) B.award('habit-' + key, 5, 'Wall strengthened');
    if (Object.values(on).filter(Boolean).length === 10) B.confetti();
    reset(); paint();
  });
  function focusLayer(i) {
    $$('.layer').forEach((l, n) => l.classList.toggle('focus', n === i));
    $$('.layer')[i].scrollIntoView({ behavior: B.motion() ? 'smooth' : 'auto', block: 'center' });
  }
  rings.forEach(r => r.addEventListener('click', () => focusLayer(+r.dataset.r)));

  /* attack: a ring with both habits always stops it, one habit stops it half the time */
  const dot = $('#intruder'), core = $('#core'), msg = $('#attackMsg'), btn = $('#attackBtn');
  const R = [234, 192, 150, 108, 66];
  let raf = 0;
  function reset() { cancelAnimationFrame(raf); dot.setAttribute('cx', -40); dot.setAttribute('cy', -40); core.classList.remove('lost'); btn.disabled = false; }
  btn.addEventListener('click', () => {
    reset(); paint(); btn.disabled = true;
    const names = ['A phishing call', 'A rogue Wi-Fi attack', 'A malicious app', 'A stolen password', 'Ransomware'];
    let stopAt = -1;
    for (let i = 0; i < 5; i++) { const s = strength(i); if (s === 2 || (s === 1 && Math.random() < .5)) { stopAt = i; break; } }
    const end = stopAt < 0 ? 0 : R[stopAt] + 15;
    const angle = Math.random() * Math.PI * 2, start = 262, dur = 600 + (start - end) * 6, t0 = performance.now();
    msg.textContent = 'Intruder inbound…';
    function finish() {
      btn.disabled = false;
      if (stopAt < 0) { core.classList.add('lost'); msg.innerHTML = '<b class="red">Breached.</b> Every layer let it through. Switch on a habit and try again.'; }
      else { rings[stopAt].classList.add('hit'); setTimeout(() => rings[stopAt].classList.remove('hit'), 700); msg.innerHTML = `<b class="mint">Stopped at the ${L[stopAt][0].toLowerCase()} layer.</b> ${stopAt ? names[stopAt - 1] + ' got past the outer ' + (stopAt === 1 ? 'ring' : 'rings') + ', which is why layers matter.' : 'The first ring held.'}`; }
      B.award('attack-test', 5, 'You tested your wall');
    }
    const place = r => { dot.setAttribute('cx', 260 + Math.cos(angle) * r); dot.setAttribute('cy', 260 + Math.sin(angle) * r); };
    if (!B.motion()) { place(end); finish(); return; }
    (function f(now) {
      const p = Math.max(0, Math.min(1, (now - t0) / dur));
      place(start + (end - start) * p * p);
      if (p < 1) raf = requestAnimationFrame(f); else finish();
    })(t0);
  });
  paint();
})();
