// Flesch-Kincaid grade level, for checking FANM copy against the grade 6-8 target.
// Formula (Kincaid et al., 1975): 0.39*(words/sentences) + 11.8*(syllables/words) - 15.59
// The syllable counter is a heuristic: good for trends and gates, not exact for every word.
export function syllables(word: string): number {
  let w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}
export function stats(text: string) {
  const sentences = Math.max(1, (text.match(/[.!?]+(\s|$)/g) ?? []).length);
  const words = text.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  return { sentences, words: words.length, syllables: syl };
}
export function fkGrade(text: string): number {
  const s = stats(text);
  if (s.words === 0) return 0;
  return Math.round((0.39 * (s.words / s.sentences) + 11.8 * (s.syllables / s.words) - 15.59) * 10) / 10;
}
// CLI: node readability.mts file.md  -> exits 1 if above grade 8
if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFileSync } = await import("node:fs");
  let fail = 0;
  for (const f of process.argv.slice(2)) {
    const g = fkGrade(readFileSync(f, "utf8").replace(/^#.*$/gm, "").replace(/[*_`>|]/g, " "));
    console.log(`${f}: grade ${g}${g > 8 ? "  (above 8: simplify)" : ""}`);
    if (g > 8) fail = 1;
  }
  process.exit(fail);
}
