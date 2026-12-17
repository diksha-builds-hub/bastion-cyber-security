/* Arcade: scam inbox, firewall game, quiz with certificate. */
(function () {
  'use strict';
  const { $, $$, esc } = B;

  const tabs = $$('[data-t]'), panels = $$('[data-p]');
  function show(name, setHash) {
    if (!tabs.some(t => t.dataset.t === name)) name = 'inbox';
    tabs.forEach(t => t.setAttribute('aria-selected', t.dataset.t === name));
    panels.forEach(p => { p.hidden = p.dataset.p !== name; });
    if (setHash) history.replaceState(null, '', '#' + name);
    if (name !== 'firewall' && running) end('Paused', 'You left the game. Start again when ready.');
  }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* phish or real: [[text]] marks a red flag */
  const M = [
    { scam: true, via: 'SMS', from: '+91 9XXXX XXXXX', sub: 'Account alert', body: 'Dear customer, your Nimbus Bank KYC [[expires TODAY]]. Update now or your account [[will be blocked]]: [[http://nimbus-kyc-update.example]]', why: ['Deadline and threat to rush you', 'Sent from a personal mobile number', 'The link is not the bank\'s own address'] },
    { scam: false, via: 'SMS', from: 'NMBUSBK', sub: 'Transaction alert', body: 'Rs 450.00 debited from a/c XX2210 at CANTEEN on 14-Dec. If this was not you, call the number printed on the back of your card.', why: ['No link and nothing to type', 'Points you to a number you already hold', 'Does not ask for any secret'] },
    { scam: true, via: 'Chat', from: 'Unknown contact', sub: 'Money request', body: 'Hi beta, this is Uncle. [[My phone broke, this is my new number]]. I am at the hospital, [[send 8,000 by UPI right now]] and [[don\'t call, I can\'t talk]].', why: ['A "new number" you cannot verify', 'Urgent money', 'Stops you from calling to check'] },
    { scam: false, via: 'Email', from: 'library@school.example', sub: 'Book due on Friday', body: 'Your library book "Networks for Beginners" is due this Friday. Renew it at the front desk or return it during lunch break.', why: ['Ordinary, expected and unhurried', 'Nothing to click or pay', 'You can act in person'] },
    { scam: true, via: 'Email', from: 'rewards@parce1point-gifts.example', sub: 'You WON a phone', body: 'Congratulations [[lucky winner]]! You have been selected. Pay only [[Rs 99 delivery fee]] and enter your [[card number and CVV]] to claim.', why: ['A prize you never entered for', 'A small fee to unlock it', 'Asks for card details', 'The sender spells "parcel" with the digit 1'] },
    { scam: true, via: 'Call transcript', from: '"Cyber Crime Officer"', sub: 'Incoming video call', body: 'A parcel with illegal items is in your name. You are under [[digital arrest]]. [[Do not disconnect or tell your family]]. Transfer your savings to the [[government verification account]].', why: ['No such thing as digital arrest', 'Demands secrecy', 'No agency asks you to move money to "verify" it'] },
    { scam: false, via: 'App notification', from: 'CampusMail security', sub: 'New sign-in', body: 'A new sign-in to your account from a Windows laptop. If this was you, no action is needed. If not, open Settings, then Security, inside the app.', why: ['Informs, does not frighten', 'No link: sends you to settings you open yourself', 'Asks for nothing'] },
    { scam: true, via: 'SMS', from: '+91 8XXXX XXXXX', sub: 'Electricity notice', body: 'Your power will be [[disconnected tonight at 9.30 PM]] as last bill was not updated. Call officer immediately and [[install the support app]] he sends.', why: ['Same-night threat', 'Random number posing as an officer', 'A "support app" hands over control of your phone'] }
  ];
  let order = shuffle(M), i = 0, score = 0, streak = 0;
  const area = $('#mArea');
  const marks = s => esc(s).replace(/\[\[(.+?)\]\]/g, '<mark>$1</mark>');
  function message() {
    const m = order[i];
    $('#mNum').textContent = i + 1; $('#mScore').textContent = score; $('#mStreak').textContent = streak;
    area.innerHTML = `<div class="msg"><div class="msg-head"><small>${m.via} from ${esc(m.from)}</small><b>${esc(m.sub)}</b></div><div class="msg-body">${marks(m.body)}</div></div>
      <div class="answers"><button class="btn safe" data-a="0">Looks safe</button><button class="btn danger" data-a="1">It's a scam</button></div>`;
  }
  area.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a !== undefined) {
      const m = order[i], ok = (b.dataset.a === '1') === m.scam;
      if (ok) { streak++; score++; } else streak = 0;
      $('#mScore').textContent = score; $('#mStreak').textContent = streak;
      $('.msg', area).classList.add('shown');
      $('.answers', area).outerHTML = `<div class="verdict ${ok ? 'good' : 'bad'}" aria-live="polite"><h3 class="${ok ? 'mint' : 'red'}">${ok ? 'Correct.' : 'Not this time.'} ${m.scam ? 'It is a scam.' : 'This one is genuine.'}</h3><ul>${m.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul><button class="btn primary small" data-next>${i < 7 ? 'Next message' : 'See my result'}</button></div>`;
    } else if (b.dataset.next !== undefined) {
      if (++i < order.length) message();
      else {
        area.innerHTML = `<div class="verdict good" style="text-align:center"><h2>${score} of 8</h2><p style="margin-inline:auto">${score === 8 ? 'Flawless. Teach someone at home what you know.' : score >= 6 ? 'Sharp eyes. Watch for urgency and secrecy.' : 'Scammers count on speed. Slow down and try again.'}</p><button class="btn primary" data-again>Play again</button></div>`;
        B.award('inbox', 20, 'Inbox cleared'); if (score >= 7) B.confetti();
      }
    } else if (b.dataset.again !== undefined) { order = shuffle(M); i = score = streak = 0; message(); }
  });
  message();

  /* firewall defender */
  const BAD = ['malware.exe', "' OR 1=1 --", 'SYN flood', 'brute force', 'ransom.zip', 'phish link', 'port probe', '<script>'];
  const GOOD = ['GET /home', 'user login', 'photo.jpg', 'software update', 'video call', 'backup sync', 'email', 'DNS query'];
  let running = false, packets = [], pops = [], pts = 0, lives = 3, spawn = 0, elapsed = 0, best = B.store.get('best', 0);
  const cv = $('#defender');
  $('#fBest').textContent = best;
  const hud = () => { $('#fScore').textContent = pts; $('#fLives').textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(3 - Math.max(0, lives)); $('#fLives').className = lives > 1 ? 'mint' : 'red'; };

  const game = B.canvas(cv, (c, w, h, t, dt) => {
    const col = n => B.color(n), wall = w - 54;
    c.clearRect(0, 0, w, h);
    c.strokeStyle = col('line'); c.lineWidth = 1; c.globalAlpha = .5;
    for (let y = 44; y < h; y += 44) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.globalAlpha = 1;
    c.fillStyle = col('panel2'); c.fillRect(wall, 0, 54, h);
    for (let y = 8; y < h - 10; y += 26) {
      c.strokeStyle = col('line'); c.strokeRect(wall + 9, y, 36, 18);
      c.fillStyle = (Math.floor(t * 3 + y) % 3) ? col('mint') : col('blue'); c.fillRect(wall + 14, y + 7, 4, 4);
    }
    c.fillStyle = col(lives > 1 ? 'blue' : 'red'); c.fillRect(wall - 4, 0, 4, h);
    if (running && dt) {
      elapsed += dt; spawn -= dt;
      if (spawn <= 0) {
        spawn = Math.max(.55, 1.35 - elapsed * .012);
        const bad = Math.random() < .55, list = bad ? BAD : GOOD;
        const lane = Math.random() * Math.max(1, Math.floor((h - 40) / 50)) | 0;
        packets.push({ x: -120, y: 30 + lane * 50, label: list[Math.random() * list.length | 0], bad, v: Math.max(70, w / 9) + elapsed * 2.2 + Math.random() * 25 });
      }
    }
    c.font = '600 13px ' + B.color('mono'); c.textBaseline = 'middle'; c.textAlign = 'center';
    const hint = $('#fHint').checked;
    for (let k = packets.length - 1; k >= 0; k--) {
      const p = packets[k];
      if (running) p.x += p.v * dt;
      p.w = c.measureText(p.label).width + 26;
      if (p.x + p.w / 2 >= wall) {
        packets.splice(k, 1);
        if (p.bad) { lives--; pops.push({ x: wall - 20, y: p.y, text: 'breach!', color: 'red', age: 0 }); }
        else { pts += 5; pops.push({ x: wall - 20, y: p.y, text: '+5', color: 'mint', age: 0 }); }
        hud();
        if (lives <= 0) return end('Server breached', `You scored ${pts}. ${pts > best ? 'That is a new best.' : 'Best so far: ' + best + '.'}`);
        continue;
      }
      const tone = hint ? col(p.bad ? 'red' : 'mint') : col('blue');
      c.fillStyle = col('panel'); c.strokeStyle = tone; c.lineWidth = 2;
      c.beginPath(); c.roundRect(p.x - p.w / 2, p.y - 16, p.w, 32, 9); c.fill(); c.stroke();
      c.fillStyle = col('fg'); c.fillText(p.label, p.x, p.y + 1);
      c.globalAlpha = .35; c.fillStyle = tone; c.fillRect(p.x - p.w / 2 - 26, p.y - 1, 22, 2); c.globalAlpha = 1;
    }
    for (let k = pops.length - 1; k >= 0; k--) {
      const q = pops[k]; q.age += dt;
      if (q.age > .8) { pops.splice(k, 1); continue; }
      c.globalAlpha = 1 - q.age / .8; c.fillStyle = col(q.color); c.fillText(q.text, q.x, q.y - q.age * 34);
      c.strokeStyle = col(q.color); c.beginPath(); c.arc(q.x, q.y, 8 + q.age * 40, 0, 7); c.stroke(); c.globalAlpha = 1;
    }
  });

  function block(p) {
    packets.splice(packets.indexOf(p), 1);
    if (p.bad) { pts += 10; pops.push({ x: p.x, y: p.y, text: 'blocked +10', color: 'mint', age: 0 }); }
    else { pts = Math.max(0, pts - 10); pops.push({ x: p.x, y: p.y, text: 'that was real −10', color: 'amber', age: 0 }); }
    hud();
  }
  cv.addEventListener('pointerdown', e => {
    if (!running) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const p = packets.find(q => Math.abs(q.x - x) < q.w / 2 + 8 && Math.abs(q.y - y) < 24);
    if (p) block(p);
  });
  addEventListener('keydown', e => {
    if (!running || e.code !== 'Space') return;
    e.preventDefault();
    const lead = packets.filter(p => p.x > 0 && p.bad).sort((a, b) => b.x - a.x)[0];
    const first = packets.filter(p => p.x > 0).sort((a, b) => b.x - a.x)[0];
    if (lead || first) block($('#fHint').checked && lead ? lead : first);
  });
  function end(title, text) {
    if (!running) return;
    running = false;
    if (pts > best) { best = pts; B.store.set('best', best); $('#fBest').textContent = best; }
    if (pts >= 50) B.award('firewall', 10, 'Firewall held');
    $('#fTitle').textContent = title; $('#fText').textContent = text; $('#fStart').textContent = 'Play again';
    $('#fOver').hidden = false;
  }
  $('#fStart').addEventListener('click', () => {
    if (!B.motion()) { B.toast('Turn animations on to play'); return; }
    packets = []; pops = []; pts = 0; lives = 3; spawn = .2; elapsed = 0; running = true; hud();
    $('#fOver').hidden = true; game.redraw();
  });

  /* quiz: question, options, index of answer, explanation */
  const Q = [
    ['A message says your account closes in one hour. What should you do first?', ['Click and fix it quickly', 'Open the official app yourself and check', 'Reply asking if it is real', 'Forward it to friends'], 1, 'Go to the service your own way. Urgency is the trap.'],
    ['Which password is strongest?', ['P@ssw0rd!', 'Rahul@2009', 'maple-orbit-lantern-fossil-ripple', 'qwerty123456'], 2, 'Several random words give length that is very hard to guess.'],
    ['Who may you safely tell your OTP to?', ['A caller from your bank', 'A police officer', 'A close friend', 'Nobody'], 3, 'An OTP is a key to your money. No genuine person needs you to say it.'],
    ['What does the padlock (HTTPS) in a browser tell you?', ['The site is honest', 'The connection is encrypted', 'The site has no viruses', 'The government approved it'], 1, 'Scam sites can have padlocks too. It protects the pipe, not your trust.'],
    ['What is the best protection against losing files to ransomware?', ['Paying quickly', 'A backup kept offline', 'A longer file name', 'Turning the screen off'], 1, 'With a clean offline copy you can restore without the criminals.'],
    ['Why install updates soon?', ['They close security holes', 'They free storage', 'They change the wallpaper', 'They are only about looks'], 0, 'Exploiting known flaws is a leading way attackers get in.'],
    ['A stranger sends "invite.apk". What is it?', ['A photo', 'An app that could take over your phone', 'A calendar entry', 'A text document'], 1, 'APK files are Android apps. Never install one from a chat.'],
    ['What does a second login step (MFA) do?', ['Makes passwords unnecessary everywhere', 'Stops a stolen password from being enough', 'Speeds up sign-in', 'Hides your IP address'], 1, 'The attacker also needs your phone, key or fingerprint.'],
    ['You lost money in an online fraud in India. What do you call?', ['1930', '100100', '1800-HACK', 'Nobody, it is too late'], 0, 'Call 1930 immediately and report at cybercrime.gov.in. Speed can get funds frozen.'],
    ['Free public Wi-Fi is safest used for…', ['Net banking', 'Entering card details', 'Casual browsing, nothing sensitive', 'Sending ID documents'], 2, 'Keep sensitive work on mobile data or a connection you trust.']
  ];
  let qi = 0, right = 0;
  const qa = $('#qArea');
  function question() {
    const q = Q[qi];
    qa.innerHTML = `<div class="hud"><span>Question <b>${qi + 1}</b> of ${Q.length}</span><span>Correct <b id="qRight">${right}</b></span></div>
      <div class="meter" style="margin-bottom:18px"><i style="--w:${qi * 10}%;background:var(--blue)"></i></div>
      <div class="quiz-q"><h3>${q[0]}</h3><div class="opts">${q[1].map((o, n) => `<button class="opt" data-o="${n}">${o}</button>`).join('')}</div><div id="qWhy" aria-live="polite"></div></div>`;
  }
  qa.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const q = Q[qi];
    if (b.dataset.o !== undefined) {
      const ok = +b.dataset.o === q[2]; if (ok) right++;
      $$('.opt', qa).forEach((o, n) => { o.disabled = true; if (n === q[2]) o.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      $('#qRight').textContent = right;
      $('#qWhy').innerHTML = `<p><b class="${ok ? 'mint' : 'red'}">${ok ? 'Correct.' : 'Not quite.'}</b> ${q[3]}</p><button class="btn primary small" data-next>${qi < Q.length - 1 ? 'Next question' : 'Finish'}</button>`;
    } else if (b.dataset.next !== undefined) { if (++qi < Q.length) question(); else result(); }
    else if (b.dataset.again !== undefined) { qi = right = 0; question(); }
  });
  function result() {
    const pass = right >= 7;
    qa.innerHTML = `<div style="text-align:center"><h2>${right} of ${Q.length}</h2><p style="margin-inline:auto">${pass ? 'You passed. Add your name to the certificate.' : 'You need 7 to earn the certificate. The explanations above are your study guide.'}</p>
      ${pass ? '<input class="field" id="certName" maxlength="34" placeholder="Your name" aria-label="Name for the certificate" style="max-width:360px;margin:0 auto"><img class="cert" id="certImg" alt="Your certificate"><p class="fine" style="margin-inline:auto">To keep it, right-click the certificate (or press and hold on a phone) and choose Save image.</p>' : ''}
      <button class="btn" data-again>Retake the quiz</button></div>`;
    if (!pass) return;
    B.award('quiz', 30, 'Quiz passed'); B.confetti();
    const name = $('#certName');
    name.value = B.store.get('name', '');
    name.addEventListener('input', () => { B.store.set('name', name.value); certificate(name.value); });
    certificate(name.value);
    (document.fonts ? document.fonts.load('700 40px "Chakra Petch"') : Promise.resolve()).then(() => certificate(name.value));
  }
  function certificate(name) {
    const c = document.createElement('canvas'); c.width = 1400; c.height = 990;
    const x = c.getContext('2d');
    x.fillStyle = '#0a1126'; x.fillRect(0, 0, 1400, 990);
    x.strokeStyle = '#1b2a55'; x.lineWidth = 1;
    for (let v = 0; v < 1400; v += 50) { x.beginPath(); x.moveTo(v, 0); x.lineTo(v, 990); x.stroke(); }
    for (let v = 0; v < 990; v += 50) { x.beginPath(); x.moveTo(0, v); x.lineTo(1400, v); x.stroke(); }
    x.strokeStyle = '#4c9dff'; x.lineWidth = 6; x.strokeRect(40, 40, 1320, 910);
    x.save(); x.translate(652, 90); x.scale(3, 3); x.lineWidth = 2.6; x.stroke(new Path2D('M16 2 29 7v10c0 8.5-5.5 14.2-13 17C8.5 31.2 3 25.5 3 17V7Z')); x.strokeStyle = '#41dfae'; x.stroke(new Path2D('m10 18 4.2 4.2L23 13')); x.restore();
    const put = (text, y, font, color) => { x.font = font; x.fillStyle = color; x.textAlign = 'center'; x.fillText(text, 700, y, 1200); };
    const D = '"Chakra Petch", sans-serif', S = '"Plex Sans", sans-serif';
    put('BASTION', 250, '600 30px ' + D, '#9dabd1');
    put('Certificate of completion', 345, '700 68px ' + D, '#edf2ff');
    put('This certifies that', 440, '400 28px ' + S, '#9dabd1');
    put(name.trim() || 'Your name', 545, '700 80px ' + D, '#ffbd4a');
    x.strokeStyle = '#243362'; x.lineWidth = 2; x.beginPath(); x.moveTo(330, 580); x.lineTo(1070, 580); x.stroke();
    put(`passed the Bastion cyber safety quiz with ${right} of ${Q.length}`, 660, '400 32px ' + S, '#edf2ff');
    put('An educational activity, not a professional qualification.', 720, '400 22px ' + S, '#9dabd1');
    put(new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), 850, '600 28px ' + D, '#4c9dff');
    $('#certImg').src = c.toDataURL('image/png');
  }
  question();

  tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.t, true)));
  addEventListener('hashchange', () => show(location.hash.slice(1)));
  show(location.hash.slice(1) || 'inbox');
})();
