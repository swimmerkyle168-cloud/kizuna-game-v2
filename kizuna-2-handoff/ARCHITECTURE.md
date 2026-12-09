# Architecture

## How the relay works

The repo is the relay. There is no separate orchestrator program here.
The loop is:

```
Pull
  -> Read HANDOFF.md completely
  -> Read ARCHITECTURE.md
  -> Summarize understanding of current status
  -> Claim a task in QUEUE.md
  -> Do the task
  -> Update HANDOFF.md
  -> Commit and push
  -> Next AI repeats from the top
```

A session can end at any point, including by hitting a usage limit
mid-task. That is why pushes happen at natural breakpoints, not only at
the end: the next AI continues from the last push, never from a chat it
cannot see.

Switching AIs is the normal case, not an exception. Gemini, Antigravity,
AI Studio, and Muse all follow the same loop against the same repo.

## How the repo is organized

- README.md: the constitution and the hard rules.
- HANDOFF.md: the conversation. Current objective, what the last session
  completed, files modified, current status, remaining work, known
  issues, instructions for the next AI.
- QUEUE.md: the ordered task list. Tasks are claimed before they are
  started, so two AIs never do the same bit.
- DECISIONS.md: locked decisions, dated. If it is not recorded here, it
  is not decided.
- Source files: the work itself, added as tasks complete.

## What files matter

In order, for any AI arriving cold:

1. HANDOFF.md: where things stand and what to do next.
2. README.md: the rules that bind every seat.
3. QUEUE.md: what is open, what is claimed, what is done.
4. DECISIONS.md: what is already settled, so it is not re-litigated.
5. ARCHITECTURE.md (this file): how the whole thing fits together.

## What is not here, and why

- No DONE.md: git history already records what was done.
- No runs/ folders: git commits already preserve history.
- No templates/: useful later, not essential now.
- No governance/ yaml files: too heavy at this size. DECISIONS.md
  covers it until the repo gets very large.

## Relationship to the V1/V2 filesystem relay

The V1/V2 relay runs on Kyle's Windows machine with local folders,
governance yaml files, and per-run folders. That system is separate and
untouched by this repo. Its TASK-001 three-seat proof runs Sunday. This
repo does not replace it; it is the single-source successor pattern for
work that moves between AIs through GitHub.

## Working notes

- Seat refresh clocks: Gemini 02:00 EDT, Antigravity 07:00 EDT. Capacity
  comes back in windows, so scheduling treats the queue against those
  windows, not a flat daily rate.
- Queue ids in this repo use the KZ prefix (KZ-001, KZ-002). This keeps
  them distinct from the filesystem relay's TASK-xxx ids, so no AI
  confuses this queue with the V1 proof tasks.
