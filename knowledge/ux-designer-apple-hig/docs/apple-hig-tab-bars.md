# Apple HIG: tab bars

Source: https://developer.apple.com/design/human-interface-guidelines/tab-bars (retrieved 2026-12-12)

## Key guidance
- **Use a tab bar to support navigation, not to provide actions.** A tab bar lets people move between sections of the app. For actions on the current view, use a toolbar.
- **Keep the tab bar visible when people navigate to different sections.** Hiding it makes people unsure where they are. (The exception is a modal view, which covers it.)
- **Use the minimum number of tabs** that helps people find their way. Each tab adds complexity. On iPhone, too many tabs make them hard to tap. iOS shows **up to five**, and the rest go behind More.
- **Don't disable or hide tab bar buttons**, even when their content is unavailable. Explain the empty state inside the tab instead.
- **Use concise, short labels**, and give icons a text label.
- A badge can show critical, time-sensitive information, and should be used sparingly.
- In iOS 26 the tab bar floats above content on a Liquid Glass background and can minimize while scrolling.

## FANM decision
- Four tabs: **Home · Funding · People · Me**.
- "Save", "Apply" and "Ask" are actions inside views, never tabs.
- The tab bar stays visible, except that it is hidden behind full-screen modal sheets.
- Badges are used only for a deadline within 7 days on a Shortlist item.
