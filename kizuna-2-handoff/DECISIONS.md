# Decisions

Locked decisions, dated. If it is not recorded here, it is not decided.

## 2026-10-25

- GitHub is source of truth.
- Handoff file is HANDOFF.md.
- No AI may overwrite another AI's active task.
- Human approval required for major architectural changes.
- One source: exactly one repo holds a body of work's state, and every
  AI reads it first. Switching AIs cannot drift.
- Repo owner is the personal account (swimmerkyle168-cloud). Repo name
  is kizuna.
- Scaffold is five files: README, HANDOFF, ARCHITECTURE, QUEUE,
  DECISIONS. DONE.md, runs/ folders, templates/, and governance/ yaml
  files are deferred, not rejected: git history covers DONE and runs,
  templates come later if needed, governance yaml only if the repo gets
  very large.
- HANDOFF.md replaces CURRENT_STATE.md, so there is one state file,
  not two.
- Hearth and rosin work never go to any outside seat or to GitHub.
- A push is not approval. Nothing becomes canonical until Kyle reviews
  it.
- Seat rotation: Gemini -> GitHub -> AI Studio -> GitHub -> Muse ->
  GitHub -> Copilot CLI -> GitHub, then the cycle repeats. Each seat
  hands off through the repo. No seat hands directly to another seat.
