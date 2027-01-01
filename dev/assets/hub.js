'use strict';
const $ = (id) => document.getElementById(id);
const icons = {
  rows: 'M3 5h3M10 5h11M3 12h3M10 12h11M3 19h3M10 19h11',
  save: 'M6 4q0-2 2-2h8q2 0 2 2v17l-6-4-6 4Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  plus: 'M4 12h16M12 4v16',
  close: 'M5 5l14 14M19 5 5 19',
  sort: 'M3 6h18M3 12h12M3 18h6',
  list: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  app: 'M2 4h20v16H2zM2 9h20M6 6.5h.3M9 6.5h.3',
  component: 'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',
  tools:
    'M3 21l10-10a6 6 0 0 1 7-8l-4 4 2 2 4-4a6 6 0 0 1-8 7L5 22ZM3 3l4 1 2 4-2 1-4-4zM9 9l2 2m4 3 7 6-2 2-7-7',
  reference: 'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM12 6v15',
  brain:
    'M8 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 6l8 5m0 2-8 5M5 8v8',
  data: 'M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
  scale: 'M12 3v18m-6 0h12M2 6h20M6 6 2 15h8ZM18 6l-4 9h8ZM2 15q4 5 8 0m4 0q4 5 8 0',
};
const kinds = ['list', 'app', 'component', 'tools', 'reference', 'brain', 'data'];
const colors = [
  [],
  ['#175abb', '#e4efff'],
  ['#087666', '#d9f4ef'],
  ['#9b531d', '#ffedd8'],
  ['#96482e', '#fae8df'],
  ['#6944b7', '#eee9fb'],
  ['#315c85', '#deeffb'],
];
const art = {
  workspace: '<path d="M3 5h34v27H3zM3 12h34M12 12v20M7 8.5h1M12 8.5h1M17 8.5h1M16 18l4 4-4 4M23 26h8"/>',
  pipe: '<g transform="rotate(-30 20 20)"><path d="M3 20h7q15 0 15-14V4m10 0v3q0 23-24 23H3M9 20v10M26 10l8 1M4 17h4v16H4zM22 3h16v4H22z"/><path stroke-dasharray="2 2" d="M0 25h11Q30 25 30 7V0"/></g>',
  layers: '<path d="M3 13 20 4l17 9-17 9zM3 19l17 9 17-9M3 25l17 9 17-9M11 9l17 9M19 6l16 8"/>',
  wave: '<path d="M3 31h34M7 35V5M9 30Q25 29 32 4M10 26Q24 25 27 5M10 22Q20 21 22 6M10 18 16 7"/>',
  model:
    '<path d="M6 8l13 12L6 32M6 8l14-4 14 8-14 8 14 8-14 8L6 32V8m28 4v16M20 4v32"/>' +
    [
      [6, 8],
      [19, 20],
      [6, 32],
      [20, 4],
      [34, 12],
      [34, 28],
      [20, 36],
    ]
      .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="2.8" fill="var(--bg)"/>')
      .join(''),
  truss: '<path d="M2 31 12 11h16l10 20H2L12 11l8 20 8-20v20M12 31V11M4 35h32"/>',
  book: '<path d="M3 7h8v26H3zM14 7h7v26h-7zM23 8l7-2 7 25-7 2zM4 12h6m5 0h5m5 1 6-2M4 28h6m5 0h5"/>',
  dataset:
    '<ellipse cx="20" cy="9" rx="14" ry="5"/><path d="M6 9v22a14 5 0 0 0 28 0V9M6 16a14 5 0 0 0 28 0M6 23a14 5 0 0 0 28 0"/>',
};
function icon(key) {
  return (
    '<i aria-hidden="true"><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    icons[key] +
    '"/></svg></i>'
  );
}
document.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
function esc(v) {
  return String(v).replace(/[&<>"']/g, (x) => '&#' + x.charCodeAt(0) + ';');
}
function safe(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.password ? u : null;
  } catch {
    return null;
  }
}
function link(label, url, cl = 'secondary') {
  return safe(url)
    ? '<a class="' +
        cl +
        '" target="_blank" rel="noopener noreferrer" href="' +
        esc(url) +
        '">' +
        esc(label) +
        ' ↗</a>'
    : '';
}
const saved = new Set();
try {
  for (const id of JSON.parse(localStorage.getItem('savedTools') || '[]')) saved.add(id);
} catch {}
let kind = 0,
  discipline = -1,
  onlySaved = false;
const style = (p) => '--t:' + colors[p.kind][0] + ';--bg:' + colors[p.kind][1];
function logo(p) {
  return (
    '<span aria-hidden="true" class="art" style="' +
    style(p) +
    '"><svg viewBox="0 0 40 40" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round">' +
    (art[p.icon] || art[['', 'truss', 'wave', 'layers', 'book', 'model', 'dataset'][p.kind]]) +
    '</svg></span>'
  );
}
function host(p) {
  const domain = safe(p.url).hostname;
  return (
    {
      'github.com': 'GitHub',
      'huggingface.co': 'Hugging Face',
      'gitlab.com': 'GitLab',
      'zenodo.org': 'Zenodo',
    }[domain] || domain
  );
}
let standing = window.previewRecords || [];
function registerLinks(p) {
  const records = standing.filter((r) => r.projectId === p.id);
  if (!records.length && !p.register) return '';
  if (!records.length) return '<a href="https://engineering-tools.org/" data-cross>Check .org status ↗</a>';
  return records
    .map((r) => {
      const status = {
        Candidates: 'Candidate',
        'In review': 'In review',
        Admitted: 'Admitted',
        Notices: 'Notice',
      }[r.stage];
      if (!status || (r.stage === 'Admitted' && !r.version))
        return '<a href="https://engineering-tools.org/" data-cross>Check .org status ↗</a>';
      const registration = r.registration === 'Pending' ? ' · Registration pending' : '';
      const subject = [r.subtitle || r.name, r.version].filter(Boolean).join(' ');
      const url =
        r.stage === 'Candidates'
          ? 'https://engineering-tools.org/#candidate/' + encodeURIComponent(r.id)
          : r.record;
      const target =
        safe(url)?.origin === 'https://engineering-tools.org' ? url : 'https://engineering-tools.org/';
      return `<a href="${esc(target)}" data-cross>.org · ${esc(subject)} · ${status}${registration} ↗</a>`;
    })
    .join('');
}
function statusSlot(p) {
  return `<div class="orgStatus" data-status="${esc(p.id)}">${registerLinks(p)}</div>`;
}
async function loadStanding() {
  if (window.designPreview) return;
  try {
    const response = await fetch('https://engineering-tools.org/assets/records.json', {
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (!response.ok) throw new Error();
    const records = await response.json();
    if (!Array.isArray(records)) throw new Error();
    standing = records;
  } catch {
    standing = [];
  }
  for (const el of document.querySelectorAll('[data-status]')) {
    const p = projects.find((x) => x.id === el.dataset.status);
    if (p) el.innerHTML = registerLinks(p);
  }
}
function card(p) {
  return `<article class="card${p.id === 'swbpipe' ? ' illustrated' : ''}" style="${style(p)}"><div class="row">${logo(p)}
 <div><h3><a href="#project/${p.id}" data-open="${p.id}">${esc(p.name)}</a></h3><small>${esc(p.by)} · ${esc(host(p))}</small></div></div>
 <button class="mark" data-save="${p.id}" aria-label="Save ${esc(p.name)}" aria-pressed="${saved.has(p.id)}">${icon('save')}</button>
 <p>${esc(p.text)}</p>
 ${p.id === 'swbpipe' ? '<img class="pipe" src="assets/pipe.webp" alt="Drawing of a pipe loop with flanged ends and two supports" width="1300" height="560">' : ''}
 <div class="meta"><span>${icon(kinds[p.kind])}${names[p.kind]}</span><span>${icon('scale')}${esc(p.licence)}</span>
 <span class="revision">${p.version === 'In development' ? '<b class="dot"></b>' : ''}${esc(p.version.replace(/^library-v/, 'v'))}</span></div>
 ${statusSlot(p)}
 ${p.example ? '<span class="sample">Example</span>' : ''}</article>`;
}
const fold = (s) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
function matchesTerms(p, words) {
  const haystack = fold(
    [
      p.name,
      p.by,
      p.text,
      p.licence,
      p.version,
      p.detail,
      fields[p.field],
      types[p.kind],
      names[p.kind],
      host(p),
      p.url,
      ...(p.terms || []),
      ...(p.workflow || []),
    ].join(' '),
  );
  return words.every((w) => haystack.includes(w));
}
function currentFilters() {
  const selected = [];
  if ($('query').value.trim()) selected.push(['query', $('query').value.trim()]);
  if (kind) selected.push(['kind', types[kind]]);
  if (discipline !== -1) selected.push(['field', fields[discipline]]);
  return selected;
}
function render() {
  $('mobileField').value = String(discipline);
  $('mobileKind').value = String(kind);
  const words = fold($('query').value).split(/\s+/);
  const base = projects.filter((p) => (!onlySaved || saved.has(p.id)) && matchesTerms(p, words));
  const scoped = base.filter((p) => discipline === -1 || p.field === discipline);
  const matches = scoped.filter((p) => !kind || p.kind === kind);
  if ($('sort').value === 'az') matches.sort((a, b) => a.name.localeCompare(b.name));
  if ($('sort').value === 'new') matches.sort((a, b) => (b.listed || 0) - (a.listed || 0));
  $('types').innerHTML = types
    .map(
      (v, i) =>
        `<button data-kind="${i}" aria-pressed="${kind === i}">${icon(kinds[i])}${v}<span>${i ? scoped.filter((p) => p.kind === i).length : scoped.length}</span></button>`,
    )
    .join('');
  $('disciplines').innerHTML = fields
    .map(
      (f, i) =>
        `<button data-field="${i}" aria-pressed="${discipline === i}">${f}<span>${base.filter((p) => p.field === i && (!kind || p.kind === kind)).length}</span></button>`,
    )
    .join('');
  $('heading').textContent = onlySaved ? 'Saved' : 'Catalogue';
  $('count').textContent = matches.length;
  $('status').textContent = matches.length + (matches.length === 1 ? ' resource' : ' resources') + ' found';
  $('saved').setAttribute('aria-pressed', onlySaved);
  const selected = currentFilters();
  $('active').innerHTML =
    selected
      .map(
        ([filter, value]) =>
          `<button data-clear="${filter}" aria-label="Remove filter ${esc(value)}"><span>${esc(value)}</span>${icon('close')}</button>`,
      )
      .join('') + (selected.length > 1 ? '<button data-act="reset">Clear all</button>' : '');
  const first = onlySaved && !saved.size;
  $('results').innerHTML =
    matches.map(card).join('') ||
    `<div class="empty"><h3>${first ? 'No saved resources yet' : 'No matches'}</h3><p>${first ? 'Select a bookmark to save a resource in this browser.' : 'Try a different term or remove a filter.'}</p><button data-act="all" class="secondary">Show all resources</button></div>`;
  $('source').textContent = onlySaved
    ? 'Bookmarks stay in this browser.'
    : projects.some((p) => p.example)
      ? 'Design preview. Entries marked “Example” illustrate the catalogue and are excluded from publication.'
      : 'Publishers host their own resources. A listing carries no professional endorsement.';
}
function show(context, body) {
  $('context').textContent = context;
  $('content').innerHTML = body;
  if (!$('panel').open) $('panel').showModal();
  const title = $('content').querySelector('h2');
  if (title) {
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
  $('panel').scrollTop = 0;
}
function detail(id) {
  const p = projects.find((p) => p.id === id);
  if (!p) return;
  const url = safe(p.url),
    github = url.hostname === 'github.com';
  const facts = [
    ['Maintainer', p.by],
    ['Discipline', fields[p.field]],
    ['Licence', p.licence],
    ['Version or status', p.version],
    ['Hosted by', url.hostname],
  ];
  const refs = [...(p.links || [])];
  if (!p.listed && github) {
    if (/^v?\d+\.\d+/.test(p.version))
      refs.unshift(['Release', p.url + '/releases/tag/' + encodeURIComponent(p.version)]);
    refs.push(['Issues', p.url + '/issues']);
  }
  const work = p.workflow
    ? `<section class="workflow"><h3>${p.version === 'In development' ? 'Intended use' : 'Example use'}</h3><ol>${p.workflow.map((part, i) => `<li><b>${['Input', 'Task', 'Output'][i]}</b>${esc(part)}</li>`).join('')}</ol></section>`
    : '';
  const primary = p.website
    ? link(p.id === 'chirality-library' ? 'Open release' : 'Project website', p.website, 'primary')
    : '';
  const org =
    statusSlot(p) +
    '<p class="note">Professional standing applies only to the subject and version identified in the public register.</p>';
  show(
    names[p.kind] + (p.example ? ' · Illustrative listing' : ''),
    `
 <div class="row">${logo(p)}<div><h2>${esc(p.name)}</h2><small>${esc(p.by)}</small></div></div>
 <p>${esc(p.text)}</p><div class="actions">${primary}${link(github ? 'View source' : url.hostname === 'huggingface.co' ? 'Open on Hugging Face' : 'Open resource', p.url, primary ? 'secondary' : 'primary')}</div>
 ${work}${p.detail ? '<p class="note">' + esc(p.detail) + '</p>' : ''}
 <dl class="facts">${facts.map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>').join('')}</dl>
 <div class="references">${refs.map(([title, url]) => link(title, url, 'ref')).join('')}</div>
 ${org}`,
  );
}
function reset() {
  discipline = -1;
  kind = 0;
  $('query').value = '';
  render();
}
function readLocation() {
  const id = location.hash.split('#project/')[1];
  if (location.hash === '#list') register();
  else if (location.hash === '#library') library();
  else if (id) detail(id);
  else $('panel').close();
}
function clearFilter(key) {
  if (key === 'kind') kind = 0;
  if (key === 'field') discipline = -1;
  if (key === 'query') $('query').value = '';
  render();
  const next = $('active').querySelector('button') || $('catalog');
  next.focus({ preventScroll: true });
}
function changeView(name) {
  $('results').classList.toggle('compact', name === 'list');
  for (const b of document.querySelectorAll('[data-view]'))
    b.setAttribute('aria-pressed', b.dataset.view === name);
}
let previous;
document.addEventListener('click', (e) => {
  const b = e.target.closest('button,a');
  if (!b) return;
  const d = b.dataset;
  if (d.open) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (!window.embeddedPreview) history.pushState(null, '', '#project/' + d.open);
    detail(d.open);
  }
  if (d.search) {
    onlySaved = false;
    discipline = -1;
    kind = 0;
    $('query').value = d.search;
    render();
    $('query').focus({ preventScroll: true });
  }
  if (d.clear) clearFilter(d.clear);
  if (d.view) changeView(d.view);
  if (d.kind !== undefined) {
    kind = Number(d.kind);
    render();
    document.querySelector('[data-kind="' + kind + '"]').focus({ preventScroll: true });
  }
  if (d.field !== undefined) {
    discipline = discipline === Number(d.field) ? -1 : Number(d.field);
    render();
    document.querySelector('[data-field="' + d.field + '"]').focus({ preventScroll: true });
  }
  if (d.save) {
    saved.has(d.save) ? saved.delete(d.save) : saved.add(d.save);
    try {
      localStorage.setItem('savedTools', JSON.stringify([...saved]));
    } catch {}
    render();
    (document.querySelector('[data-save="' + d.save + '"]') || $('saved')).focus({ preventScroll: true });
  }
  if (d.act === 'saved') {
    if (!onlySaved) {
      previous = { kind, discipline, term: $('query').value, sort: $('sort').value };
      onlySaved = true;
      reset();
    } else {
      onlySaved = false;
      kind = previous.kind;
      discipline = previous.discipline;
      $('query').value = previous.term;
      $('sort').value = previous.sort;
      render();
    }
  }
  if (d.act === 'reset' || d.act === 'all') {
    if (d.act === 'all') onlySaved = false;
    reset();
    $('catalog').focus({ preventScroll: true });
  }
  if (d.act === 'close') $('panel').close();
  if (d.act === 'add') register();
  if (d.act === 'private') library();
  if (d.act === 'about')
    show(
      'Listing policy',
      '<h2>Open development</h2><p>You can list a project at any stage if you own it or the responsible person or organization has authorized you to submit it. A permissive licence alone does not authorize a listing.</p><p>We check your relationship to the project, the public link and the licence before publication.</p><p>Check the rights for each collection, model and dataset separately. Professional assessment belongs to the public register.</p>',
    );
});
$('panel').addEventListener('close', () => {
  if (location.hash.startsWith('#project/') || location.hash === '#library' || location.hash === '#list')
    history.replaceState(null, '', location.pathname + location.search);
  if (!$('panel').open) $('content').replaceChildren();
});
$('panel').addEventListener('click', (e) => {
  if (e.target === $('panel')) $('panel').close();
});
$('mobileKind').innerHTML = options(types);
$('mobileField').innerHTML = '<option value="-1">All disciplines</option>' + options(fields);
$('mobileKind').onchange = () => {
  kind = Number($('mobileKind').value);
  render();
};
$('mobileField').onchange = () => {
  discipline = Number($('mobileField').value);
  render();
};
$('query').oninput = render;
$('sort').onchange = render;
document.querySelector('kbd').textContent = /Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !$('panel').open) {
    e.preventDefault();
    $('query').focus();
    $('query').select();
  }
});
window.addEventListener('hashchange', readLocation);
function hints() {
  $('sort').querySelector('[value=new]').hidden = !projects.some((p) => p.listed);
  for (const button of document.querySelectorAll('[data-search]')) {
    const match = projects.some((p) => matchesTerms(p, fold(button.dataset.search).split(' ')));
    button.hidden = !match;
  }
}
hints();
render();
readLocation();
if (/^https?:$/.test(location.protocol) && !window.designPreview) {
  loadStanding();
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) loadStanding();
  });
  fetch('/account.php?api=me', { cache: 'no-store' })
    .then((r) => r.json())
    .then((data) => {
      if (data.signedIn) {
        $('accountLink').href = '/account.php';
        $('accountLink').textContent = 'Account';
        contributorToken = data.csrf;
      }
    })
    .catch(() => {});
}
