// Rating stars. Only the stars that switch on pop, staggered upwards from
// the old value; the last one sheds six dots. Going down empties stars
// at once.
const group = document.querySelector(".t-rating");
const stars = [...group.querySelectorAll(".t-rating-star")];
let value = 0;

const ms = (name, fallback) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isNaN(v) ? fallback : v;
};

function burst(star) {
  const b = document.createElement("span");
  b.className = "t-rating-burst";
  b.setAttribute("aria-hidden", "true");
  b.innerHTML = [0, 1, 2, 3, 4, 5]
    .map((k) => `<i style="--a:${k * 60 + 30}deg;--d:${k % 2 ? 0.75 : 1}"></i>`)
    .join("");
  star.append(b);
  const life = ms("--rating-burst-dur", 1000) + ms("--rating-pop-dur", 350) + ms("--rating-stagger", 40) * 5 + 100;
  setTimeout(() => b.remove(), life);
}

function set(v) {
  stars.forEach((s, i) => {
    s.removeAttribute("data-preview");
    if (i < v && s.dataset.state === "off") {
      s.dataset.state = "on";
      s.style.setProperty("--n", i - value);
      // Remove, reflow, add: replays the pop on a star that popped before.
      s.classList.remove("is-pop");
      void s.offsetWidth;
      s.classList.add("is-pop");
      if (i === v - 1) burst(s);
    } else if (i >= v) {
      s.dataset.state = "off";
      s.classList.remove("is-pop");
    }
    s.setAttribute("aria-pressed", String(i === v - 1));
  });
  value = v;
}

stars.forEach((s, i) => {
  s.addEventListener("click", () => set(i + 1));
  // Hover previews the empty stars up to the pointer.
  s.addEventListener("pointerenter", () =>
    stars.forEach((x, j) => x.toggleAttribute("data-preview", j <= i && x.dataset.state === "off"))
  );
});
group.addEventListener("pointerleave", () =>
  stars.forEach((x) => x.removeAttribute("data-preview"))
);
