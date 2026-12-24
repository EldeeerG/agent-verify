# agent-verify

A global Claude Code skill that builds and maintains two things for a project: a verification skill (the agent runs
the app itself and collects evidence) and a feature map (from the words users use for a feature to its code and UI
steps).

The plan lives in the workspace, outside this repo: `Project/Plan/agent-verify/01-rencana-awal.md`, with per-stage
tasks in `Project/Plan/agent-verify/tasks/`. The skill text, references, rubric, and fixtures are in Indonesian.

## How it works

When the agent investigates a user complaint or has to prove a change works, the skill tells it to run the real app
instead of guessing from the code or using a fake DOM. To make that possible, each project gets two tools:

- `docs/feature-map.md`: for each feature, the words users call it ("the right panel", "the left menu"), its visual
  markers, where it lives in the code, how to reach it (DOM selectors and keyboard shortcuts), and how to observe the
  result. Vague reports become reproduction steps through this map.
- `.claude/skills/verify-<project>/SKILL.md` and `tools/cdp.mjs`: how to start the app, drive it through the Chrome
  DevTools Protocol (real clicks and key presses), read the DOM, logs, and screenshots, and shut it down. `cdp.mjs` is
  a Node script with no dependencies.

`skill/SKILL.md` has three flows:

| Flow | When | What it does |
|---|---|---|
| Build | The project lacks either tool, including when the request is only an investigation | Write the feature map from the code and the running app, write the verification skill, copy `cdp.mjs`, try every feature once. |
| Use | A bug report comes in, or a change has to be proven | Map the report to a feature, reproduce it, save evidence in `data/verifikasi/`, read the code before naming a cause, report with file and line. |
| Maintain | A feature was added, changed, or removed | Compare the map and the verification skill with the current code, rerun the steps that changed. |

Rules that hold in every flow: a claimed cause names the file and line that were read, plus reproduction evidence;
screenshots are opened before they are cited; and the agent stops only processes it started itself (by PID or port
owner, never by program name).

The format of both tools, with examples for a fictional app called "Putar", is in `skill/reference/`.

## Layout

```
skill/              the skill itself, target of the ~/.claude/skills/agent-verify junction
  SKILL.md
  reference/        feature map and project verification skill formats, cdp.mjs
tests/fixtures/     contoh-app with planted bugs, vague reports, answer key
tests/eval/         rubric and grader instructions
tools/              install.ps1, siapkan-eval.ps1
data/               practice and eval output (gitignored)
```

## Install

```powershell
.\tools\install.ps1
```

Creates the junction `~/.claude/skills/agent-verify` pointing to `skill/`. Edits in `skill/` take effect immediately.
The script stops if that path is already used by another folder.

With many plugins installed, the skill list in a session shows only skill names, not descriptions, so the agent does
not know when to use the skill. The skill is therefore triggered from a section in `~/.claude/CLAUDE.md`:

```markdown
## Verifikasi (skill global agent-verify)

Pakai skill `agent-verify` setiap kali menyelidiki keluhan atau laporan bug pengguna tentang aplikasi yang punya tampilan
atau CLI, dan setiap kali harus membuktikan perubahan benar-benar jalan.
```

(In English: use `agent-verify` whenever investigating a user complaint or bug report about an app with a UI or CLI,
and whenever a change has to be proven to work.)

## Test

Eval: the fixture `tests/fixtures/contoh-app/` (a task list app with three planted bugs) is copied to a neutrally
named folder in `%TEMP%`, without the answer key or rubric. Then one `claude -p` session per model (Opus and Sonnet)
handles three vague complaints. Output goes to `data/eval/<round>-<model>/`.

```powershell
.\tools\siapkan-eval.ps1 -Putaran p1
```

Sessions run with `--permission-mode bypassPermissions`, because Claude Code does not open writes to `.claude/`
through permission rules. Tools are limited to eight built-in tools (`--tools`), and no MCP servers are loaded
(`--strict-mcp-config`).

A subagent grades each session with `tests/eval/penilai.md` against `tests/eval/rubrik.md` and
`tests/fixtures/kunci.md`, using a different model from the one being graded. The rubric scores each bug (right
feature, reproduction with evidence, cause with a file and line that was read) and each session (skill used, project
tools built, no needless questions, app code untouched, no peeking at the answers, ports freed, only its own processes
stopped).

## Eval results

| Round | Result | Why it failed | Change afterwards |
|---|---|---|---|
| 1 | Failed B, D, E | Skill never invoked; reproduced with a fake Node DOM, no evidence | Skill description now starts with its trigger |
| 2 | Failed B, D, E | Same. The skill description does not show in the session's skill list with hundreds of plugins installed | "Verifikasi" section in `~/.claude/CLAUDE.md` |
| 3 | Failed E | Project tools not built: a folder without a README was not treated as a project, and "it was only an investigation" | `SKILL.md`: project root falls back to the code folder; Build also runs during investigations |
| 4 | Failed E | Writes to `.claude/skills/` denied by the eval runner's permissions | Runner: `bypassPermissions` with `--tools` and no MCP |
| 5 | Passed every item, Opus and Sonnet | | Item J added: one Sonnet session killed every `python.exe` while shutting down its server |

In round 5 both models found all three bugs in headless Chrome through `cdp.mjs`, saved screenshots and DOM values as
evidence, named each cause with file and line, and built the feature map and project verification skill. The skill
text for item J was fixed afterwards and has not been re-evaluated.

## Runs on

- Advan, Windows. `tools/install.ps1` links the skill; `tools/siapkan-eval.ps1` prepares eval runs.
- Node 22 for `skill/reference/cdp.mjs` (no npm packages); Chrome or Edge at the standard paths, or the `CHROME`
  environment variable; the Claude Code CLI for eval runs.

## Data and backup

- `data/` (gitignored, about 6 MB of eval and practice output) is rebuilt by eval runs, so it has no backup. On the
  author's laptops, Syncthing copies it.
- `cdp.mjs` keeps its Chrome profile and log in the OS temp folder.

## Known limitations

- The stage 2 pilot on a real project is not done.
- The latest eval changes (item J) have not been re-evaluated.

## Sources and licenses

No code copied. Own license: MIT (see License).

## Status

In progress. Stage 1 (the global skill) is done and eval round 5 passed. Next is Stage 2, a pilot
on a real project (foobar-gatefold); its tasks are not written yet.

## License

MIT, see [LICENSE](LICENSE).
