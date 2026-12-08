# FixFlow: working agreement

FixFlow is a MERN app for small repair shops: job intake, a status workflow
(state machine), public tracking links for customers, parts inventory and billing.
The owner of this repo is learning the MERN stack by building it.

## How we work
- The learner knows the theory of JavaScript and React but can't yet code independently.
  Treat them as a beginner and explain every concept plainly.
- Claude writes the code. The learner learns from the docs and the revision after each phase.
- Build one phase at a time (roadmap in `docs/01-PROJECT-DECISIONS.md`). Each phase gets its own
  branch (`phase-N/<name>`). Don't start the next phase until the learner says so.
- At the end of every phase:
  1. Update `docs/01-PROJECT-DECISIONS.md` with every decision, its alternatives, and why.
  2. Update `docs/02-HOW-IT-WORKS.md` with a beginner-friendly, from-scratch explanation of
     each feature, including "why this and not X" for every library or framework.
  3. Run a security review and record it in `docs/03-SECURITY-REVIEW.md`: checks done, results,
     and threats that could appear later, with the phase that will address each one.
  4. Update `docs/04-INTERVIEW-QUESTIONS.md`: answer the phase's 🔜 questions now that the code
     exists, add new ones, and flip their status marks (🔜/📐 → ✅).
  5. Give a revision summary.

## Coding guidelines (Karpathy guidelines, applied to every phase)
1. **Think before coding.** State assumptions before implementing a phase. If a requirement has
   more than one reasonable reading, or a simpler approach exists, say so and ask; don't pick silently.
2. **Simplicity first.** Build only what the current phase needs. No speculative fields, options,
   abstractions or error handling "for later". If it isn't used in this phase, it waits.
3. **Surgical changes.** Touch only the files a change needs. Don't reformat or "improve" unrelated
   code; mention problems you notice instead. Remove only what your own change made unused.
4. **Goal-driven execution.** Start each phase with a short plan where every step has a check
   (e.g. "register → verify: 201 + cookie; duplicate → 409"). Run the checks and report results honestly.

## Private docs
- `docs/` is git-ignored on purpose: these are the learner's private study notes.
  Keep updating them locally, but never commit them, force-add them, or link to them from README.

## Conventions
- Backend: Express 5, ES modules (`import`), Mongoose. Layers: routes → controllers → services → models.
- Never trust the client: `shopId` always comes from the verified JWT, never from the request.
- Secrets live only in `server/.env` (git-ignored). Keep `server/.env.example` up to date.
- Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`).
