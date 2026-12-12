# WebKit: Web Push and Home Screen web apps on iOS and iPadOS

Source: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ (retrieved 2026-12-12)

## Facts
- iOS and iPadOS **16.4** added Web Push and other features **for Home Screen web apps**: sites added with Share → Add to Home Screen whose manifest has `display: standalone` or `fullscreen`.
- A Home Screen web app "can request permission to receive push notifications as long as that request is in response to **direct user interaction** — such as tapping on a 'subscribe' button."
- Uses the standard Push API, Notifications API and service workers. Notifications integrate with Focus modes.
- The **Badging API** (`navigator.setAppBadge(n)` and `navigator.clearAppBadge()`) works for Home Screen web apps.
- iOS 16.4 also lets third-party browsers add web apps to the Home Screen (see the MDN note).

## What this means for FANM
1. Web Push on iPhone is possible **only after she installs the app**. Our iOS install helper comes first.
2. Request notification permission only from a tap ("Get deadline reminders"), never on load.
3. Badge = the number of Shortlist deadlines due in the next 7 days, cleared when she opens the Shortlist.
4. Founders who don't install get the Monday email instead. Push is never the only channel for anything important.
