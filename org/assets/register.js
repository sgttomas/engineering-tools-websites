'use strict';
const $ = (id) => document.getElementById(id);
const stages = ['All entries', 'Admitted', 'In review', 'Candidates', 'Notices'];
// A candidate is a separate record, never a finding or admission.
let records = window.previewRecords || [];
const intro = [
  ['No records yet', 'A public listing on .dev carries no professional standing here.'],
  [
    'No versions have been admitted',
    'Admission would identify the precise version, scope, findings and engineers responsible.',
  ],
  [
    'No reviews are under way',
    'A review begins when the claim, evidence and responsible reviewers have been identified.',
  ],
  [
    'No candidates have been listed',
    'Candidacy is the first step. It does not establish suitability for professional practice.',
  ],
  ['No notices have been issued', 'Corrections, changes of scope and withdrawals will be recorded here.'],
];
// An original foldout showing a routed line above the leaves of the manual.
const plate = `<svg class="plate" viewBox="0 0 160 116" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round">
<g stroke-width="1.1">
 <path d="M7 74 81 109 154 74v-7L81 102 7 67zM7 70 81 105 154 70M81 109v-7"/>
 <path fill="var(--paper)" d="M7 67 76 34l78 33-73 35z"/><path d="m43 50 74 35M49 47l75 35"/>
 <path d="m14 67 24-12m-19 14 24-12m-19 14 24-12m-19 15 16-8m-11 10 16-8m-10 11 20-10m-15 12 24-12m-19 14 23-11m-18 14 15-7m-10 10 23-11m-18 14 23-11m-18 14 24-12m-19 14 24-11" opacity=".8"/>
 <path d="M94 68 111 60 134 70 117 78zM101 68l10-5 15 7-10 5z"/>
</g>
<g stroke-width="2" stroke-dasharray="3 3"><path d="M30 39v23m98-37v43"/></g>
<g stroke-width="1.9" fill="var(--paper)">
 <path d="M31 47 57 34v-2l20 10a18 18 0 0 0 15 0l39-19-5-10-41 20L64 22q-8-5-15 0L26 34Z"/>
 <path d="m28 38 24-12q4-3 11 0l17 9q5 3 10 0l37-18M33 42l18-10m33 7q4 1 8-1l36-17" stroke-width="1"/>
 <path d="m121 17 7-5c7 0 15 17 8 22l-7 4c-7 0-14-17-8-21Z"/>
 <ellipse cx="125" cy="27" rx="6.5" ry="12" transform="rotate(-28 125 27)"/>
 <path d="m21 31 7-4c7-2 19 16 12 23l-7 5c-8 2-19-18-12-24Z"/>
 <ellipse cx="27" cy="43" rx="8.2" ry="14" transform="rotate(-28 27 43)"/><ellipse cx="27" cy="43" rx="4.5" ry="8" transform="rotate(-28 27 43)"/>
</g></svg>`;
const pages = {
  method: reviewPage,
  bend: evidencePage,
  example: `<h2>Reaction at a pipe support</h2><p class="tag">Illustration only · No review or finding</p>
 <p>A horizontal span rests on a pin at A and a roller at B. Move a single 12 kN load along the 6 m span. The calculation neglects self-weight.</p>
 <div class="problem">
 <svg viewBox="0 0 400 136" role="img" aria-label="Simply supported span with a vertical point load positioned between supports A and B" fill="none" stroke="currentColor" stroke-width="1.5">
 <path stroke-width="4" d="M38 60H362"/><path d="m38 61-13 18h26zM18 80h40m-35 0-6 6m14-6-6 6m14-6-6 6m14-6-6 6m14-6-6 6M341 81h42m-36 2-6 6m14-6-6 6m14-6-6 6m14-6-6 6m14-6-6 6"/>
 <circle cx="362" cy="71" r="9"/>
 <path d="M38 100v28m324-28v28M38 115h142m40 0h142M33 120l10-10m314 10 10-10"/>
 <g stroke="none" fill="currentColor" font-size="15" text-anchor="middle"><text x="16" y="56">A</text><text x="384" y="56">B</text><text x="200" y="120">6 m</text></g>
 <g id="force" stroke="var(--brass)" fill="var(--brass)"><text x="0" y="18" text-anchor="middle" stroke="none" font-size="15">12 kN</text><path stroke-width="2" d="M0 25V57m0 0-5-10h10Z"/></g></svg>
 <label for="position">Distance from A <output id="distance"></output></label>
 <input id="position" type="range" min="0.5" max="5.5" step="0.5" value="2">
 <div id="result" aria-live="polite"></div></div>
 <h3>What could be checked?</h3><p>Taking moments about A gives the reaction at B. Multiply 12 kN by the distance from A and divide by 6 m. The reaction at A is the balance of the load.</p><p>A reviewer could compare the two reactions with the output of a particular solver build. This check says nothing about lift-off, friction, thermal loads or code compliance. No software result has been examined here.</p>`,
  stewards: `<h2>Who stands behind a finding?</h2><p>Professional engineers would maintain the register by invitation. Each finding should name the responsible reviewers, their scope and any declared interests. The record and subsequent corrections would be open to everyone.</p><p>No reviewers have been listed. A candidate listing conveys no assurance. The professional responsible for a design decides whether the evidence applies to that work.</p><button data-page="method">Read the proposed review process →</button>`,
  privacy: `<h2>Private reference libraries</h2><p>Only material authorized for public release belongs in this register. Keep restricted collections, training data and client records with their owner.</p><p>The library builder creates an index in your browser. You choose where to keep it.</p><a href="https://engineering-tools.dev/#library" data-cross>Open the local library builder ↗</a>`,
};
function updateBeam() {
  const x = Number($('position').value),
    b = (12 * x) / 6;
  $('distance').value = x.toFixed(1) + ' m';
  $('position').setAttribute('aria-valuetext', x.toFixed(1) + ' metres from A');
  $('force').setAttribute('transform', 'translate(' + (38 + (324 * x) / 6) + ' 0)');
  $('result').textContent = 'A = ' + (12 - b).toFixed(1) + ' kN   ·   B = ' + b.toFixed(1) + ' kN';
}
function candidate(r) {
  return `<div class="entryTitle">${plate}<div><p class="tag">Candidate only</p><h2>${r.name} · ${r.subtitle}</h2></div></div>
 <p>${r.summary}</p>
 <dl class="scope"><dt>Subject</dt><dd>Reference manual</dd><dt>Registration</dt><dd>${r.registration || 'Recorded'}</dd>
 <dt>Edition</dt><dd>None selected</dd><dt>Professional review</dt><dd>None under way</dd>
 <dt>Authentication</dt><dd>None recorded</dd></dl>
 <p>This candidacy concerns the manual. Neither the manual nor the application has been admitted. The worked cases are supplied by the project.</p><button data-page="bend">Trace one historical benchmark →</button>
 <div class="refs"><a href="${r.url}" target="_blank" rel="noopener">Read the manual ↗</a><a href="${r.project}" data-cross>View development on .dev ↗</a></div>`;
}
// A handoff is rendered only after an explicit site publication. Never query
// the private office or interpolate release field values into HTML.
function renderFinding(record) {
  const box = $('page');
  box.replaceChildren();
  for (const [tag, value] of [
    ['h2', record.name + ' · ' + record.subtitle],
    ['p', record.stage + ' · ' + record.version],
    ['p', record.summary],
    ['h3', 'Limits of this finding'],
    ['p', record.limitations],
    ['p', 'Licence · ' + record.licence],
  ]) {
    const el = document.createElement(tag);
    el.textContent = value;
    box.append(el);
  }
  const refs = document.createElement('div');
  refs.className = 'refs';
  for (const [label, url] of [
    ['Examined resource', record.url],
    ['Public evidence', record.evidence],
  ]) {
    if (!/^https:\/\//.test(url)) continue;
    const a = document.createElement('a');
    a.href = url;
    a.textContent = label + ' ↗';
    refs.append(a);
  }
  box.append(refs);
}
function openPage(key) {
  const record = records.find((r) => r.id === key && r.stage === 'Candidates');
  const content = record ? candidate(record) : pages[key];
  const finding = records.find((r) => r.id === key && r.stage === 'Admitted');
  if (finding) renderFinding(finding);
  else if (content) $('page').innerHTML = content;
  else return;
  for (const a of $('page').querySelectorAll('a:not([data-cross])')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  const title = $('page').querySelector('h2');
  title.id = 'pageTitle';
  title.tabIndex = -1;
  if (key === 'bend') loadBend();
  if (key === 'example') {
    $('position').oninput = updateBeam;
    updateBeam();
  }
  if (!$('panel').open) $('panel').showModal();
  title.focus({ preventScroll: true });
  $('panel').scrollTop = 0;
}
let stage = 0;
function render() {
  const q = $('term').value.trim().toLowerCase(),
    type = $('type').value;
  const matches = records.filter(
    (r) =>
      (!$('type').selectedIndex || r.type === type) &&
      q
        .split(/\s+/)
        .every((w) =>
          [r.name, r.subtitle, r.type, r.summary, r.keywords, r.version || '']
            .join(' ')
            .toLowerCase()
            .includes(w),
        ),
  );
  const staged = (i) => matches.filter((r) => !i || r.stage === stages[i]);
  const area = $('records'),
    visible = staged(stage);
  const buttons = Array.from($('tabs').children);
  buttons.forEach((b, i) => {
    const count = staged(i).length;
    b.setAttribute('aria-pressed', i === stage);
    b.innerHTML = stages[i] + ' <span>' + count + '</span>';
    $('stage').options[i].textContent = stages[i] + ' (' + count + ')';
  });
  $('stage').selectedIndex = stage;
  $('notice').textContent =
    visible.length + ' ' + (visible.length === 1 ? 'record' : 'records') + ' · ' + stages[stage];
  area.replaceChildren();
  const filtered = q || $('type').selectedIndex;
  if (!visible.length) {
    const other = matches.length && stage;
    const [title, desc] = intro[stage];
    const message = filtered ? 'No matches in ' + stages[stage].toLowerCase() : title;
    area.innerHTML =
      '<div class="empty"><h3>' +
      message +
      '</h3><p>' +
      (filtered
        ? other
          ? 'Your search matches another section of the register.'
          : 'Try another name or remove a filter.'
        : desc) +
      '</p>' +
      (other ? '<button id="other">See all matching entries →</button>' : '') +
      (!filtered && !other ? '<button data-page="method">Read the proposed review process →</button>' : '') +
      '</div>';
    if ($('other')) $('other').onclick = () => changeStage(0);
  }
  for (const r of visible) {
    const entry = document.createElement('article');
    entry.className = 'entry';
    if (r.stage !== 'Candidates') {
      const title = document.createElement('h3'),
        link = document.createElement('a'),
        summary = document.createElement('p');
      if (r.stage === 'Admitted') {
        link.href = '#finding/' + r.id;
        link.dataset.page = r.id;
      } else link.href = r.record;
      link.textContent = r.name + ' · ' + r.version + ' · ' + r.stage;
      summary.textContent = r.summary;
      title.append(link);
      entry.append(title, summary);
      area.append(entry);
      continue;
    }
    entry.innerHTML = `${plate}<div><span class="tag">Candidate${r.registration ? ' · Registration ' + r.registration.toLowerCase() : ''}</span>
   <h3><a data-page="${r.id}" href="#candidate/${r.id}">${r.name} · ${r.subtitle}</a></h3>
   <p>${r.summary}</p><span class="detailLink">View candidate →</span></div>`;
    area.append(entry);
  }
  if (filtered) {
    const reset = document.createElement('button');
    reset.textContent = 'Clear search and filters';
    reset.className = 'reset';
    reset.onclick = () => {
      $('term').value = '';
      $('type').selectedIndex = 0;
      changeStage(0);
      $('term').focus();
    };
    area.append(reset);
  }
}
function changeStage(i) {
  stage = i;
  render();
  if ($('tabs').offsetWidth) $('tabs').children[i].focus({ preventScroll: true });
}
stages.forEach((label, i) => {
  const tab = document.createElement('button');
  tab.textContent = label;
  tab.onclick = () => changeStage(i);
  $('tabs').append(tab);
  $('stage').append(new Option(label, i));
});
$('term').oninput = render;
$('type').onchange = render;
$('stage').onchange = () => changeStage($('stage').selectedIndex);
function readLocation() {
  if (location.hash.startsWith('#finding/')) openPage(location.hash.slice(9));
  else if (location.hash.startsWith('#candidate/')) openPage(location.hash.slice(11));
  else if (location.hash === '#verification') openPage('bend');
  else if (location.hash === '#example') openPage('example');
  else $('panel').close();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (b) {
    if (b.tagName === 'A' && (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey || e.button !== 0)) return;
    e.preventDefault();
    if (b.tagName === 'A' && !window.embeddedPreview) history.pushState(null, '', b.getAttribute('href'));
    openPage(b.dataset.page);
  }
  if (e.target === $('panel') || e.target.closest('#close')) $('panel').close();
});
$('panel').addEventListener('close', () => {
  if (
    location.hash.startsWith('#finding/') ||
    location.hash.startsWith('#candidate/') ||
    ['#example', '#verification'].includes(location.hash)
  )
    history.replaceState(null, '', location.pathname + location.search);
});
window.addEventListener('hashchange', readLocation);
async function loadRecords() {
  if (!window.previewRecords) {
    try {
      const response = await fetch('assets/records.json', { cache: 'no-store' });
      if (!response.ok) throw new Error();
      records = await response.json();
    } catch {
      $('records').textContent = 'The register is temporarily unavailable. Reload to try again.';
      for (const el of document.querySelectorAll('#tabs button,#term,#type,#stage')) el.disabled = true;
      if (!location.hash.startsWith('#candidate/')) readLocation();
      return;
    }
  }
  render();
  readLocation();
}
loadRecords();
