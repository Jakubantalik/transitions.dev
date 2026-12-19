// Table sort reorder. FLIP: measure every row, re-append them sorted,
// translate each one back to where it was, then release it so it glides
// to its new place.
const table = document.querySelector(".t-tsort");
const body = table.querySelector(".t-tsort-body");
const cols = [...table.querySelectorAll(".t-tsort-col")];
let active = -1;
let dir = "asc";

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

function sort(k, d) {
  active = k;
  dir = d;
  cols.forEach((c, i) => {
    c.toggleAttribute("data-active", i === k);
    c.dataset.dir = i === k ? d : "asc";
  });

  const rows = [...body.querySelectorAll(".t-tsort-row")];
  // First: where each row is on screen now, mid-glide included.
  const first = rows.map((r) => r.getBoundingClientRect().top);
  rows.forEach((r) => {
    clearTimeout(r._t);
    r.classList.remove("is-moving");
    r.style.translate = "";
  });

  const key = cols[k].dataset.key;
  const val = (r) => (key === "amount" ? +r.dataset.amount : r.dataset.name);
  rows
    .slice()
    .sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * (d === "asc" ? 1 : -1))
    .forEach((r) => body.append(r));

  // Last, Invert, Play.
  const dur = ms("--tsort-dur", 300);
  rows.forEach((r, i) => {
    const dy = first[i] - r.getBoundingClientRect().top;
    if (Math.abs(dy) < 0.5) return;
    r.style.translate = `0 ${dy}px`;
    void r.offsetWidth;
    r.classList.add("is-moving");
    r.style.translate = "";
    r._t = setTimeout(() => r.classList.remove("is-moving"), dur + 40);
  });
}

cols.forEach((c, i) =>
  c.addEventListener("click", () => {
    // Same column flips direction; a numeric column opens high to low.
    const start = c.dataset.key === "amount" ? "desc" : "asc";
    sort(i, active === i ? (dir === "asc" ? "desc" : "asc") : start);
  })
);
