# @ggds/skills

GGDS for AI agents: an Agent Skill and the reference files it needs to build, change and check Government of Ghana
websites with the Ghana Government Design System.

```sh
npm install @ggds/skills
```

| File | What it is |
|---|---|
| `SKILL.md` | The skill: the workflow, the hard rules, and where to look for each part |
| `references/llms.txt` | Index of every component, pattern and documentation page |
| `references/components/<slug>.md` | Each component's guidance, classes, states and example HTML |
| `references/patterns/<slug>.md` | Whole tasks made from components, with the pages people see |
| `references/ggds-reference.json` | The same catalogue as JSON |
| `references/ggds-site.schema.json` | JSON Schema for `ggds-site.json`, the settings `@ggds/create --from` builds from |
| `references/check.md` | How to run `@ggds/check --json`, read its results and what it cannot check |

The reference files are generated from the documentation website
([ghana-gds.github.io/ggds](https://ghana-gds.github.io/ggds/)) by `pnpm run build` (`build:skills`), so they are
never out of date with GGDS.

## Install it for an agent

Copy `SKILL.md` and `references/` together into the skills folder your agent reads, in a folder named `ggds`,
for example `.claude/skills/ggds/` for Claude Code. The skill's paths are relative, so keep the two together.
If the agent has network access but no npm access, point it at
<https://ghana-gds.github.io/ggds/llms.txt> and <https://ghana-gds.github.io/ggds/ggds-reference.json>.

## Licence

Apache-2.0. See `LICENSE.md` for what the licence does not cover (the flag, the coat of arms and institutions'
logos).
