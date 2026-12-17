/* Threat atlas: cards, filters and a small animated sequence player. */
(function () {
  'use strict';
  const { $, $$ } = B;
  /* step: [from actor, to actor, packet label, tone b=bad g=good n=normal, caption] */
  const T = [
    { id: 'phishing', name: 'Phishing', cat: 'people', one: 'A message pretends to be someone you trust and asks you to sign in or pay.',
      icon: '<path pathLength="100" d="M6 12h36v24H6Z"/><path d="m6 12 18 14 18-14"/>',
      actors: ['Attacker', 'You', 'Copy site', 'Real bank'],
      steps: [[0, 1, 'fake SMS', 'b', 'The attacker sends "Your KYC expires today, update now" with a link.'], [1, 2, 'tap link', 'n', 'You tap. The page has the right logo and colours, but the wrong address.'], [1, 2, 'password + OTP', 'b', 'You type your login details and the OTP into the copy.'], [2, 0, 'your details', 'b', 'The copy site passes everything to the attacker instantly.'], [0, 3, 'login as you', 'b', 'Before the OTP expires, the attacker signs in to the real account.']],
      signs: ['Urgency or threats', 'A web address that is slightly off', 'Requests for OTP, PIN or password'], stop: ['Open the app yourself instead of tapping links', 'Use passkeys, which refuse to work on copy sites', 'Never read an OTP out to anyone'], iff: ['Call your bank and block the card or account', 'Change the password from a clean device', 'Money lost in India: call 1930'] },
    { id: 'impersonation', name: 'Digital arrest and deepfake calls', cat: 'people', one: 'A caller poses as police, a boss or a relative, sometimes with a cloned voice or face.',
      icon: '<path pathLength="100" d="M12 6c-4 0-6 4-6 6 0 16 14 30 30 30 2 0 6-2 6-6l-9-5-5 5c-6-2-11-7-13-13l5-5Z"/>',
      actors: ['Scammer', 'You', 'Your family', 'Their account'],
      steps: [[0, 1, 'video call', 'b', 'A "police officer" says a parcel or SIM in your name is linked to a crime.'], [0, 1, 'stay on camera', 'b', 'You are told you are under "digital arrest" and must tell nobody.'], [1, 2, 'no contact', 'n', 'Fear and secrecy cut you off from the people who would spot it.'], [1, 3, 'verification money', 'b', 'You transfer money to a "safe account" to prove you are innocent.']],
      signs: ['"Do not hang up, do not tell anyone"', 'Police or officials asking for money', 'A familiar voice with an unusual, urgent request'], stop: ['Hang up. No law enforcement agency arrests people over video call', 'Call the person back on a number you already have', 'Agree a family code word for emergencies'], iff: ['Stop all payments at once', 'Call 1930, then report at cybercrime.gov.in', 'Tell someone you trust. It is not your shame'] },
    { id: 'stuffing', name: 'Password stuffing', cat: 'people', one: 'Passwords leaked from one site are tried automatically on many others.',
      icon: '<circle pathLength="100" cx="16" cy="24" r="9"/><path d="M25 24h18M36 24v8M43 24v6"/>',
      actors: ['Leaked list', 'Attack bot', 'Shopping app', 'Your email'],
      steps: [[0, 1, 'emails + passwords', 'b', 'An old breach leaks your email and password. The list is sold online.'], [1, 2, 'try login', 'n', 'A bot tries that pair on hundreds of services.'], [2, 1, 'success', 'b', 'You reused the password, so it works.'], [1, 3, 'same password', 'b', 'Your email opens too, and it can reset everything else.']],
      signs: ['Login alerts from places you have not been', 'Reset emails you did not ask for', 'Orders or posts you did not make'], stop: ['One password per site, kept in a password manager', 'Turn on a second login step or passkeys', 'Change a password as soon as a site reports a leak'], iff: ['Secure your email first', 'Sign out all other sessions', 'Check recovery phone and email have not been changed'] },
    { id: 'ransomware', name: 'Ransomware', cat: 'software', one: 'Malicious software encrypts your files and demands payment for the key.',
      icon: '<path pathLength="100" d="M11 22h26v20H11Z"/><path d="M16 22v-6a8 8 0 0 1 16 0v6M24 30v5"/>',
      actors: ['Attacker', 'Office PC', 'File server', 'Offline backup'],
      steps: [[0, 1, 'infected file', 'b', 'A booby-trapped attachment or an unpatched service lets the attacker in.'], [1, 2, 'spread', 'b', 'The malware moves across the network and often copies data out first.'], [2, 2, 'encrypt all', 'b', 'Files are locked. A ransom note appears on every screen.'], [3, 2, 'restore', 'g', 'With a clean offline backup, the files come back without paying.']],
      signs: ['Files renamed with strange endings', 'Antivirus suddenly switched off', 'Very slow machines and heavy disk activity'], stop: ['Keep 3 copies of data, on 2 media, 1 offline', 'Patch internet-facing systems quickly', 'Limit who has admin rights'], iff: ['Disconnect the machine from the network', 'Do not wipe it, evidence matters', 'Report to CERT-In; paying guarantees nothing'] },
    { id: 'malware', name: 'Fake apps and spyware', cat: 'software', one: 'An app that looks useful secretly reads your messages, screen or contacts.',
      icon: '<path pathLength="100" d="M16 18h16v14a8 8 0 0 1-16 0Z"/><path d="M19 18a5 5 0 0 1 10 0M16 24H7M41 24h-9M17 32l-8 7M31 32l8 7"/>',
      actors: ['Attacker', 'Chat group', 'Your phone', 'Your bank'],
      steps: [[0, 1, 'app file', 'b', 'A file such as "wedding-invite.apk" or "reward.apk" is shared.'], [1, 2, 'install', 'n', 'You allow installation from an unknown source.'], [2, 0, 'your SMS + OTPs', 'b', 'The app asks for SMS access and forwards your codes.'], [0, 3, 'transfer', 'b', 'With your OTPs, the attacker approves payments.']],
      signs: ['An app sent as a file in chat', 'Permissions that do not fit the app', 'Battery drain and unknown apps'], stop: ['Install only from official app stores', 'Deny SMS and accessibility access to apps that do not need it', 'Keep built-in app scanning switched on'], iff: ['Turn on flight mode', 'Uninstall the app, or back up and reset the phone', 'Change passwords from another device'] },
    { id: 'zeroday', name: 'Unpatched and zero-day flaws', cat: 'software', one: 'Attackers use a hole in software before you have fixed it.',
      icon: '<path pathLength="100" d="M24 5 41 11v13c0 10-7 16-17 19C14 40 7 34 7 24V11Z"/><path d="m26 14-6 11h8l-6 11"/>',
      actors: ['Attacker', 'Old software', 'Vendor patch', 'Your data'],
      steps: [[0, 1, 'scan', 'n', 'Bots scan the internet for a version with a known or secret flaw.'], [0, 1, 'exploit', 'b', 'A crafted request makes the software run the attacker\'s code. No click needed.'], [1, 3, 'access', 'b', 'The attacker reaches the data behind it.'], [2, 1, 'patch', 'g', 'Installing the update closes the hole. Speed matters.']],
      signs: ['A vendor warns of "actively exploited" bugs', 'Software that no longer receives updates', 'Unexplained new admin accounts'], stop: ['Turn on automatic updates', 'Replace software that is no longer supported', 'Keep a list of everything you run, so nothing is forgotten'], iff: ['Patch, then check for signs of earlier entry', 'Reset keys and passwords on that system', 'Follow CERT-In advisories'] },
    { id: 'sqli', name: 'SQL injection', cat: 'software', one: 'Text typed into a form is treated as a database command.',
      icon: '<path pathLength="100" d="M9 11c0-8 30-8 30 0s-30 8-30 0v26c0 8 30 8 30 0V11"/><path d="M9 24c0 8 30 8 30 0"/>',
      actors: ['Attacker', 'Login form', 'Web server', 'Database'],
      steps: [[0, 1, "' OR '1'='1", 'b', 'Instead of a name, the attacker types a piece of database code.'], [1, 2, 'raw text', 'n', 'The server glues that text straight into its query.'], [2, 3, 'always true', 'b', 'The query now matches every record.'], [3, 0, 'all users', 'b', 'The database hands over data it should never show.']],
      signs: ['Database errors shown on web pages', 'Strange quotes and keywords in logs', 'Sudden large data reads'], stop: ['Use parameterised queries, always', 'Validate input on the server', 'Give the app a database account with few rights'], iff: ['Take the page offline and fix the query', 'Work out which records were read', 'Notify affected users and CERT-In'] },
    { id: 'ddos', name: 'DDoS flood', cat: 'network', one: 'Thousands of hijacked devices swamp a site until real visitors cannot get in.',
      icon: '<path pathLength="100" d="M30 9h12v30H30Z"/><path d="M5 12h18M5 24h18M5 36h18M18 8l5 4-5 4M18 20l5 4-5 4M18 32l5 4-5 4"/>',
      actors: ['Attacker', 'Botnet', 'Website', 'Real user'],
      steps: [[0, 1, 'attack order', 'b', 'The attacker commands a network of infected cameras, routers and PCs.'], [1, 2, 'flood x10,000', 'b', 'All of them send requests at once.'], [3, 2, 'page please', 'n', 'A genuine visitor tries to load the site.'], [2, 3, 'timeout', 'b', 'The server is too busy to answer.']],
      signs: ['A traffic spike with no reason', 'Many requests from similar sources', 'Site slow or unreachable'], stop: ['Put a DDoS protection service in front', 'Rate-limit requests', 'Change default passwords so your devices are not recruited'], iff: ['Call your hosting or network provider', 'Filter the attacking traffic', 'Watch for a break-in attempt hidden behind the noise'] },
    { id: 'mitm', name: 'Man in the middle', cat: 'network', one: 'Someone sits between you and a service, reading or changing what passes.',
      icon: '<circle pathLength="100" cx="24" cy="24" r="7"/><path d="M4 24h13M31 24h13M12 14a17 17 0 0 1 24 0M12 34a17 17 0 0 0 24 0"/>',
      actors: ['You', 'Evil twin Wi-Fi', 'Attacker', 'Website'],
      steps: [[0, 1, 'join free Wi-Fi', 'n', 'You join "Free Airport WiFi". It is the attacker\'s own hotspot.'], [0, 1, 'request', 'n', 'Everything you send passes through it.'], [1, 2, 'copied', 'b', 'Anything not encrypted can be read or altered.'], [0, 3, 'HTTPS / VPN', 'g', 'Encryption end to end leaves the attacker with unreadable noise.']],
      signs: ['Certificate warnings in the browser', 'Two networks with nearly the same name', 'A "free" network asking you to install something'], stop: ['Never click past a certificate warning', 'Use mobile data for banking', 'Forget public networks after use'], iff: ['Disconnect', 'Change passwords you entered on that network', 'Check recent account activity'] }
  ];

  const grid = $('#tGrid');
  const seen = new Set(B.store.get('seen', []));
  grid.innerHTML = T.map((t, i) => `<button class="card threat" data-id="${t.id}" style="animation-delay:${i * 60}ms">
    <svg class="ico ${t.cat === 'people' ? 'amber' : t.cat === 'software' ? 'red' : ''}" viewBox="0 0 48 48">${t.icon}</svg>
    <span class="tag">${t.cat}</span><h3 style="margin-top:10px">${t.name}</h3><p>${t.one}</p><span class="more">Watch the attack →</span></button>`).join('');

  const progress = () => { $('#tSeen').textContent = `${seen.size} of ${T.length} studied`; };
  progress();

  let filter = 'all';
  const search = $('#tSearch');
  function apply() {
    const q = search.value.trim().toLowerCase();
    let n = 0;
    $$('.threat', grid).forEach(card => {
      const t = T.find(x => x.id === card.dataset.id);
      const text = [t.name, t.one, ...t.signs, ...t.stop, ...t.steps.map(s => s[4])].join(' ').toLowerCase();
      const ok = (filter === 'all' || t.cat === filter) && text.includes(q);
      card.hidden = !ok; if (ok) n++;
    });
    $('#tEmpty').hidden = n > 0;
  }
  $$('[data-f]').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.f;
    $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b));
    apply();
  }));
  search.addEventListener('input', apply);

  /* sequence player */
  const dlg = $('#tDlg'), svg = $('#dlgSvg');
  let cur = null, step = 0, timer = 0;
  const X = i => 95 + i * 190;

  function draw() {
    const s = cur.steps[step];
    const tone = s[3] === 'b' ? 'var(--red)' : s[3] === 'g' ? 'var(--mint)' : 'var(--blue)';
    const same = s[0] === s[1];
    const x1 = X(s[0]), x2 = X(s[1]);
    const d = same ? `M${x1 - 30} 82 C${x1 - 90} 215 ${x1 + 90} 215 ${x1 + 30} 82` : `M${x1} 112 Q${(x1 + x2) / 2} ${205 + Math.abs(s[1] - s[0]) * 8} ${x2} 112`;
    const actors = cur.actors.map((a, i) => {
      const on = i === s[0] || i === s[1];
      return `<g transform="translate(${X(i)} 70)"><rect x="-76" y="-36" width="152" height="72" rx="12" fill="var(--panel2)" stroke="${on ? tone : 'var(--line)'}" stroke-width="${on ? 3 : 1.5}"/>
        <text text-anchor="middle" y="6" fill="var(--fg)" style="font:600 16px var(--display)">${B.esc(a)}</text></g>`;
    }).join('');
    const move = B.motion()
      ? `<g><circle r="9" fill="${tone}"/><circle r="9" fill="none" stroke="${tone}" class="pulse"/><animateMotion dur="1.5s" repeatCount="indefinite" path="${d}"/></g>`
      : '';
    const mid = same ? x1 : (x1 + x2) / 2;
    svg.innerHTML = `<path class="link on" style="stroke:${tone}" d="${d}"/>${actors}${move}
      <text x="${Math.max(90, Math.min(670, mid))}" y="232" text-anchor="middle" fill="${tone}" style="font:600 17px var(--mono)">${B.esc(s[2])}</text>`;
    if (svg.setCurrentTime) svg.setCurrentTime(0);
    svg.setAttribute('aria-label', s[4]);
    $('#dlgCaption').textContent = `Step ${step + 1} of ${cur.steps.length}. ${s[4]}`;
    $$('#dlgDots button').forEach((b, i) => b.classList.toggle('on', i <= step));
    $('#stepPrev').disabled = step === 0;
    $('#stepNext').disabled = step === cur.steps.length - 1;
  }
  const stopPlay = () => { clearInterval(timer); timer = 0; $('#stepPlay').textContent = 'Play all'; };
  const go = n => { step = Math.max(0, Math.min(cur.steps.length - 1, n)); draw(); };

  function open(id) {
    const t = T.find(x => x.id === id); if (!t) return;
    cur = t; step = 0; stopPlay();
    $('#dlgTitle').textContent = t.name;
    $('#dlgTag').textContent = 'targets ' + t.cat;
    $('#dlgIntro').textContent = t.one;
    const li = a => a.map(x => `<li>${B.esc(x)}</li>`).join('');
    $('#dlgSigns').innerHTML = li(t.signs); $('#dlgStop').innerHTML = li(t.stop); $('#dlgIf').innerHTML = li(t.iff);
    $('#dlgDots').innerHTML = t.steps.map((_, i) => `<button aria-label="Step ${i + 1}" data-i="${i}"></button>`).join('');
    draw();
    if (!dlg.open) dlg.showModal();
    seen.add(id); B.store.set('seen', [...seen]); progress();
    B.award('threat-' + id, 3, 'Studied ' + t.name);
  }
  grid.addEventListener('click', e => { const c = e.target.closest('.threat'); if (c) open(c.dataset.id); });
  $('#dlgClose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { stopPlay(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); });
  $('#stepPrev').addEventListener('click', () => { stopPlay(); go(step - 1); });
  $('#stepNext').addEventListener('click', () => { stopPlay(); go(step + 1); });
  $('#dlgDots').addEventListener('click', e => { if (e.target.dataset.i) { stopPlay(); go(+e.target.dataset.i); } });
  $('#stepPlay').addEventListener('click', () => {
    if (timer) return stopPlay();
    go(0); $('#stepPlay').textContent = 'Pause';
    timer = setInterval(() => { if (step >= cur.steps.length - 1) stopPlay(); else go(step + 1); }, 2400);
  });
  const fromHash = () => { const id = location.hash.slice(1); if (id) open(id); };
  addEventListener('hashchange', fromHash);
  fromHash();
})();
