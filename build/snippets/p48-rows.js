// List row enter and exit. Rows open and fold on grid-template-rows, so
// nothing is measured. A removed row fades and lifts first, then its
// slot folds; a new row opens at the top with a short flash.
const list = document.querySelector(".t-rows");
const MAX = 4;

const ms = (name) =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
const exitTime = () => ms("--rows-exit") + ms("--rows-collapse") + 40;

function removeRow(row) {
  if (row.dataset.state === "closed") return;
  row.dataset.state = "closed";
  setTimeout(() => row.remove(), exitTime());
}

function makeRow(name, amount) {
  const row = document.createElement("div");
  row.className = "t-row";
  row.innerHTML =
    '<div class="t-row-clip"><div class="t-row-inner">' +
    '<span style="flex: 1"></span><span></span>' +
    '<button data-remove aria-label="Remove">×</button>' +
    "</div></div>";
  const [nameEl, amountEl] = row.querySelectorAll("span");
  nameEl.textContent = name;
  amountEl.textContent = amount;
  return row;
}

function prependRow(name, amount) {
  const row = makeRow(name, amount);
  row.dataset.state = "closed";
  row.setAttribute("data-new", "");
  list.prepend(row);
  // Two frames: the closed state must paint before it can animate open.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => { row.dataset.state = "open"; })
  );
  setTimeout(() => row.removeAttribute("data-new"),
    ms("--rows-flash-dur") + ms("--rows-enter"));
}

// Keep at most MAX rows: when full, the last row folds out first.
function addRow(name, amount) {
  const open = list.querySelectorAll('.t-row[data-state="open"]');
  if (open.length < MAX) return prependRow(name, amount);
  removeRow(open[open.length - 1]);
  setTimeout(() => prependRow(name, amount), exitTime());
}

// Remove buttons, including on rows added later.
list.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove]");
  if (btn) removeRow(btn.closest(".t-row"));
});

// Example: document.querySelector(".add-row").onclick = () => addRow("Alan Ruiz", "$615");
