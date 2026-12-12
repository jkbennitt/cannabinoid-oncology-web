const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-os-tab]'));
const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-os-panel]'));
const copyBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-copy-text]'));
const copyFeedback = document.getElementById('copy-feedback');

function selectOs(osKey: string): void {
  for (const tab of tabs) {
    const active = tab.dataset.osTab === osKey;
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
    tab.classList.toggle('border-[#e08e45]/80', active);
    tab.classList.toggle('bg-[#e08e45]/12', active);
    tab.classList.toggle('text-[#f4f1ea]', active);
    tab.classList.toggle('border-white/10', !active);
    tab.classList.toggle('bg-transparent', !active);
    tab.classList.toggle('text-[#9b978e]', !active);
  }
  for (const panel of panels) {
    panel.classList.toggle('hidden', panel.dataset.osPanel !== osKey);
  }
}

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    if (tab.dataset.osTab) selectOs(tab.dataset.osTab);
  });

  tab.addEventListener('keydown', (e) => {
    const idx = tabs.indexOf(tab);
    if (idx < 0) return;
    if (e.key === 'ArrowRight') {
      const next = tabs[(idx + 1) % tabs.length];
      next.focus();
      if (next.dataset.osTab) selectOs(next.dataset.osTab);
    } else if (e.key === 'ArrowLeft') {
      const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
      prev.focus();
      if (prev.dataset.osTab) selectOs(prev.dataset.osTab);
    }
  });
}

for (const btn of copyBtns) {
  btn.addEventListener('click', async () => {
    const text = btn.dataset.copyText;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      const orig = btn.textContent;
      btn.textContent = 'Copied';
      if (copyFeedback) copyFeedback.textContent = 'Command copied to clipboard.';
      window.setTimeout(() => {
        btn.textContent = orig;
        if (copyFeedback) copyFeedback.textContent = '';
      }, 1600);
    } catch {
      if (copyFeedback) copyFeedback.textContent = 'Select and copy the code block manually.';
    }
  });
}
