// Progress bar. The fill is scaled on x from --value (0 to 1), so a step
// is one transform transition. Starting a new run should jump back to 0
// rather than drain, so the reset skips the transition for one frame.
const bar = document.querySelector(".t-progress");
const fill = bar.querySelector(".t-progress-fill");

function setProgress(v) {
  fill.style.setProperty("--value", String(v));
  bar.setAttribute("aria-valuenow", String(Math.round(v * 100)));
}

function resetProgress() {
  fill.classList.add("is-reset");
  setProgress(0);
  void fill.offsetWidth; // commit the jump while the transition is off
  fill.classList.remove("is-reset");
}

// Example: feed it real progress, e.g. from an upload.
// xhr.upload.onprogress = (e) => setProgress(e.loaded / e.total);
