'use strict';
// The library index exists only in memory until its owner downloads a copy.
const libraryEntries = new Map();
function downloadJSON(filename, data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function library() {
  show(
    'Private reference libraries',
    `<h2>Build a local index</h2>
 <p>Choose documents on your device. Only their names, sizes and modification dates go into the index. Files stay where they are. Nothing is uploaded.</p>
 <label>Add documents<input id="docs" type="file" multiple></label>
 <label>Search your index<input type="search" id="localSearch" placeholder="Filename"></label>
 <ul id="entries"></ul><p class="note" id="localCount"></p>
 <div class="actions"><button class="primary" id="export">Download index</button><button id="clear" class="secondary">Clear index</button></div>
 <p class="note">The index clears when the page reloads. Keep the downloaded JSON private. Filenames can contain sensitive information.</p>`,
  );
  function refresh() {
    const files = [...libraryEntries.values()].filter((f) =>
      f.name.toLowerCase().includes($('localSearch').value.toLowerCase()),
    );
    $('entries').replaceChildren(
      ...files.slice(0, 25).map((f) => {
        const li = document.createElement('li');
        li.textContent = f.name;
        return li;
      }),
    );
    $('localCount').textContent =
      'Showing ' + Math.min(files.length, 25) + ' of ' + libraryEntries.size + ' documents';
    $('export').disabled = !libraryEntries.size;
  }
  $('docs').onchange = () => {
    for (const { name, size, lastModified } of $('docs').files) {
      libraryEntries.set(JSON.stringify([name, size, lastModified]), { name, size, lastModified });
    }
    refresh();
  };
  $('clear').onclick = () => {
    libraryEntries.clear();
    $('docs').value = '';
    refresh();
  };
  $('export').onclick = () => downloadJSON('reference-index.json', [...libraryEntries.values()]);
  $('localSearch').oninput = refresh;
  refresh();
}
const hosts = {
  GitHub: 'github.com/owner/project',
  GitLab: 'gitlab.com/group/project',
  'Hugging Face': 'huggingface.co/owner/model',
  Zenodo: 'zenodo.org/records/…',
  'Other / self-hosted': 'example.org/my-project',
};
function options(items) {
  return items.map((label, i) => '<option value="' + i + '">' + label + '</option>').join('');
}
let registryOnline = false,
  draft = null;
async function post(route, body) {
  const result = await fetch('/api/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!result.ok) throw new Error((await result.json()).error || 'Unable to connect to the registry.');
  return result.json();
}
function register() {
  show(
    'Free registration',
    `<h2>Register a project</h2>
 <p>Keep your files on the host you choose. Share a public link and the terms that allow others to use your work.</p>
 <form id="listing">
 <label>Resource type<select name="kind">${options(types).replace('value="0"', 'disabled value="0"')}</select></label>
 <label>Project name<input name="name" required maxlength="90" placeholder="Name of the resource"></label>
 <label>Maintainer or organization<input name="by" required maxlength="100"></label>
 <label>Hosting provider<select id="provider">${Object.keys(hosts)
   .map((h) => '<option>' + h + '</option>')
   .join('')}</select></label>
 <label>Public resource URL<input name="url" required type="url" maxlength="500"></label>
 <label>Version, revision or development status<input name="version" maxlength="90" required placeholder="e.g. v1.2.0 or In development"></label>
 <label>Discipline<select name="field">${options(fields)}</select></label>
 <label>Permissive licence<input name="licence" required list="licenses" maxlength="80" placeholder="SPDX identifier or full licence name"></label>
 <datalist id="licenses">${['MIT', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'CC0-1.0', 'CC BY 4.0'].map((x) => '<option>' + x + '</option>').join('')}</datalist>
 <label>What can someone do with it?<textarea name="text" required maxlength="260" rows="3"></textarea></label>
 <label><input id="permission" required type="checkbox"> I can share these details publicly and the resource is available under the stated terms.</label>
 <output role="alert"></output><div class="actions"><button class="primary">Preview listing →</button></div>
 </form>`,
  );
  const form = $('listing'),
    el = form.elements;
  el.kind.value = String(kind || 1);
  $('provider').onchange = () => {
    el.url.placeholder = 'https://' + hosts[$('provider').value];
  };
  el.kind.onchange = () => {
    if (!el.url.value) {
      $('provider').value = Number(el.kind.value) >= 5 ? 'Hugging Face' : 'GitHub';
      $('provider').onchange();
    }
  };
  el.kind.onchange();
  if (draft) {
    for (const [key, val] of Object.entries(draft)) el.namedItem(key).value = val;
    $('provider').value =
      Object.keys(hosts).find((k) => hosts[k].split('/')[0] === safe(draft.url)?.hostname) ||
      'Other / self-hosted';
    $('provider').onchange();
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const entry = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
    const url = safe(entry.url),
      hint = form.querySelector('output');
    if (!url || !url.hostname.includes('.') || url.search || url.hash) {
      hint.textContent = 'Use a public HTTPS link without credentials, query parameters or a fragment.';
      return;
    }
    if (Object.values(entry).some((x) => !x)) {
      hint.textContent = 'Fill in all the project details.';
      return;
    }
    entry.url = url.href;
    entry.kind = Number(entry.kind);
    entry.field = Number(entry.field);
    draft = entry;
    previewListing();
  };
}
function previewListing() {
  const p = draft;
  show(
    'Listing preview',
    `<div class="row">${logo(p)}<div><h2>${esc(p.name)}</h2><small>${esc(p.by)}</small></div></div>
 <p>${esc(p.text)}</p><p>${names[p.kind]} · ${fields[p.field]} · ${esc(p.licence)} · ${esc(p.version)}</p>
 ${link('Check ' + safe(p.url).hostname, p.url)}
 <p class="box">${registryOnline ? 'Confirm your email to register for free. Your email stays private. A listing check covers public access and licensing only.' : 'Local preview. Download your listing as JSON. No information is submitted or published here.'}</p>
 ${registryOnline ? '<form id="contact"><label>Contributor email<input type="email" name="email" required maxlength="254" autocomplete="email"></label><div class="actions"><button class="primary">Send verification code</button></div><output role="alert"></output></form>' : ''}
 <div class="actions"><button id="download" class="secondary">Download listing</button><button id="edit">Edit details</button></div>`,
  );
  $('edit').onclick = register;
  $('download').onclick = () => downloadJSON('listing.json', p);
  if (registryOnline)
    $('contact').onsubmit = async (e) => {
      e.preventDefault();
      const form = e.target;
      form.querySelector('button').disabled = true;
      try {
        const { request } = await post('code', { email: form.elements.email.value, entry: p });
        if (form.isConnected) confirmListing(request);
      } catch (err) {
        form.querySelector('button').disabled = false;
        form.querySelector('output').textContent = err.message;
      }
    };
}
function confirmListing(request) {
  show(
    'Confirm your email',
    `<h2>Enter your code</h2><p>Use the eight digits sent to your email within 15 minutes.</p>
 <form id="confirm"><label>Verification code<input name="code" inputmode="numeric" pattern="[0-9]{8}" autocomplete="one-time-code" required></label>
 <div class="actions"><button class="primary">Submit listing</button></div><output role="alert"></output></form>`,
  );
  $('confirm').onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await post('submit', { request, code: form.elements.code.value });
      draft = null;
      if (form.isConnected)
        show(
          'Registration received',
          '<h2>Listing submitted</h2><p>Your project is waiting for a public access and licence check. This is separate from professional review.</p>',
        );
    } catch (err) {
      form.querySelector('output').textContent = err.message;
    }
  };
}
