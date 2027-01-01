'use strict';
// Public hand-reference values, not outputs of a new solve.
// See the source links in the example and the separate reproduction test.
const bendReference = [
  // k, anchor force H (N), V (N), moment (N m), T2 vertical motion (mm)
  [1, 11636.12454, 7635.238153, -21598.43094, 6.691964071],
  [5, 7461.555977, 4329.778531, -17285.91674, 6.468273963],
  [10, 6144.267267, 3301.677847, -15892.86043, 6.417658716],
  [20, 5282.037255, 2654.674339, -14924.93527, 6.419030749],
];
const sourceBase =
  'https://github.com/sgttomas/SWBPIPE/blob/3cd73021dcada064ecab358c4c92e3f79c9e8240/validation/';
const requirements =
  'https://github.com/sgttomas/SWBPIPE/blob/40e6e03a9c4020eff41e9f675113deb42d827d4f/docs/PRD.md#L794-L864';

const evidencePage = `
<h2>A heated bend between anchors</h2>
<p class="tag">SWBPIPE VI–A4 · Archived verification example</p>
<p>What changes when the elbow is more flexible? A 3 m leg turns through a 0.5 m radius into a 4 m leg. Both ends are fixed. The temperature rises uniformly by 150 K.</p>
<div class="bend">
<svg viewBox="0 0 400 174" role="img" aria-label="Fixed anchor A at the bottom of the vertical leg. The elbow leads to T2, then a horizontal run to fixed anchor B." fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round">
  <path d="M106 142V52a15 15 0 0 1 15-15H241" stroke-width="8"/>
  <path d="M106 142V52a15 15 0 0 1 15-15H241" stroke="var(--paper)" stroke-width="5"/>
  <path d="M106 76V52a15 15 0 0 1 15-15H139" stroke="var(--brass)" stroke-width="2.5"/>
  <path d="M89 143h34m-29 0-7 7m14-7-7 7m14-7-7 7m14-7-7 7m14-7-7 7 M242 20v34m0-29 7-7m-7 14 7-7m-7 14 7-7m-7 14 7-7m-7 14 7-7"/>
  <path d="M121 27V8m121 5H204m-45 0H121m121-6v10M114 52h51m-5 4V85m0 24v33m-22 0h32M117 17l8-8m113 8 8-8m-90 47 8-8m-8 94 8-8" opacity=".7"/>
  <path d="M120 37 76 37M82 33l-6 4 6 4M121 37V17m-4 6 4-6 4 6" stroke="var(--brass)"/>
  <circle cx="121" cy="37" r="3" fill="var(--brass)" stroke="none"/>
  <g font-size="14" fill="currentColor" stroke="none"><text x="85" y="32">T₂</text><text x="169" y="18">4 m</text><text x="147" y="101">3 m</text><text x="100" y="168">A</text><text x="257" y="42">B</text><text x="196" y="101">ΔT = +150 K</text><text x="196" y="124" id="factor"></text></g>
</svg>
<fieldset><legend>Elbow flexibility factor, k</legend><div class="factors">${bendReference.map(([k], i) => `<button data-factor="${i}" aria-pressed="${i === 0}">${k}</button>`).join('')}</div></fieldset>
<div id="values" aria-live="polite"></div>
</div>
<p class="caption">Hand reference, rounded for display. Forces act on the pipe. Right, up and counterclockwise are positive. The four cases are discrete. This page does not run SWBPIPE.</p>
<h3>Why the horizontal movement stays fixed</h3>
<p>In the bending-only reference, the top leg lengthens thermally. Anchor B cannot move, so T₂ moves left by 12 × 10⁻⁶/K × 150 K × 4 m = 7.2 mm, independent of k. The reactions change with the bend flexibility.</p>
<details open><summary>What the benchmark established</summary>
<p>The hand calculation releases anchor B and solves for the three reactions that restore its position and rotation. The archived test used the bend element and frame solver directly, with axial rigidity multiplied by 10⁵ to approximate bending alone.</p>
<table><caption>Recorded maxima across the four cases</caption><thead><tr><th>Check</th><th>Reported</th><th>Limit</th></tr></thead>
<tbody><tr><td>Reaction error, relative</td><td>5.8 × 10⁻⁸</td><td>5 × 10⁻⁷</td></tr>
<tr><td>Force residual</td><td>2.9 × 10⁻⁵ N</td><td>10⁻³ N</td></tr>
<tr><td>Moment residual</td><td>7.1 × 10⁻⁵ N·m</td><td>10⁻³ N·m</td></tr></tbody></table>
<p>Those limits belong to this historical benchmark. It bypassed desktop model entry and the product’s load generation. It establishes no current release status, design validation or code compliance.</p>
<div class="refs"><a href="https://swbpipe.org/cases/expansion-loop.html">Case VI–A4 ↗</a><a href="${sourceBase}hand_calcs/mechanics/expansion_loop_curved_bend_thermal.md#expected-values">Hand calculation ↗</a><a href="${sourceBase}benchmarks/mechanics/src/lib.rs#L3144-L3244">Benchmark · 3cd7302 ↗</a></div>
</details>
<details><summary>What would validation add?</summary>
<p>Match the two models’ geometry, sections, materials, units and support states. Compare weight alone with rigid supports, then thermal movement without friction. Introduce pressure, springs, friction and changing supports one effect at a time. Explain discrepancies as they appear.</p>
<p>Decide whether those assumptions represent the actual installation. The design check remains with the responsible engineer using an accepted validation route.</p>
<div class="refs"><a href="https://swbpipe.org/validation.html">Validation Elsewhere ↗</a></div></details>
<button data-page="method">How to read the evidence →</button>`;

