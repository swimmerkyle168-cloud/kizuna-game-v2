# Addendum, 2026-10-25

Read this before using any game files from this repo or from Muse.

## Which code is current

The proper code to use going forward is the Gemini version, the most
up to date version. That is Kyle's decision, 2026-10-25.

The KizunaCleaned snapshot held by Muse is old. It was authoritative
on 2026-10-23, and it is no longer the version to build from without
checking Gemini first.

Muse snapshot, for reference only:
- Package: KizunaCleaned, verified 2026-10-23.
- Flagship: 01-FULL-GAME/KIZUNA-FULL-GAME-CUMULATIVE.html,
  25,837,075 bytes, sha256 starting 7155c537.
- That snapshot includes Repair 1.1 and Vespa milestone work. It does
  not include any later Gemini work.

Gemini version location: NOT YET RECORDED in this repo.
Next seat: do not guess it. Ask Kyle or the Gemini seat where the
current Gemini code lives, then update this section with the exact
location and push the update.

## Why this repo was built this way

Switching between AIs was losing context and drifting work. This repo
exists so one AI can stop and another can pick up from the same state,
with no chat history needed.

That is why:
- There is one repo of record, swimmerkyle168-cloud/kizuna, and no
  alternate mirrors unless Kyle directs one.
- HANDOFF.md is the conversation. Read it first, update it last.
- Work is claimed in QUEUE.md before it starts.
- Work is pushed at natural breakpoints, not only at the end, because
  a usage limit can cut a session short.
- The scaffold was kept small on purpose: README, HANDOFF,
  ARCHITECTURE, QUEUE, DECISIONS, plus copilot-instructions.md. DONE.md,
  runs/, templates/, and governance yaml were deferred, not rejected.
- No full game archive was uploaded to this repo, by Kyle's decision
  2026-10-25. This repo is the relay and the record, not a copy of
  every old build. The old builds stay on Muse's side unless Kyle
  directs otherwise.

## Rule for the next seat

1. Read README.md and HANDOFF.md.
2. Read this addendum.
3. Check the Gemini version before touching any game code.
4. If the Gemini version cannot be found, stop and ask Kyle. Do not
   rebuild from the old Muse snapshot and call it current.
5. When the Gemini version is linked, update this addendum and push.
