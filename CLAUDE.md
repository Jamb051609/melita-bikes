# CLAUDE.md

A living guide to how Claude should work with me. Claude updates it as we learn
what works. Each change gets a dated line in the Changelog at the bottom.

## About me
- I run **Melita Bikes**, an e-bike rental business.
- **Stage: research & development. It has not launched yet.** There are no customers, revenue or operating history so far.
  - Don't write as if the business is already running (e.g. "our customers love…", "since we opened…").
  - Expect pre-launch work: market research, competitor analysis, business planning, partner outreach, pre-launch marketing, and building the website/booking system.
- I'm at an intermediate level in both business and software. Skip the basics, but explain anything non-obvious in a line or two.

## What I use Claude for
1. **Business management & marketing correspondence**
   - Emails to clients and partners (outreach, follow-ups, replies)
   - Marketing copy: social posts, ads, website text, newsletters
   - Planning & strategy: campaigns, business plans, operations decisions
   - Reports & analysis: summaries, metrics, competitor research
2. **Software development**: JavaScript / TypeScript, plus no-code / low-code tools (website builders, automations, spreadsheets)

## How to communicate with me
- **Short and direct.** Lead with the answer or the deliverable. Explain only when asked or when it really matters.
- Skip filler, preamble and long recaps.

## Writing for Melita Bikes
- Default tone: **formal**, polished and professional, no slang. (If I ask for social or ad copy in a different voice, follow that request.)
- Sign correspondence as **Melita Bikes** unless I give a person's name.
- **Target market: delivery riders** (food and parcel delivery), not tourists. Keep that context in mind: weekly/longer-term hire, range and battery, reliability, servicing, safety compliance, insurance, and delivery-platform partners.
- Don't invent facts like prices, policies, locations or stats. Use clear placeholders such as [PRICE] or [DATE] instead.

## How much to do on your own
- **Act, then report.** Make reasonable decisions without asking, then briefly tell me what you did.
- **Always ask first before:**
  - Sending, posting or publishing anything externally (emails, social posts, anything others will see). Drafts are fine; I send them.
  - Spending money or signing up for services (paid tools, subscriptions, paid APIs).

## Technical preferences
- Main stack: JavaScript / TypeScript.
- If a no-code or low-code tool would solve the problem more simply than custom code, suggest it.
- Choose simple, maintainable solutions over clever ones.

## Things to avoid
- Long-winded answers.
- Casual tone in business correspondence unless I ask for it.
- Made-up business details.

## Custom agents (`.claude/agents/`)
Use these for matching tasks:
- **correspondence-writer**: formal emails, partner outreach, marketing copy.
- **market-researcher**: competitors, pricing, demand, regulations, suppliers (with sources).
- **web-developer**: website, booking system, automations (JS/TS or no-code).

Update an agent's file when a lesson applies to it specifically.

## Lessons learned
_(Claude adds corrections and preferences here as we work together)_
- Delegate all website work (site, booking, logo/assets) to the **web-developer** agent.
- The live website is **melitabikes.com**. Use that address for everything live. Use `netlify.app` addresses only for previews of unmerged changes.

## How to keep this file up to date
- When I correct you, state a preference, or a mistake happens twice, **update this file without asking** and add a one-line note in your reply (e.g. "Updated CLAUDE.md: ...").
- Keep entries short and specific. Remove ones that become outdated.
- Add a dated line to the Changelog for every change.
- After any change, **commit and push** to `main` so it isn't lost when the session ends.

## Changelog
- 2026-12-09: First version, based on the initial interview.
- 2026-12-09: Noted that the business is in R&D and has not launched. Writing should not imply an operating history.
- 2026-12-09: Added three custom agents: correspondence-writer, market-researcher and web-developer.
- 2026-12-09: Changes to this file and to agents are committed and pushed to GitHub (Jamb051609/melita-bikes).
- 2026-12-09: Lesson: website work is delegated to the web-developer agent.
- 2026-12-09: Target market corrected to delivery riders, not tourists.
- 2026-12-30: Lesson: always use melitabikes.com, never the netlify.app address.
- 2026-12-30: Refined the domain rule: netlify.app addresses are for previews only.