function loadBend() {
  function select(i) {
    const [k, h, v, m, y] = bendReference[i];
    $('factor').textContent = 'k = ' + k;
    for (const b of $('page').querySelectorAll('[data-factor]'))
      b.setAttribute('aria-pressed', Number(b.dataset.factor) === i);
    $('values').innerHTML =
      `<div><small>At anchor A</small><b>${(h / 1000).toFixed(3)} kN →</b><b>${(v / 1000).toFixed(3)} kN ↑</b><b>−${(-m / 1000).toFixed(3)} kN·m</b></div><div><small>At tangent T₂</small><b>7.200 mm ←</b><b>${y.toFixed(3)} mm ↑</b></div>`;
  }
  for (const b of $('page').querySelectorAll('[data-factor]'))
    b.onclick = () => select(Number(b.dataset.factor));
  select(0);
}

const reviewPage = `<h2>What does the evidence support?</h2><p class="tag">Proposed review process</p>
<p>A candidate identifies a resource. A finding would identify one version, the exact claim examined and the professional engineer responsible.</p>
<h3>1. Establish the reference</h3>
<p>Record inputs, units, assumptions and signed results. Specify tolerances and their basis before comparing. Reproducing an earlier build is a regression check. An independent calculation tests the answer itself.</p>
<p>SWBPIPE’s rebuild requires a case sensitive enough that omitting the effect would change a checked response by at least 100 times its allowed error. This is a project requirement, not a general rule of the register.</p>
<a href="${requirements}">SWBPIPE requirements CON-01 and CON-02 ↗</a>
<h3>2. Identify the path exercised</h3>
<p>Keep reference values, observed values, discrepancies and disposition together. Record the revision, command, date and the parts the test bypasses.</p>
<button data-page="bend">Inspect the curved-bend benchmark →</button>
<p>In the archived pressure comparison, 79 reference cases ran in two solver modes and two document versions. The 316 configurations exercised the product API. Desktop authoring, the command line and report export were outside the test.</p>
<div class="refs"><a href="https://swbpipe.org/cases/restrained-bend-pressure-thermal-weight.html">Case VI–A3 ↗</a><a href="https://swbpipe.org/evidence/restrained-bend-pressure-thermal-weight-execution.json">Execution record · 12 Oct 2026 ↗</a></div>
<h3>3. Validate the intended use</h3>
<p>Check that the model represents the physical problem and that the actual workflow preserves the relevant inputs and results. Reconcile one difference at a time. A numerical match alone cannot establish fitness for a design.</p>
<a href="https://swbpipe.org/validation.html">SWBPIPE validation guidance ↗</a>
<h3>4. Publish the boundaries</h3>
<p>Name the reviewers, relevant interests, decision date, criteria and exclusions. Identify any authenticated document individually. Keep corrections and withdrawals visible. A later version needs its own decision.</p>
<p>SWBPIPE preserves a withdrawn pressure case because the original model omitted longitudinal pressure stress. A test that faithfully reproduces an incorrect assumption can still mislead.</p>
<div class="refs"><a href="https://swbpipe.org/cases/thermal-pressure-axial.html">Withdrawn case VI–W1 ↗</a></div>
<button data-page="example">Try a simple equilibrium check →</button>`;
