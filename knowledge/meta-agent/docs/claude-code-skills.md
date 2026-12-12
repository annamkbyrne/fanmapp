# Claude Code: skills

Source: https://code.claude.com/docs/en/skills (retrieved 2026-12-12)

- A skill is a folder with a `SKILL.md`: YAML frontmatter (when to use it) plus Markdown instructions. Project skills live in `.claude/skills/<name>/SKILL.md`. **The folder name becomes the `/command`.**
- Frontmatter:
  - `name` is optional (it defaults to the directory name).
  - `description` is recommended: what it does and when to use it. **Put the key use case first.**
  - `when_to_use` is optional and is appended to the description.
  - **The combined `description` + `when_to_use` is truncated at 1,536 characters** in the skill listing.
  - `disable-model-invocation: true` stops Claude from invoking the skill itself (and stops it from being preloaded into subagents).
- **Keep `SKILL.md` under 500 lines.** Move detailed reference material into supporting files in the same folder, and reference them from SKILL.md so Claude knows when to load each one.
- Skills are discovered from enterprise, personal (`~/.claude/skills`), project, nested-directory, `--add-dir` and plugin locations.
- A skill folder whose name contains characters such as zero-width spaces or `<` doesn't load.
