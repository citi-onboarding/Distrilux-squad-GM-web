## Context

Delivery 4 of the visual v2 rollout (ADR-0002). `POST /api/v1/documents` reads the PDF and answers once, with the steps the agent ran. The prototype lit the breakers one by one on timers; the portal has no such progress to show.

## Decisions

1. **No invented progress.** The four breakers are labels of what the agent does; they all work while the request runs and trip together if it fails. On success the page opens the result at once, as today, with no delay to show a lit board.
2. **`TriageBoard`** (features/document-triage): presentational, with `state` ("working" | "tripped"), `fileName`, `failure`, `onRetry`, and the manual order link. The timer is local state ticking once per second from mount; the visible timer is `aria-hidden`, and the sentences carry the meaning in a `role="status"` region.
3. **The page owns the file.** `DocumentTriagePage` keeps the last file sent, so "Tentar de novo" sends it again; the board shows while the mutation is pending or failed, and the drop area otherwise. Client refusals stay in `UploadArea`.
4. **Motion.** One infinite animation: a light running along the busbar by `translateX`. LEDs glow without blinking (four blinking LEDs would be four more infinite animations). The board pauses with `usePauseWhenHidden`, and a reduced-motion rule hides the running light. No blur.
5. **Focus.** On a trip, focus moves to "Tentar de novo", so keyboard users land on the way forward.

## Risks

- The timer changes text once per second while working, which costs one layout per second. The working board is not an idle screen (ADR-0002 rule 2), so the e2e allows at most one layout per second there and no other infinite animation on the screen.
