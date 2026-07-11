# Parent Purchase Intent Experiment

Date: 2026-06-06

## Important limitation

These are modeled target-customer personas, not ten real interviews, real users, or real payments.
They are useful for finding positioning risks before recruitment, but they do not establish product-market
fit. Actual paid conversion remains unmeasured until ten eligible parents independently use the product
and reach a real checkout.

## Offer tested

- Product: turn parent-approved YouTube videos into 10-minute English shadowing lessons.
- Core value: improve speaking and listening without requiring parents to prepare a curriculum.
- Family plan: CNY 39/month, two child profiles, seven-day free trial.
- Proof promised by the interface: synced English captions, repeat controls, vocabulary review, and a
  future weekly parent progress summary.

## Ten modeled parents

| # | Parent situation | Main job to be done | Likely response | Purchase intent |
|---|---|---|---|---|
| 1 | Tier-1 city, child age 8, already pays for tutoring | Add daily speaking practice between lessons | Price is easy to justify if progress is visible | Yes |
| 2 | Child age 6, likes English cartoons | Convert entertainment into structured practice | Strong fit, but needs parent-approved content controls | Yes |
| 3 | Child age 11 preparing for school exams | Raise test scores quickly | Speaking-first message feels indirect | No |
| 4 | Busy dual-income family, child age 9 | Low-supervision weekday routine | Ten-minute promise and familiar videos reduce friction | Yes |
| 5 | Parent with strong English, child age 7 | Find better pronunciation material | Interested, but expects pronunciation scoring | Maybe |
| 6 | Price-sensitive family in a lower-tier city | Affordable alternative to tutoring | Price is plausible, but free content competes strongly | Maybe |
| 7 | Child age 13, already uses YouTube independently | Improve natural listening and confidence | Child autonomy makes the workflow attractive | Yes |
| 8 | Parent strongly limits screen time | Reduce passive video consumption | Reframing helps, but YouTube dependence remains a concern | Maybe |
| 9 | Family already subscribed to a major learning app | Fill a missing speaking-practice gap | Will not add another subscription without clear differentiation | No |
| 10 | Child age 10, shy about speaking in class | Practice privately and build confidence | Private repetition is a strong emotional benefit | Yes |

## Modeled result

- Strong purchase intent: 5/10 (50%)
- Conditional or trial intent: 3/10 (30%)
- Low purchase intent: 2/10 (20%)
- Real paid conversion: not measured

The most credible initial segment is parents of children aged 6-10 who already allow English video
content and currently pay for some form of English education. The weakest segment is exam-only buyers.

## Product changes implied

1. Add child profiles and parent-approved video lists before public launch.
2. Add speaking recordings and pronunciation feedback; the current Listen/Repeat controls are only UI.
3. Implement the weekly parent progress summary promised by the pricing copy.
4. Keep the 7-day trial, but require a real payment integration before measuring paid conversion.
5. Recruit ten real parents from the high-fit segment and measure activation, lesson completion, trial
   start, and payment separately.

## Funnel instrumentation currently available

The trial CTA records `checkout_intent` events in browser local storage under
`shadow-conversion-events`. This measures button intent on one browser only. It is not analytics,
identity attribution, checkout completion, or revenue.
