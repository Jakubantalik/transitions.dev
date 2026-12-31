// Pagination. One indicator behind the page numbers: --i moves it and
// CSS owns the slide. aria-current moves with it so the number darkens
// on the same clock. Any "Showing" label updates at once, with no swap.
const pager = document.querySelector(".t-pager");
const ind = pager.querySelector(".t-pager-ind");
const pages = [...pager.querySelectorAll(".t-pager-page")];
let cur = Math.max(0, pages.findIndex((p) => p.getAttribute("aria-current") === "page"));
ind.style.setProperty("--i", cur);

function go(k) {
  k = Math.max(0, Math.min(pages.length - 1, k));
  if (k === cur) return;
  cur = k;
  ind.style.setProperty("--i", k);
  pages.forEach((p, i) => {
    if (i === k) p.setAttribute("aria-current", "page");
    else p.removeAttribute("aria-current");
  });
  // Load page k + 1 here.
}

pages.forEach((p, i) => p.addEventListener("click", () => go(i)));
pager.querySelector(".t-pager-prev")?.addEventListener("click", () => go(cur - 1));
pager.querySelector(".t-pager-next")?.addEventListener("click", () => go(cur + 1));
