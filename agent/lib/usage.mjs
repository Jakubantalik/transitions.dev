// What the service last said about this key's allowance, cached next to the
// license in ~/.transitions-agent.json.
//
// Without it a run can only report usage after it has spent a fix, which is
// how people meet the daily cap as an error rather than as a number they saw
// coming. With it, the next run can open with "3 of 5 fixes left today".
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

// Resolved per call, not at import: HOME is set late in some CI images, and
// a path captured at load would then point at the wrong home for the rest of
// the process.
const path = () => join(homedir(), ".transitions-agent.json");
const today = () => new Date().toISOString().slice(0, 10);
const thisMonth = () => new Date().toISOString().slice(0, 7);

export function readUsage() {
  let saved;
  try { saved = JSON.parse(readFileSync(path(), "utf8")).usage; } catch { return null; }
  if (!saved || saved.month !== thisMonth()) return null;   // a new month: the count is meaningless
  // A day counter from yesterday would under-report what is left today.
  if (saved.daily && saved.day !== today()) return { ...saved, daily: null };
  return saved;
}

export function writeUsage(usage) {
  if (!usage) return;
  let file = {};
  try { file = JSON.parse(readFileSync(path(), "utf8")); } catch { /* first run on this machine */ }
  file.usage = { ...usage, month: thisMonth(), day: today() };
  // The cache is a convenience: a read-only home directory must not fail a fix.
  try { writeFileSync(path(), JSON.stringify(file, null, 2)); } catch { /* ignore */ }
}

// "3 of 5 fixes left today" — the number that will actually stop them first.
// Free keys meet the daily cap long before the monthly one; paid keys only
// have the monthly one, and hear about it once it is close enough to matter.
export function remainingLine(usage) {
  if (!usage) return "";
  const d = usage.daily;
  if (d && Number.isFinite(d.remaining)) {
    if (d.remaining <= 0) return `No fixes left today (${d.limit} of ${d.limit} used). The count resets tomorrow.`;
    return `${d.remaining} of ${d.limit} fixes left today.`;
  }
  if (!Number.isFinite(usage.remaining)) return "";
  if (usage.remaining <= 0) return `No fixes left this month (${usage.used} of ${usage.quota} used).`;
  const low = usage.remaining <= Math.max(2, Math.round((usage.quota || 0) * 0.1));
  if (!low) return `${usage.remaining} of ${usage.quota} fixes left this month.`;
  return `${usage.remaining} of ${usage.quota} fixes left this month.`;
}
