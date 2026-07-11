# Nightly Validation

Date: 2026-06-06

## YouTube reliability

- Public videos tested: 12
- Successful transcript resolutions: 11
- Observed success rate: 91.7%
- Target: 80%
- Result: passed

The failed video (`ToRnkFlsK9s`) has captions disabled. The API returned a controlled 404 response.
Full machine-readable results are in `reports/youtube-success-rate.json`.

The sample intentionally covers BBC Learning English and several long-form English listening and
vocabulary videos. It is a useful compatibility check, not a statistically representative sample of
all YouTube content.

## Authentication

- Demo credentials: `admin` / `123456`
- The backend validates credentials and requires the returned bearer token for video resolution.
- This is a demo-only fixed credential and token. It must be replaced with hashed passwords, expiring
  signed sessions, rate limiting, and secrets stored outside source control before deployment.

## Conversion

- A parent-focused value proposition and CNY 39/month family plan are visible in the product.
- Clicking the free-trial CTA records a local `checkout_intent` event.
- No payment provider is connected, so paid conversion and revenue are both unmeasured.
- The ten-person purchase-intent result is modeled research, clearly separated from real evidence.
