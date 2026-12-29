# Overview: Division health score

Owner decision, 29 Dec 2026: "ok try it, and i'll see if later i dont like it i can just remove it". This is our own score, not an official Toastmasters figure. It is built as one self-contained widget so it can be removed cleanly.

## Formula

Five parts, each scored 0–100 against where the division should be **at this point in the term** (pace-adjusted), then combined with these weights:

| Part | Measure | Target | Weight |
|---|---|---|---|
| Membership | Paid members against the July base (renewal rate) | 100% | 30% |
| Club strength | Clubs in good standing (20+ members, or net +5) | All clubs | 20% |
| Club goals | Average club goals met | Pace: 10 goals by June, so 5 at the halfway point | 20% |
| Officer training | Officers trained at TLI | 4 per club in each round | 15% |
| AD visits | Visit reports done | Every club visited in each round | 15% |

- Each part is `min(100, actual / pace target × 100)`.
- Score = the weighted sum, rounded to a whole number.
- With a filter on one area (G1–G4), the same formula runs on that area's clubs.
- The arrow compares with the score at the end of last month.
- If a part has no data, it is left out and the other weights are scaled up; the breakdown says which part is missing. Never invent a value.

## On screen

The dial shows the score. Tapping it opens the five parts with their scores and targets. The weakest part is named first in the Division summary.

Worked example with the mockup's synthetic numbers: 82 × .30 + 75 × .20 + 84 × .20 + 41 × .15 + 56 × .15 = 71.
