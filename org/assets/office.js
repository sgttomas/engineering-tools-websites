'use strict';
// The server checks the deadline independently. Hide sensitive text on an
// abandoned screen too, even if the user has not made another request.
const office = document.querySelector('main[data-seconds]');
if (office) {
  const lifetime = Math.max(0, Number(office.dataset.seconds)) * 1000;
  const deadline = Date.now() + lifetime;
  const relock = () => {
    if (Date.now() < deadline) return;
    document.body.replaceChildren();
    location.replace('/account.php?office=overview');
  };
  setTimeout(relock, lifetime + 100);
  setTimeout(
    () => {
      const warning = document.getElementById('deadline');
      if (warning) warning.hidden = false;
    },
    Math.max(0, lifetime - 120000),
  );
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) location.replace('/account.php?office=overview');
    else relock();
  });
  document.addEventListener('visibilitychange', relock);
}
const copy = document.getElementById('copyCode');
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById('oneCode').textContent);
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Select the code above to copy';
    }
  });
}
