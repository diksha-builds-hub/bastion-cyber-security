/* Emergency guide: tailored checklists and a complaint summary. */
(function () {
  'use strict';
  const { $, $$, esc } = B;
  const C = [
    ['Money was taken', ['Call 1930 immediately', 'Call your bank and block the card, account or UPI', 'Note every transaction ID and the time', 'File a complaint at cybercrime.gov.in', 'Ignore anyone offering to recover the money for a fee']],
    ['My account was hacked', ['Use the service\'s official "recover account" option', 'Change the password from a clean device', 'Sign out of all other sessions', 'Check the recovery email, phone and forwarding rules', 'Turn on a second login step', 'Warn contacts not to trust messages sent from it']],
    ['I tapped a bad link or app', ['Turn on flight mode', 'Uninstall any app you just installed', 'Run your phone or computer\'s security scan', 'Change passwords you typed, using another device', 'Watch bank alerts closely for a few weeks']],
    ['My files are locked', ['Disconnect from Wi-Fi and unplug network cables', 'Do not pay or delete anything', 'Photograph the ransom note', 'Report to CERT-In and cybercrime.gov.in', 'Restore from an offline backup only after the device is cleaned']],
    ['Someone is harassing or blackmailing me', ['Do not pay and do not send anything more', 'Screenshot messages, profiles and links', 'Block after saving the evidence', 'Report on the platform and at cybercrime.gov.in', 'Tell a trusted adult or friend today', 'Call 112 if you feel unsafe']],
    ['My phone was lost or stolen', ['Lock or erase it using your phone\'s "find my device" service', 'Ask your operator to block the SIM', 'Block the handset through sancharsaathi.gov.in', 'File a police report', 'Change email and banking passwords']]
  ];
  $('#cases').innerHTML = C.map((c, i) => `<button class="card pick" data-c="${i}" aria-pressed="false">${c[0]}</button>`).join('');
  const boxes = () => $$('#plan input');
  const count = () => { $('#planCount').textContent = `${boxes().filter(b => b.checked).length} of ${boxes().length} done`; };
  $('#cases').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    const c = C[+b.dataset.c];
    $$('.pick').forEach(p => p.setAttribute('aria-pressed', p === b));
    $('#planTitle').textContent = c[0] + ': do these in order';
    $('#plan').innerHTML = c[1].map((s, i) => `<li style="animation-delay:${i * 80}ms"><label><input type="checkbox" id="step-${i}"><span>${esc(s)}</span></label></li>`).join('');
    $('#planBox').hidden = false; count();
    $('#planBox').scrollIntoView({ behavior: B.motion() ? 'smooth' : 'auto', block: 'nearest' });
    B.award('plan', 8, 'You know the drill');
  });
  $('#plan').addEventListener('change', count);

  $('#cForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => $(id).value.trim() || 'not known';
    const when = $('#cWhen').value ? new Date($('#cWhen').value).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' }) : 'not known';
    $('#cOut').textContent = `CYBER CRIME COMPLAINT SUMMARY\n\nName: ${v('#cName')}\nDate and time of incident: ${when}\nAmount lost (Rs): ${v('#cAmount')}\nTransaction / UTR number: ${v('#cTxn')}\nSuspect contact, link or ID: ${v('#cFrom')}\n\nWhat happened:\n${v('#cStory')}\n\nI request that this be registered and that any funds involved be traced and frozen.`;
    $('#cResult').hidden = false;
  });
  $('#cCopy').addEventListener('click', () => B.copy($('#cOut').textContent, $('#cOut')));
})();
