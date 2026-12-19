// Floating label. The lift itself is pure CSS (:focus-within and
// :placeholder-shown); this only marks each field valid so its helper
// line swaps to the confirmation, and back when the value stops being
// valid. Email fields get a stricter check than the browser's own, which
// accepts "a@b" with no domain ending.
const EMAIL = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;

document.querySelectorAll(".t-float-field").forEach((field) => {
  const input = field.querySelector(".t-float-input");
  if (!input) return;
  const isValid = () =>
    input.type === "email"
      ? EMAIL.test(input.value)
      : input.value !== "" && input.checkValidity();
  input.addEventListener("input", () => {
    field.toggleAttribute("data-valid", isValid());
  });
});
