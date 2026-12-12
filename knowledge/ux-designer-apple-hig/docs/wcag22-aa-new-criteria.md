# WCAG 2.2 AA: the new success criteria Wren owns

Source: https://www.w3.org/TR/WCAG22/ and https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ (retrieved 2026-12-12)

| SC | Level | Rule | FANM design pattern |
|---|---|---|---|
| 2.4.11 Focus Not Obscured (Minimum) | AA | A focused component isn't **entirely** hidden by author content | The sticky tab bar and top bar add `scroll-padding` so focused fields scroll above them |
| 2.5.7 Dragging Movements | AA | Anything done by dragging also works with a single pointer without dragging | Swipe-to-dismiss sheets have Cancel. Shortlist reordering has Move up and Move down buttons. |
| 2.5.8 Target Size (Minimum) | AA | Targets are at least **24x24 CSS px**, or have spacing (exceptions: inline, equivalent, essential, user-agent) | We design to **44x44** (HIG), above the 24 px floor |
| 3.2.6 Consistent Help | A | Help mechanisms appear in the same relative order on every page | The "Get help" link always sits in the Me tab and the page footer, in the same place |
| 3.3.7 Redundant Entry | A | Don't make people re-enter information they already gave in the same process | Applications prefill the business name and county from the profile |
| 3.3.8 Accessible Authentication (Minimum) | AA | No cognitive function test (remembering a password, solving a puzzle) unless an alternative, help or mechanism is given. Allow paste and password managers. | Magic-link sign-in. Never block paste. No CAPTCHA puzzles. |

4.1.1 Parsing is **obsolete and removed** in 2.2.
