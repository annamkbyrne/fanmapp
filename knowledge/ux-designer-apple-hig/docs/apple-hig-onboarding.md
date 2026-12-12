# Apple HIG: onboarding

Source: https://developer.apple.com/design/human-interface-guidelines/onboarding (retrieved 2026-12-12)

## Key guidance
- **Teach through interactivity.** Let people learn by doing rather than by reading long instructions.
- **Make onboarding brief and optional where possible.** People want to start using the app.
- **Postpone nonessential setup.** Use reasonable defaults, and let people change settings later.
- **Ask for permissions only when people need them**, in context (for example, ask for notifications when they first turn on a reminder), not as a wall at launch.
- **Avoid licensing or legal details in onboarding** beyond what is required.
- Don't make people re-onboard after an update.

## FANM decision
Onboarding is **3 questions** (county, business stage, what you need: money, people or skills). It gives the first matches immediately. Profile details, push permission and Shortlist come later, in context:
- push permission is asked the first time someone taps "Remind me" on a deadline, and only on an installed PWA;
- the install prompt comes after the first saved listing.
