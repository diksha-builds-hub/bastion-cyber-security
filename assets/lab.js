/* Cyber lab: password analyser, SHA-256, Caesar and AES, link inspector, training terminal. */
(function () {
  'use strict';
  const { $, $$, esc } = B;
  const used = k => B.award('lab-' + k, 8, 'Lab tool used');

  /* tabs, routed on the address hash */
  const tabs = $$('[data-t]'), panels = $$('[data-p]');
  function show(name, setHash) {
    if (!tabs.some(t => t.dataset.t === name)) name = 'password';
    tabs.forEach(t => t.setAttribute('aria-selected', t.dataset.t === name));
    panels.forEach(p => { p.hidden = p.dataset.p !== name; });
    if (setHash) history.replaceState(null, '', '#' + name);
    if (name === 'terminal' && setHash) $('#termIn').focus({ preventScroll: true });
  }
  tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.t, true)));
  addEventListener('hashchange', () => show(location.hash.slice(1)));

  /* secure random integer without modulo bias */
  function rnd(n) {
    const limit = Math.floor(4294967296 / n) * n, a = new Uint32Array(1);
    do crypto.getRandomValues(a); while (a[0] >= limit);
    return a[0] % n;
  }

  /* password analyser */
  const COMMON = ['123456', '123456789', 'password', 'qwerty', '12345678', '111111', '123123', 'abc123', 'password1', 'iloveyou', 'admin', 'welcome', 'monkey', 'letmein', 'football', 'dragon', 'sunshine', 'princess', 'india123', 'qwerty123', '000000', '12345', 'master', 'shadow', 'superman', 'cricket', 'krishna', 'ganesh', 'computer', 'internet', 'pass', 'login', 'hello', 'secret', 'root', 'test'];
  function analyse(pw) {
    const tips = [];
    if (!pw) return { bits: 0, tips: [['warn', 'Type something to analyse.']] };
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/\d/.test(pw)) pool += 10;
    if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
    let bits = pw.length * Math.log2(pool || 1);
    const low = pw.toLowerCase(), plain = low.replace(/@/g, 'a').replace(/\$/g, 's').replace(/0/g, 'o').replace(/[^a-z]/g, '');
    const words = pw.split(/[-_ .]+/).filter(Boolean);
    const phrase = words.length >= 4 && words.every(w => WORDS.includes(w.toLowerCase()));
    const wordy = words.length >= 3 && words.every(w => /^[a-z]+$/i.test(w));
    if (phrase) bits = words.length * 11;
    else if (wordy) bits = Math.min(bits, words.length * 12);
    if (COMMON.includes(low)) { bits = Math.min(bits, 8); tips.push(['', 'This is on every attacker\'s list of common passwords.']); }
    else if (!phrase && !wordy && (COMMON.includes(plain) || /^[A-Z]?[a-z]{3,}\W?\d{1,4}\W?$/.test(pw))) { bits = Math.min(bits, 30); tips.push(['', 'A word or name with numbers on the end is one of the first patterns tried.']); }
    if (/(19|20)\d\d/.test(pw)) { bits -= 8; tips.push(['warn', 'A year looks like a birthday. Attackers guess those.']); }
    if (/(.)\1\1/.test(pw)) { bits -= 10; tips.push(['warn', 'Repeated characters add very little.']); }
    if (/(0123|1234|2345|3456|abcd|qwer|asdf|zxcv)/i.test(pw)) { bits -= 14; tips.push(['', 'Keyboard runs and sequences are guessed early.']); }
    if (pw.length < 12) tips.push(['warn', 'Use at least 12 characters. Length beats symbols.']);
    if (!tips.length) tips.push(['ok', bits > 65 ? 'No obvious patterns. Keep it unique to one site.' : 'No obvious patterns, but longer would be better.']);
    return { bits: Math.max(0, Math.round(bits)), tips };
  }
  function crackTime(bits) {
    const s = Math.pow(2, bits) / 2 / 1e10;
    if (s < 1) return 'Instantly';
    const u = [['second', 60], ['minute', 60], ['hour', 24], ['day', 365], ['year', 1000]];
    let v = s;
    for (const [name, size] of u) { if (v < size) { const n = Math.round(v); return `${n} ${name}${n === 1 ? '' : 's'}`; } v /= size; }
    return v < 1e6 ? `${Math.round(v).toLocaleString()} thousand years` : 'Over a billion years';
  }
  const pw = $('#pw'), segs = $('#segs');
  segs.innerHTML = '<i></i>'.repeat(20);
  function paintPw() {
    const r = analyse(pw.value), n = Math.min(20, Math.round(r.bits / 4.5));
    const col = r.bits < 40 ? 'var(--red)' : r.bits < 62 ? 'var(--amber)' : 'var(--mint)';
    $$('i', segs).forEach((s, i) => { s.style.background = i < n ? col : ''; s.classList.toggle('on', i < n); s.style.transitionDelay = i * 14 + 'ms'; });
    const word = !pw.value ? 'Waiting' : r.bits < 30 ? 'Very weak' : r.bits < 40 ? 'Weak' : r.bits < 62 ? 'Fair' : r.bits < 80 ? 'Strong' : 'Very strong';
    $('#pwWord').textContent = word; $('#pwWord').style.color = col;
    $('#pwTime').textContent = pw.value ? crackTime(r.bits) : '—';
    $('#pwBits').textContent = r.bits; $('#pwLen').textContent = pw.value.length;
    $('#pwTips').innerHTML = r.tips.map(t => `<li class="${t[0]}">${t[1]}</li>`).join('');
  }
  pw.addEventListener('input', () => { paintPw(); used('password'); });
  $('#pwShow').addEventListener('click', e => { const hide = pw.type === 'text'; pw.type = hide ? 'password' : 'text'; e.currentTarget.textContent = hide ? 'Show' : 'Hide'; });
  let generated = '', scramble = 0;
  function reveal(text) {
    generated = text; used('password');
    $('#genCopy').disabled = $('#genTest').disabled = false;
    const out = $('#genOut'); clearInterval(scramble);
    if (!B.motion()) { out.textContent = text; return; }
    let k = 0;
    scramble = setInterval(() => {
      k += Math.max(1, Math.ceil(text.length / 18));
      out.textContent = text.slice(0, k) + text.slice(k).replace(/[^-]/g, () => '#%&*?01'[Math.random() * 7 | 0]);
      if (k >= text.length) clearInterval(scramble);
    }, 35);
  }
  $('#genPhrase').addEventListener('click', () => reveal(Array.from({ length: 6 }, () => WORDS[rnd(WORDS.length)]).join('-')));
  $('#genRandom').addEventListener('click', () => { const set = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*?'; reveal(Array.from({ length: 16 }, () => set[rnd(set.length)]).join('')); });
  $('#genCopy').addEventListener('click', () => B.copy(generated, $('#genOut')));
  $('#genTest').addEventListener('click', () => { pw.value = generated; paintPw(); pw.scrollIntoView({ behavior: B.motion() ? 'smooth' : 'auto', block: 'center' }); });
  paintPw();

  /* SHA-256 */
  const enc = new TextEncoder();
  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', enc.encode(text));
    return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  }
  const grid = $('#hashGrid');
  grid.innerHTML = '<span></span>'.repeat(64);
  let prevHex = '', seq = 0;
  async function paintHash() {
    const my = ++seq;
    if (!window.crypto || !crypto.subtle) { $('#hashOut').textContent = 'This browser blocks Web Crypto here. Open the site over https or localhost.'; return; }
    const hex = await sha256($('#hashIn').value);
    if (my !== seq) return;
    $$('span', grid).forEach((s, i) => {
      const changed = s.textContent !== hex[i];
      s.textContent = hex[i]; s.style.setProperty('--h', parseInt(hex[i], 16) * 22);
      if (changed) { s.classList.remove('flip'); void s.offsetWidth; s.classList.add('flip'); }
    });
    $('#hashOut').textContent = hex;
    if (prevHex && prevHex !== hex) {
      let bits = 0;
      for (let i = 0; i < 64; i++) { let x = parseInt(hex[i], 16) ^ parseInt(prevHex[i], 16); while (x) { bits += x & 1; x >>= 1; } }
      $('#hashDiff').innerHTML = `<b class="amber">${bits} of 256 bits</b> changed from your last edit (${Math.round(bits / 2.56)}%).`;
    }
    prevHex = hex;
  }
  $('#hashIn').addEventListener('input', () => { paintHash(); used('hash'); });
  paintHash();

  /* Caesar */
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const caesar = (s, k) => s.replace(/[a-z]/gi, c => { const base = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - base + k + 26) % 26 + base); });
  const ringText = (r, cls) => [...A].map((c, i) => { const a = (i / 26) * Math.PI * 2 - Math.PI / 2; return `<text class="${cls}" x="${(150 + Math.cos(a) * r).toFixed(1)}" y="${(150 + Math.sin(a) * r).toFixed(1)}">${c}</text>`; }).join('');
  $('#wheel').innerHTML = `<circle cx="150" cy="150" r="146" fill="var(--bg)" stroke="var(--line)"/><circle cx="150" cy="150" r="116" fill="var(--panel2)" stroke="var(--line)"/>${ringText(131, 'outer')}<g class="spin" id="spin">${ringText(100, 'inner')}</g><path d="M150 16v54" stroke="var(--red)" stroke-width="22" opacity=".2"/><text class="outer" x="150" y="145">plain</text><text class="inner" x="150" y="165">coded</text>`;
  function paintCaesar() {
    const k = +$('#shift').value;
    $('#shiftVal').textContent = k;
    $('#spin').style.transform = `rotate(${-k * 360 / 26}deg)`;
    $('#caesarOut').textContent = caesar($('#caesarIn').value, k);
    $('#bruteOut').hidden = true;
  }
  ['#shift', '#caesarIn'].forEach(s => $(s).addEventListener('input', () => { paintCaesar(); used('encrypt'); }));
  $('#brute').addEventListener('click', () => {
    const coded = $('#caesarOut').textContent, k = +$('#shift').value, out = $('#bruteOut');
    out.hidden = false;
    out.innerHTML = Array.from({ length: 26 }, (_, i) => `<div${i === k ? ' class="mint" style="font-weight:600"' : ''}>shift ${String(i).padStart(2, ' ')}: ${esc(caesar(coded, -i))}${i === k ? '  ← cracked' : ''}</div>`).join('');
    used('encrypt');
  });
  paintCaesar();

  /* AES-GCM with a PBKDF2 key */
  let box = null;
  async function keyFrom(pass, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  const b64 = u => btoa(String.fromCharCode(...u));
  const status = (html) => { $('#aesStatus').innerHTML = html; };
  $('#aesEnc').addEventListener('click', async () => {
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom($('#aesKey').value, salt), enc.encode($('#aesMsg').value)));
      box = { salt, iv, data };
      $('#aesOut').textContent = b64(data);
      $('#aesDec').disabled = $('#aesTamper').disabled = false;
      status('<b class="mint">Encrypted.</b> Now try decrypting, then change one letter of the passphrase and try again.');
      used('encrypt');
    } catch (e) { status('<b class="red">Encryption is unavailable here.</b> Open the site over https or localhost.'); }
  });
  $('#aesDec').addEventListener('click', async () => {
    try {
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.iv }, await keyFrom($('#aesKey').value, box.salt), box.data);
      status(`<b class="mint">Decrypted:</b> ${esc(new TextDecoder().decode(plain))}`);
    } catch (e) { status('<b class="red">Refused.</b> Wrong passphrase, or the data was changed. Encrypt again to start over.'); }
  });
  $('#aesTamper').addEventListener('click', () => {
    box.data[rnd(box.data.length)] ^= 1;
    $('#aesOut').textContent = b64(box.data);
    status('<b class="amber">One bit flipped.</b> Press Decrypt and see whether it notices.');
  });

  /* link inspector */
  const SAMPLES = [['Look-alike domain', 'http://nimbusbank.com.secure-verify.example/kyc?otp=1'], ['Hidden destination', 'https://www.nimbusbank.example@login-check.test/account'], ['Raw IP and app file', 'http://192.168.14.21/reward.apk'], ['Ordinary link', 'https://www.nimbusbank.example/accounts']];
  $('#samples').innerHTML = SAMPLES.map((s, i) => `<button class="chip" data-s="${i}">${s[0]}</button>`).join('');
  const TWO = ['co.in', 'gov.in', 'ac.in', 'org.in', 'net.in', 'edu.in', 'res.in', 'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'org.au', 'co.nz', 'co.jp', 'com.br', 'com.sg', 'co.za'];
  function inspect(raw) {
    const text = raw.trim();
    if (!text) return null;
    let u;
    try { u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : 'https://' + text); } catch (e) { return null; }
    const flags = [], host = u.hostname, ip = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[');
    const labels = host.split('.');
    const take = TWO.includes(labels.slice(-2).join('.')) ? 3 : 2;
    const domain = ip ? host : labels.slice(-take).join('.'), sub = ip ? '' : labels.slice(0, -take).join('.');
    let score = 0;
    const add = (pts, msg) => { score += pts; flags.push([pts >= 3 ? '' : 'warn', msg]); };
    if (!['http:', 'https:'].includes(u.protocol)) add(4, 'This is not an ordinary web link.');
    if (u.protocol === 'http:') add(2, 'No encryption (http). Never enter details here.');
    if (u.username || u.password) add(4, 'Everything before the @ is decoration. You would actually visit ' + esc(host) + '.');
    if (ip) add(4, 'A bare number address instead of a name.');
    if (host.includes('xn--')) add(4, 'Uses special characters that can imitate ordinary letters.');
    if (sub && /\.(com|in|org|net|gov)(\.|$)/.test('.' + sub + '.')) add(4, 'A familiar-looking ending sits inside the subdomain. The real domain is ' + esc(domain) + '.');
    else if (sub.split('.').filter(Boolean).length >= 3) add(2, 'Unusually many subdomains.');
    if (/\b(bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|rb\.gy|cutt\.ly)$/.test(host)) add(3, 'A shortened link hides where it goes.');
    if (/(verify|secure|login|update|kyc|reward|free|bonus|unblock|refund)/i.test(host)) add(3, 'The address itself uses pressure or trust words.');
    if (/\.(apk|exe|scr|bat|msi|js|vbs)$/i.test(u.pathname)) add(4, 'Downloads a program. Do not install it.');
    if ((domain.match(/-/g) || []).length >= 2) add(1, 'Several hyphens in the domain.');
    return { u, host, domain, sub, flags, score };
  }
  const urlIn = $('#urlIn');
  function paintUrl() {
    const r = inspect(urlIn.value);
    if (!r) { $('#urlParts').textContent = ''; $('#urlVerdict').textContent = 'That is not a complete link yet.'; $('#urlFlags').innerHTML = ''; return; }
    const { u } = r;
    const userinfo = u.username ? `<span class="bad">${esc(u.username)}${u.password ? ':•••' : ''}@</span>` : '';
    $('#urlParts').innerHTML = `<span class="${u.protocol === 'https:' ? '' : 'bad'}">${esc(u.protocol)}//</span>${userinfo}${r.sub ? `<span class="${r.score >= 4 ? 'bad' : ''}">${esc(r.sub)}.</span>` : ''}<span class="domain">${esc(r.domain)}</span>${u.port ? `<span>:${esc(u.port)}</span>` : ''}<span>${esc(u.pathname + u.search)}</span>`;
    const v = r.score >= 4 ? ['Dangerous signs. Do not open it.', 'var(--red)'] : r.score >= 2 ? ['Be careful.', 'var(--amber)'] : ['No obvious red flags.', 'var(--mint)'];
    $('#urlVerdict').textContent = v[0]; $('#urlVerdict').style.color = v[1];
    $('#urlFlags').innerHTML = (r.flags.length ? r.flags : [['ok', 'Still confirm that the green domain is the one you expect.']]).map(f => `<li class="${f[0]}">${f[1]}</li>`).join('');
  }
  urlIn.addEventListener('input', () => { paintUrl(); used('link'); });
  $('#samples').addEventListener('click', e => { const i = e.target.dataset.s; if (i !== undefined) { urlIn.value = SAMPLES[i][1]; paintUrl(); used('link'); } });
  paintUrl();

  /* terminal */
  const out = $('#termOut'), tin = $('#termIn');
  const print = (html) => { const d = document.createElement('div'); d.innerHTML = html || ' '; out.appendChild(d); out.scrollTop = out.scrollHeight; };
  const INFO = { phishing: 'Fake messages that steal logins. Defence: open sites yourself, use passkeys.', ransomware: 'Files locked for money. Defence: offline backups and patching.', ddos: 'Traffic floods that knock sites offline. Defence: filtering and rate limits.', sqli: 'Database commands typed into forms. Defence: parameterised queries.', mitm: 'Someone between you and a site. Defence: HTTPS and caution on public Wi-Fi.', malware: 'Software that harms or spies. Defence: official stores and updates.' };
  const CMDS = {
    help: () => print('<span class="a">Commands</span>\n  help               this list\n  threats            list topics\n  explain <topic>    short lesson\n  scan               scan a practice machine\n  password <text>    rate a password\n  hash <text>        SHA-256 of text\n  caesar <n> <text>  shift letters by n\n  rank               your training progress\n  open <page>        home, threats, defence, arcade, help\n  clear              empty the screen'),
    threats: () => print(Object.keys(INFO).join('   ')),
    explain: a => print(INFO[a] ? `<span class="g">${a}</span>: ${INFO[a]}` : `<span class="e">No lesson for "${esc(a || '')}".</span> Type threats to see topics.`),
    password: a => { if (!a) return print('<span class="e">Usage: password <text></span>'); const r = analyse(a); print(`strength <span class="${r.bits < 40 ? 'e' : r.bits < 62 ? 'a' : 'g'}">${r.bits} bits</span>, cracked in: ${crackTime(r.bits)}`); },
    hash: async a => { try { print('<span class="c">' + await sha256(a) + '</span>'); } catch (e) { print('<span class="e">Hashing is unavailable here.</span>'); } },
    caesar: a => { const m = /^(-?\d+)\s+(.+)$/.exec(a); print(m ? esc(caesar(m[2], ((+m[1] % 26) + 26) % 26)) : '<span class="e">Usage: caesar 3 hello</span>'); },
    scan: () => {
      print('Scanning <span class="c">practice-box.local</span> (pretend machine, nothing is really scanned)');
      const rows = ['<span class="g">22/tcp   open  ssh</span>      use keys, turn off password login', '<span class="e">23/tcp   open  telnet</span>   unencrypted. Disable it.', '<span class="g">443/tcp  open  https</span>    fine, keep it patched', '<span class="e">3389/tcp open  rdp</span>      do not expose to the internet', '<span class="a">Done. 2 risks found.</span>'];
      rows.forEach((r, i) => setTimeout(() => print(r), B.motion() ? 450 * (i + 1) : 0));
    },
    rank: () => { const r = B.rank(); print(`<span class="g">${r.name}</span>, ${r.xp} XP`); },
    whoami: () => print('student, the most important part of any security system'),
    sudo: () => print('<span class="e">Nice try. Least privilege means you do not get root here.</span>'),
    open: a => { const map = { home: 'index', threats: 'threats', defence: 'defence', arcade: 'arcade', help: 'help' }; if (map[a]) location.href = map[a] + '.html'; else print('<span class="e">Pages: ' + Object.keys(map).join(', ') + '</span>'); },
    clear: () => { out.innerHTML = ''; }
  };
  const history_ = []; let hi = 0;
  function exec(line) {
    print(`<span class="g">$</span> ${esc(line)}`);
    const [cmd, ...rest] = line.trim().split(/\s+/);
    if (!cmd) return;
    history_.push(line); hi = history_.length; used('terminal');
    const fn = Object.prototype.hasOwnProperty.call(CMDS, cmd.toLowerCase()) && CMDS[cmd.toLowerCase()];
    if (fn) fn(rest.join(' ')); else print(`<span class="e">Unknown command: ${esc(cmd)}.</span> Type help.`);
  }
  $('#termForm').addEventListener('submit', e => { e.preventDefault(); exec(tin.value); tin.value = ''; });
  tin.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') { hi = Math.max(0, hi - 1); tin.value = history_[hi] || ''; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { hi = Math.min(history_.length, hi + 1); tin.value = history_[hi] || ''; e.preventDefault(); }
    else if (e.key === 'Tab' && tin.value && !tin.value.includes(' ')) { const m = Object.keys(CMDS).find(c => c.startsWith(tin.value)); if (m) { tin.value = m + ' '; e.preventDefault(); } }
  });
  $('#termQuick').innerHTML = ['help', 'scan', 'explain phishing', 'password tiger123', 'caesar 13 secret', 'rank'].map(c => `<button class="chip mono" data-c="${c}">${c}</button>`).join('');
  $('#termQuick').addEventListener('click', e => { if (e.target.dataset.c) exec(e.target.dataset.c); });
  print('<span class="c">Welcome to the training shell.</span> Type <span class="a">help</span> to begin.');

  show(location.hash.slice(1) || 'password');
})();
