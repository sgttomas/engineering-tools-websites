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
let contributorToken = null,
  draft = null;
function register() {
  show(
    'List a project',
    `<h2>Register a project</h2>
 <p>Only project owners and their authorized representatives may submit a listing. Keep your files on the host you choose.</p>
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
 <label><input id="permission" required type="checkbox"> I own this project or am authorized to submit it on behalf of the person or organization responsible for it. The resource is publicly available under the stated licence.</label>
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
    for (const [key, val] of Object.entries(draft.entry)) el.namedItem(key).value = val;
    $('provider').value =
      Object.keys(hosts).find((k) => hosts[k].split('/')[0] === safe(draft.entry.url)?.hostname) ||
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
    const permission = $('permission');
    if (!permission.checked) return;
    draft = { entry, attestation: permission.labels[0].textContent.trim() };
    previewListing();
  };
}
function previewListing() {
  const { entry: p, attestation } = draft;
  const local = window.designPreview || location.protocol === 'file:';
  let next = '<p class="box">Local preview. No information is submitted here.</p>';
  if (!local)
    next = contributorToken
      ? '<p class="box">Before publication, we check your authority to submit this project, its public link and its licence. Professional review is separate.</p><button class="primary" id="send">Submit listing</button><output id="report" role="alert"></output>'
      : '<p class="box">To submit, <a href="/account.php" target="_blank" rel="noopener">sign in</a> or <a href="/account.php?register" target="_blank" rel="noopener">register for free</a>, then return here.</p><button class="primary" id="refreshLogin">Check sign-in</button><output id="report" role="alert"></output>';
  show(
    'Listing preview',
    `<div class="row">${logo(p)}<div><h2>${esc(p.name)}</h2><small>${esc(p.by)}</small></div></div>
 <p>${esc(p.text)}</p><p>${names[p.kind]} · ${fields[p.field]} · ${esc(p.licence)} · ${esc(p.version)}</p>
 ${link('Check ' + safe(p.url).hostname, p.url)}${next}
 <div class="actions"><button id="download" class="secondary">Download listing</button><button id="edit">Edit details</button></div>`,
  );
  $('edit').onclick = register;
  $('download').onclick = () => downloadJSON('listing.json', p);
  if ($('refreshLogin'))
    $('refreshLogin').onclick = async () => {
      const report = $('report');
      try {
        const data = await (await fetch('/account.php?api=me', { cache: 'no-store' })).json();
        if (!data.signedIn) {
          report.textContent = 'Please complete sign-in first.';
          return;
        }
        contributorToken = data.csrf;
        $('accountLink').href = '/account.php';
        $('accountLink').textContent = 'Account';
        if (report.isConnected) previewListing();
      } catch {
        report.textContent = 'Unable to check sign-in. Please try again.';
      }
    };
  if ($('send'))
    $('send').onclick = async (e) => {
      const button = e.currentTarget,
        report = $('report');
      button.disabled = true;
      try {
        const res = await fetch('/account.php?api=submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': contributorToken },
          body: JSON.stringify({ entry: p, attestation }),
        });
        if (res.status === 401 || res.status === 403) {
          contributorToken = null;
          if (report.isConnected) previewListing();
          return;
        }
        if (res.status === 400) {
          report.textContent = (await res.json()).error;
          button.disabled = false;
          return;
        }
        if (!res.ok) throw new Error();
        draft = null;
        if (report.isConnected)
          show(
            'Submission received',
            '<h2>Listing submitted</h2><p>Your listing is awaiting an ownership or authorization check, along with a review of public access and licensing. It has not been published.</p><a href="/account.php">Your submissions →</a>',
          );
      } catch {
        button.disabled = false;
        report.textContent = 'Unable to confirm submission. Check your account before trying again.';
      }
    };
}
