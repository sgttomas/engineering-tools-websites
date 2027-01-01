'use strict';
const $ = (id) => document.getElementById(id);
for (let i = 0; i < 32; i++) {
  const petal = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  petal.setAttribute('d', 'M30 1q-4.4 3.5 0 6 4.4-2.5 0-6Z');
  petal.setAttribute('fill', 'none');
  petal.setAttribute('stroke', 'currentColor');
  petal.setAttribute('transform', 'rotate(' + 11.25 * i + ' 30 30)');
  $('seal').append(petal);
}
const pages = {
  method: `<h2>How a review could work</h2><p>This process is a proposal. No review programme has opened.</p>
 <h3>1. Identify the candidate</h3><p>Point to a public release, tagged source revision, model checkpoint or dataset edition. Define the claim and the intended conditions of use. The publisher keeps the files.</p>
 <h3>2. Examine the claim</h3><p>Invited reviewers would check the implementation against the stated method and assess the evidence for its intended use. A component finding covers only the named component.</p>
 <h3>3. Record the finding</h3><p>Publish the exact version, findings, limits, named reviewers and dated evidence. Record any professional authentication with the document it covers. Later changes require their own assessment.</p>
 <button data-page="example">See a piping example →</button>`,
  example: `<h2>What would a review cover?</h2><p>Illustrative example only. SWBPIPE has no review record here.</p><h3>A single pipe support</h3><p>Suppose a reviewer examines the vertical reaction at a support under a specified load. The record would identify the solver revision, geometry, restraints, units and load, then compare its output with an independent calculation.</p><p>That comparison alone cannot establish how the solver treats a lifting support or whether an entire piping system meets a code. Those are separate questions.</p>
 <a href="https://engineering-tools.dev/#project/swbpipe" data-cross>View SWBPIPE development ↗</a>`,
  stewards: `<h2>Who stands behind a finding?</h2><p>The register is being established. No reviewers have been listed and no tools have been admitted.</p><p>Professional engineers would maintain the register by invitation. Each finding should name its responsible reviewers, their scope and any declared interests. The record and subsequent corrections would be open to everyone.</p><p>The professional responsible for a design still decides whether the evidence applies to that work.</p><button data-page="method">Read the proposed review process →</button>`,
  privacy: `<h2>Private reference libraries</h2><p>Only material authorized for public release belongs in the register. Keep restricted collections, training data and client documents with their owner.</p><p>The library builder on Engineering Tools.dev creates an index in your browser. You choose where to keep it.</p><a href="https://engineering-tools.dev/#library" data-cross>Open the local library builder ↗</a>`,
};
function openPage(key) {
  $('page').innerHTML = pages[key];
  if (!$('panel').open) $('panel').showModal();
  $('panel').scrollTop = 0;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.page) openPage(b.dataset.page);
  if (e.target === $('panel') || b?.id === 'close') $('panel').close();
});
const stages = ['Admitted versions', 'In review', 'Candidates', 'Notices'];
const intro = [
  [
    'No versions have been admitted',
    'The register is being established. Each entry will identify the version, scope of review, supporting evidence and responsible engineers.',
  ],
  [
    'No reviews are under way',
    'When review begins, each record will identify the specific claim being examined and the reviewers responsible.',
  ],
  [
    'No candidates have been listed',
    'The proposed submission process will cover applications, components, development tools, libraries, models and datasets.',
  ],
  ['No notices have been issued', 'Corrections, changes of scope and withdrawals will be recorded here.'],
];
// Only dated, reviewed records belong here. Never import listings from .dev.
const records = [];
let stage = 0;
function render() {
  const q = $('term').value.trim().toLowerCase(),
    type = $('type').value;
  const matches = records.filter(
    (r) =>
      r.stage === stages[stage] &&
      (!$('type').selectedIndex || r.type === type) &&
      (r.name + ' ' + r.version).toLowerCase().includes(q),
  );
  const area = $('records');
  area.replaceChildren();
  for (const r of matches) {
    const entry = document.createElement('article');
    entry.className = 'entry';
    const title = document.createElement('h3');
    title.textContent = r.name + ' · ' + r.version;
    const scope = document.createElement('p');
    scope.textContent = r.scope;
    const record = document.createElement('a');
    record.textContent = 'Read the record →';
    record.href = r.record;
    entry.append(title, scope, record);
    area.append(entry);
  }
  if (matches.length) return;
  const [title, desc] = intro[stage];
  const filtered = q || $('type').selectedIndex;
  const swb =
    q.length >= 3 && ('swbpipe'.includes(q) || q.includes('swbpipe')) && $('type').selectedIndex <= 1;
  area.innerHTML =
    '<h3>' +
    (filtered ? 'No matching records' : title) +
    '</h3><p>' +
    (filtered
      ? swb
        ? 'SWBPIPE is in development. No version has been admitted to the register.'
        : 'Try a different resource name or version. A public listing on .dev carries no standing here.'
      : desc) +
    '</p>' +
    (swb
      ? '<a href="https://engineering-tools.dev/#project/swbpipe" data-cross>View development on .dev ↗</a>'
      : filtered
        ? '<button id="reset">Clear search and filters →</button>'
        : '<button data-page="method">Read the proposed review process →</button>');
  if ($('reset'))
    $('reset').onclick = () => {
      $('term').value = '';
      $('type').selectedIndex = 0;
      render();
    };
}
stages.forEach((label, i) => {
  const tab = document.createElement('button');
  tab.textContent = label;
  tab.setAttribute('aria-pressed', i === 0);
  tab.onclick = () => {
    stage = i;
    Array.from($('tabs').children).forEach((t, j) => t.setAttribute('aria-pressed', j === i));
    render();
  };
  $('tabs').append(tab);
});
$('term').oninput = render;
$('type').onchange = render;
render();
