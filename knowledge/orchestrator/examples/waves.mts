// Plans parallel waves for the FANM team: every task whose dependencies are done starts in the
// same wave, but two tasks that write the same file never share a wave. Review gates run after.
// Sources: knowledge/orchestrator/docs/*.md
export type Task = { id: string; agent: string; deps: string[]; writes: string[]; gates?: string[] };
export type Plan = { waves: Task[][]; gateWave: string[] };

const overlaps = (a: string[], b: string[]) => a.some((x) => b.some((y) => x === y || (y.endsWith("/**") && x.startsWith(y.slice(0, -2))) || (x.endsWith("/**") && y.startsWith(x.slice(0, -2)))));

export function planWaves(tasks: Task[]): Plan {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  for (const t of tasks) for (const d of t.deps) if (!byId.has(d)) throw new Error(`${t.id} depends on unknown task ${d}`);
  const done = new Set<string>(), waves: Task[][] = [];
  let remaining = [...tasks];
  while (remaining.length) {
    const ready = remaining.filter((t) => t.deps.every((d) => done.has(d)));
    if (!ready.length) throw new Error(`dependency cycle among: ${remaining.map((t) => t.id).join(", ")}`);
    const wave: Task[] = [];
    for (const t of ready) if (!wave.some((w) => overlaps(w.writes, t.writes))) wave.push(t); // file conflict -> next wave
    waves.push(wave);
    for (const t of wave) done.add(t.id);
    remaining = remaining.filter((t) => !done.has(t.id));
  }
  const gateWave = [...new Set(tasks.flatMap((t) => t.gates ?? []))].sort();
  return { waves, gateWave };
}
