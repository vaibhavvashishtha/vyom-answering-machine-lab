# Exercise · Vyom's Answering Machine

**About 45 minutes.** You'll go from a one-paragraph problem to a working app, and you'll decide when the docs are
good enough to hand to a coding agent.

## 0 · Setup (3 min)

```bash
git clone https://github.com/vaibhavvashishtha/vyom-answering-machine-lab.git
cd vyom-answering-machine-lab
git switch -c my-work
npm run doctor        # → ALL GOOD
npm test              # → 21 tests, 6 pass, 15 fail: that's the starting point
```

## 1 · Could you hand this over yet? (7 min, no AI)

Read only [`docs/01-problem-statement.md`](docs/01-problem-statement.md). Answer in chat:

1. Would you give this to Claude Code now, or write the code yourself? Why?
2. Name three things missing that an agent would need. (Hint: plan, test cases, guardrails, context, data.)

## 2 · Read what a hand-over-ready package looks like (8 min)

Read, in order: [`02-brief`](docs/02-brief.md) → [`CLAUDE.md`](CLAUDE.md) and
[`.claude/settings.json`](.claude/settings.json) → the two service `.md` files → [`03-spec`](docs/03-spec.md) →
[`04-decisions`](docs/04-decisions.md) → [`05-task`](docs/05-task.md).

For each, note one thing it adds that the problem statement didn't have. Which one would you miss most?

## 3 · Hand over to the agent (15 min)

First set the task boundary, then start Claude Code:

```bash
npm run task -- 05-task      # scope: the two service files, ≤ 120 changed lines
claude
```

Then, in plan mode first:

> Read docs/05-task.md and do the task. Show me your plan before you change anything.

Check the plan against the task's acceptance criteria and scope **before** you approve it. While it works, run
`npm test` yourself after each step it reports.

## 4 · Verify, don't trust (7 min)

```bash
npm run check         # doctor + 21 tests + 14 demo questions → ✓ CHECK PASSED
npm run scope         # ✓ SCOPE OK: only the two service files, under 120 lines
npm start             # open http://localhost:4500
```

In the browser try: a known question in your own words, "what is the weather", an empty question, and Cancel.

## 5 · Share (5 min)

Post in chat: `tests X/21 · demo Y/14 · files changed N · one thing the agent got wrong or asked about`.

**Stuck?** `git diff origin/main origin/solution` shows the reference. Try it yourself first.

**Going further:** `git switch -c final origin/final` adds Session 7's plan catalogue, tasks with scope checks and
vector search with a measured threshold. Read `docs/06-final.md` there.
