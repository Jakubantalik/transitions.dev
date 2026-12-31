// Radio group. The CSS animates off data-state; this script only keeps
// one item checked and moves the choice with the arrow keys. Only the
// checked item sits in the tab order (roving tabindex).
const group = document.querySelector(".t-radio-group");
const items = [...group.querySelectorAll(".t-radio")];

function select(k) {
  items.forEach((item, i) => {
    const on = i === k;
    item.dataset.state = on ? "checked" : "unchecked";
    item.setAttribute("aria-checked", String(on));
    item.tabIndex = on ? 0 : -1;
  });
}

items.forEach((item, i) => item.addEventListener("click", () => select(i)));

group.addEventListener("keydown", (e) => {
  const d =
    e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 :
    e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
  if (!d) return;
  e.preventDefault();
  const cur = items.findIndex((item) => item.dataset.state === "checked");
  const next = (cur + d + items.length) % items.length;
  select(next);
  items[next].focus();
});

select(Math.max(0, items.findIndex((item) => item.dataset.state === "checked")));
