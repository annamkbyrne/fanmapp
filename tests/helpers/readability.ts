// Flesch-Kincaid grade level. Logic copied from knowledge/writer/examples/readability.mts
// (not imported, so tests never depend on knowledge/ at runtime).
// Formula (Kincaid et al., 1975): 0.39*(words/sentences) + 11.8*(syllables/words) - 15.59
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

/** Strip markdown so only prose is scored (same cleanup as the CLI in the knowledge example). */
export function proseOf(markdown: string): string {
  return markdown.replace(/^#.*$/gm, "").replace(/[*_`>|]/g, " ");
}
