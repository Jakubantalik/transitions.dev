// File dropzone. Drag over lifts the zone, each upload opens a file row
// in a fixed slot (the previous one fades out above it), the bar fills,
// then the bar folds away and the percentage turns into a check.
const zone = document.querySelector(".t-dropzone");
const files = document.querySelector(".t-dropzone-files");

const FILE_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>';
const CHECK_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

function retire(row) {
  if (row.dataset.state === "closed") return;
  row.dataset.state = "closed";
  setTimeout(() => row.remove(), ms("--dropzone-row-out", 150) + 40);
}

// Eased (out-quad) fill over --dropzone-upload. Swap this for your real
// upload progress; set data-done when it reaches 100%.
function progress(row) {
  const bar = row.querySelector(".t-dropzone-bar i");
  const pct = row.querySelector(".t-dropzone-pct");
  const total = ms("--dropzone-upload", 1200);
  const t0 = performance.now();
  const tick = (now) => {
    if (!row.isConnected) return;
    const p = total > 0 ? Math.max(0, Math.min(1, (now - t0) / total)) : 1;
    const e = 1 - Math.pow(1 - p, 2);
    bar.style.scale = `${e} 1`;
    pct.textContent = Math.round(e * 100) + "%";
    if (p < 1) requestAnimationFrame(tick);
    else row.setAttribute("data-done", "");
  };
  requestAnimationFrame(tick);
}

function upload(name) {
  files.querySelectorAll(".t-dropzone-file").forEach(retire);
  const row = document.createElement("div");
  row.className = "t-dropzone-file";
  row.dataset.state = "closed";
  row.innerHTML =
    `<div class="t-dropzone-row">${FILE_ICON}` +
    `<div class="t-dropzone-meta"><div class="t-dropzone-name"></div><div class="t-dropzone-bar"><i></i></div></div>` +
    `<div class="t-dropzone-status"><span class="t-dropzone-pct">0%</span><span class="t-dropzone-check">${CHECK_ICON}</span></div>` +
    `</div>`;
  row.querySelector(".t-dropzone-name").textContent = name;
  files.append(row);
  // Two frames so the closed state paints before the row opens.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    row.dataset.state = "open";
    progress(row);
  }));
}

const over = (on) => zone.toggleAttribute("data-drag-over", on);
zone.addEventListener("dragenter", (e) => { e.preventDefault(); over(true); });
zone.addEventListener("dragover", (e) => e.preventDefault());
zone.addEventListener("dragleave", (e) => { if (!zone.contains(e.relatedTarget)) over(false); });
zone.addEventListener("drop", (e) => {
  e.preventDefault();
  over(false);
  const f = e.dataTransfer?.files?.[0];
  upload(f ? f.name : "file");
});
// Click or Enter / Space: open your file picker here, then call upload().
zone.addEventListener("click", () => upload("brand-guide.pdf"));
zone.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  e.preventDefault();
  upload("brand-guide.pdf");
});
