# Queue

Ordered task list. Claim a task before starting it: change its status to
[CLAIMED BY <seat>] and push the claim before doing the work. Mark it
[DONE] only after the work and the HANDOFF.md update are pushed.

Queue ids use the KZ prefix. This keeps them distinct from the
filesystem relay's TASK-xxx ids (for example, the V1 TASK-001 three-seat
proof, which is separate work, not this queue).

- KZ-001 [DONE] Set up repo scaffold: README, HANDOFF, ARCHITECTURE,
  QUEUE, DECISIONS, .gitignore.
- KZ-002 [OPEN] Point Gemini and Antigravity at this repo (clone it or
  set it as the remote of their workspace).
- KZ-003 [CLAIMED BY Muse] Trial task through the full loop, after the V1 TASK-001
  proof completes Sunday. One small, non-critical job: one seat does a
  bit and pushes, another seat picks the next bit from this queue.
  Smoke leg, authorized by Kyle 2026-10-25 01:24 EDT: Muse does a first
  leg now (relay-smoke-test.md, see that file). Full KZ-003 trial still
  waits for TASK-001. Next seat: verify the smoke file, append your
  seat name and the commit you verified, push.
- KZ-004 [OPEN] Decide the open options: queue mechanism (QUEUE.md file
  vs GitHub Issues) and branch strategy (main-only vs pull requests).
  The trial assumes QUEUE.md and main-only.
- KZ-005 [OPEN] Kyle reviews the trial. Only after his approval does
  real work flow through this repo.
