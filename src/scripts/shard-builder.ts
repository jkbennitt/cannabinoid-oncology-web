import { HARDWARE_TARGETS, SHARD_MANIFESTS } from '../data/science';

const hwBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-hw-btn]'));
const shardSelect = document.getElementById('shard-select') as HTMLSelectElement | null;
const handleInput = document.getElementById('handle-input') as HTMLInputElement | null;

const cpuGrid = document.getElementById('cpu-steps-grid');
const gpuPanel = document.getElementById('gpu-steps-panel');
const gpuManifestName = document.getElementById('gpu-manifest-name');
const archiveNameEl = document.getElementById('cmd-archive-name');
const cmd1El = document.getElementById('cmd-step1');
const cmd2El = document.getElementById('cmd-step2');
const cmd3El = document.getElementById('cmd-step3');
const copyBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-copy-target]'));
const copyFeedback = document.getElementById('copy-feedback');

let selectedHwId: (typeof HARDWARE_TARGETS)[number]['id'] = HARDWARE_TARGETS[0].id;

function sanitizeHandle(raw: string): string {
  const clean = raw.replace(/[^A-Za-z0-9_-]/g, '');
  return clean || 'YOURHANDLE';
}

function updateCommands(): void {
  const hw = HARDWARE_TARGETS.find((h) => h.id === selectedHwId) ?? HARDWARE_TARGETS[0];
  const manifestFile = shardSelect?.value || SHARD_MANIFESTS[0].file;
  const manifest = SHARD_MANIFESTS.find((m) => m.file === manifestFile) ?? SHARD_MANIFESTS[0];
  const handle = sanitizeHandle(handleInput?.value ?? 'YOURHANDLE');

  const isGpu = hw.kind === 'gpu' || manifest.kind === 'gpu';
  if (cpuGrid && gpuPanel) {
    cpuGrid.classList.toggle('hidden', isGpu);
    gpuPanel.classList.toggle('hidden', !isGpu);
  }

  if (gpuManifestName) {
    gpuManifestName.textContent =
      manifest.kind === 'gpu' ? manifest.file : 'phase5_boltz2_all46.json';
  }

  if (archiveNameEl) archiveNameEl.textContent = hw.archive;
  if (cmd1El) cmd1El.textContent = hw.verifyCmd;

  if (cmd2El && cmd3El) {
    if (hw.id === 'windows-x64') {
      cmd2El.textContent = `git clone --depth 1 https://github.com/jkbennitt/cannabinoid-oncology-research.git
cd cannabinoid-oncology-research
.\\cannabis-onc.exe shard doctor
.\\cannabis-onc.exe shard run --manifest data\\manifests\\shards\\${manifest.file} --output-dir data\\submissions\\shards\\${manifest.shardId}\\YYYYMMDD_${handle}_cpu`;
      cmd3El.textContent = `.\\cannabis-onc.exe verify-shard-results --bundle data\\submissions\\shards\\${manifest.shardId}\\YYYYMMDD_${handle}_cpu\\result_bundle.json`;
    } else {
      cmd2El.textContent = `git clone --depth 1 https://github.com/jkbennitt/cannabinoid-oncology-research.git
cd cannabinoid-oncology-research
./cannabis-onc shard doctor
./cannabis-onc shard run \\
  --manifest data/manifests/shards/${manifest.file} \\
  --output-dir data/submissions/shards/${manifest.shardId}/$(date -u +%Y%m%d)_${handle}_cpu`;
      cmd3El.textContent = `./cannabis-onc verify-shard-results \\
  --bundle data/submissions/shards/${manifest.shardId}/$(date -u +%Y%m%d)_${handle}_cpu/result_bundle.json`;
    }
  }
}

for (const btn of hwBtns) {
  btn.addEventListener('click', () => {
    const id = btn.dataset.hwBtn as (typeof HARDWARE_TARGETS)[number]['id'] | undefined;
    if (!id) return;
    selectedHwId = id;
    for (const b of hwBtns) {
      const selected = b.dataset.hwBtn === id;
      b.setAttribute('aria-pressed', selected ? 'true' : 'false');
      b.classList.toggle('border-[#1d4ed8]', selected);
      b.classList.toggle('bg-[#1d4ed8]', selected);
      b.classList.toggle('text-white', selected);
      b.classList.toggle('border-[#111214]/20', !selected);
      b.classList.toggle('bg-[#f5f4ef]', !selected);
      b.classList.toggle('text-[#2c2f36]', !selected);
    }
    if (id === 'colab-gpu' && shardSelect) {
      const cur = SHARD_MANIFESTS.find((m) => m.file === shardSelect.value);
      if (cur && cur.kind !== 'gpu') {
        shardSelect.value = 'phase5_boltz2_all46.json';
      }
    }
    updateCommands();
  });
}

shardSelect?.addEventListener('change', () => {
  const manifest = SHARD_MANIFESTS.find((m) => m.file === shardSelect.value);
  if (manifest?.kind === 'gpu') {
    const gpuBtn = hwBtns.find((b) => b.dataset.hwBtn === 'colab-gpu');
    gpuBtn?.click();
    return;
  }
  updateCommands();
});

handleInput?.addEventListener('input', updateCommands);

for (const btn of copyBtns) {
  btn.addEventListener('click', async () => {
    const targetId = btn.dataset.copyTarget;
    const codeEl = targetId ? document.getElementById(targetId) : null;
    const text = codeEl?.textContent ?? '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      const orig = btn.textContent;
      btn.textContent = 'Copied';
      if (copyFeedback) copyFeedback.textContent = 'Command copied to clipboard.';
      globalThis.setTimeout(() => {
        btn.textContent = orig;
        if (copyFeedback) copyFeedback.textContent = '';
      }, 1500);
    } catch {
      if (copyFeedback) copyFeedback.textContent = 'Select and copy the command block manually.';
    }
  });
}

updateCommands();
