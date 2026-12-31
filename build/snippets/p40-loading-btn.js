// Button loading. Wrap any async work in runWithLoading(button, task).
// The spinner is held back by --loading-btn-delay, so a fast task goes
// straight to the check; once shown it stays at least --loading-btn-min
// so it never flashes. The check holds, then the label returns.
const DONE_HOLD = 1100;

const ms = (el, name, fallback) => {
  const v = parseFloat(getComputedStyle(el).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
};
const sleep = (t) => new Promise((r) => setTimeout(r, t));

async function runWithLoading(btn, task) {
  if (btn.getAttribute("aria-busy") === "true") return;
  btn.setAttribute("aria-busy", "true");

  let shownAt = null;
  const reveal = setTimeout(() => {
    btn.dataset.state = "loading";
    shownAt = performance.now();
  }, ms(btn, "--loading-btn-delay", 300));

  let ok = true;
  try {
    await task();
  } catch (err) {
    ok = false;
    console.error(err);
  }

  if (shownAt === null) clearTimeout(reveal);
  else {
    const left = ms(btn, "--loading-btn-min", 500) - (performance.now() - shownAt);
    if (left > 0) await sleep(left);
  }
  btn.removeAttribute("aria-busy");

  // A failed task goes back to the label; show your error elsewhere.
  if (!ok) {
    btn.dataset.state = "idle";
    return;
  }
  btn.dataset.state = "done";
  await sleep(DONE_HOLD);
  btn.dataset.state = "idle";
}

// Example: a save that takes about a second.
const btn = document.querySelector(".t-loading-btn");
btn.addEventListener("click", () => runWithLoading(btn, () => sleep(1400)));
