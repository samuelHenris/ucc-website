/** The highlighted words of the mission, kept as places in the sentence (0 is the first word). Words side by side are one highlight. */
export const MAX_RUNS = 5;
export const words = (s: string) => s.split(/\s+/).filter(Boolean);
const EDGE = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
const bare = (w: string) => w.replace(EDGE, "").toLowerCase();

/** Before anyone has chosen: the words that are also the names of the mission's three points. */
export function usualMarks(s: string, names: string[]): number[] {
  const keys = names.map((n) => n.toLowerCase());
  return words(s).flatMap((w, i) => (keys.includes(bare(w).replace(/['’]s$/, "")) ? [i] : []));
}

/** How many separate highlights there are. */
export const runs = (marks: number[]) => marks.filter((i) => !marks.includes(i - 1)).length;

/** The sentence in pieces. A comma or full stop at the end of a highlight stays outside it. */
export function markedParts(s: string, marks: number[]): { text: string; key: boolean }[] {
  const at = [...s.matchAll(/\S+/g)].map((m) => ({ from: m.index, to: m.index + m[0].length }));
  const out: { text: string; key: boolean }[] = [];
  let done = 0;
  for (let i = 0; i < at.length; i++) {
    if (!marks.includes(i)) continue;
    const first = i;
    let last = i;
    while (last + 1 < at.length && marks.includes(last + 1)) last++;
    const piece = s.slice(at[first]!.from, at[last]!.to), text = piece.replace(EDGE, "");
    i = last;
    if (!text) continue;
    const start = at[first]!.from + piece.indexOf(text);
    out.push({ text: s.slice(done, start), key: false }, { text, key: true });
    done = start + text.length;
  }
  out.push({ text: s.slice(done), key: false });
  return out.filter((p) => p.text);
}

/** The same highlights after the sentence was edited: words still there keep theirs, words taken out lose it. */
export function moveMarks(before: string, after: string, marks: number[]): number[] {
  const a = words(before).map(bare), b = words(after).map(bare), to = new Map<number, number>();
  let start = 0, endA = a.length, endB = b.length;
  while (start < endA && start < endB && a[start] === b[start]) { to.set(start, start); start++; }
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) to.set(--endA, --endB);
  // One word became another: it is being corrected, letter by letter.
  if (endA - start === 1 && endB - start === 1) to.set(start, start);
  else {
    // The longest row of words that both have, in order.
    const n = endA - start, m = endB - start, best = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i]![j] = a[start + i] === b[start + j] ? best[i + 1]![j + 1]! + 1 : Math.max(best[i + 1]![j]!, best[i]![j + 1]!);
    for (let i = 0, j = 0; i < n && j < m;) {
      if (a[start + i] === b[start + j]) to.set(start + i++, start + j++);
      else if (best[i + 1]![j]! >= best[i]![j + 1]!) i++; else j++;
    }
  }
  return marks.flatMap((i) => to.get(i) ?? []).sort((x, y) => x - y);
}
