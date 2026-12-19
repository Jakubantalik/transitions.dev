// Carousel. One translate (--x) on the track. Held: no transition, the
// slides are the pointer. Released: a drag past --carousel-swipe or a
// quick flick moves one slide and the transition eases the track there.
const root = document.querySelector(".t-carousel");
const view = root.querySelector(".t-carousel-view");
const track = root.querySelector(".t-carousel-track");
const dots = [...root.querySelectorAll(".t-carousel-dot")];
const N = track.children.length;
let i = 0;
let drag = null;

// Slide width plus gap, read from layout so it follows the CSS.
function step() {
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return track.children[0].getBoundingClientRect().width + gap;
}

function go(k) {
  i = Math.max(0, Math.min(N - 1, k));
  track.style.setProperty("--x", -i * step() + "px");
  dots.forEach((d, j) => {
    d.toggleAttribute("data-active", j === i);
    if (j === i) d.setAttribute("aria-current", "true");
    else d.removeAttribute("aria-current");
  });
}

root.querySelector(".t-carousel-prev")?.addEventListener("click", () => go(i - 1));
root.querySelector(".t-carousel-next")?.addEventListener("click", () => go(i + 1));
dots.forEach((d, j) => d.addEventListener("click", () => go(j)));

view.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, t: performance.now(), dx: 0 };
  try { view.setPointerCapture(e.pointerId); } catch {}
  track.classList.add("is-dragging");
  view.classList.add("is-dragging");
});

view.addEventListener("pointermove", (e) => {
  if (!drag) return;
  let dx = e.clientX - drag.x;
  // Past either end the track follows at a third of the pointer.
  if ((i === 0 && dx > 0) || (i === N - 1 && dx < 0)) dx *= 0.35;
  drag.dx = dx;
  track.style.setProperty("--x", -i * step() + dx + "px");
});

function end() {
  if (!drag) return;
  const v = drag.dx / Math.max(1, performance.now() - drag.t);
  const swipe = parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue("--carousel-swipe")
  ) || 40;
  // Removing the class brings the transition back, so the go() below
  // eases from wherever the drag let go.
  track.classList.remove("is-dragging");
  view.classList.remove("is-dragging");
  go(drag.dx < -swipe || v < -0.5 ? i + 1 : drag.dx > swipe || v > 0.5 ? i - 1 : i);
  drag = null;
}
view.addEventListener("pointerup", end);
view.addEventListener("pointercancel", end);
addEventListener("resize", () => go(i));
