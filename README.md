# GameDevFinder

A local React prototype for finding game-development collaborators. Browse fictional developer portfolios, pass or send a project pitch, and reveal contact details when a request is accepted.

## Run locally

Requirements: Node.js 18 or newer and npm. This workspace already includes dependencies.

```sh
npm install
npm start
```

Open the local URL printed by Create React App, normally http://localhost:3000. The project retains its existing React / Create React App setup.

## Explore the demo

- **Discover:** Browse 16 fictional developers. Use the buttons or drag a card horizontally (touch and mouse supported). A right swipe opens a required pitch; cancelling leaves the developer in the deck. Vertical gestures scroll the page.
- **Filters:** Combine developer roles, engines, and genres the developer wants to make. Choices within a group use OR; different groups use AND. Filters are in a sidebar on desktop and a drawer on smaller screens.
- **Requests:** Received requests can be accepted or declined. Accepting moves a developer to Connections and reveals example email, Discord, and portfolio details. Sent requests stay pending; there are no simulated automatic replies. One pending or decided request per developer is allowed until the demo is reset.
- **My Profile:** Edit your skills, availability, interests, contacts, and portfolio. Past and future game types are independent. Project edits are drafts until **Save profile** is selected. Profiles with no completed projects are welcome.
- **Game catalog:** 150 predefined choices across genres/subgenres, gameplay/player modes, visual styles, perspectives, and platforms. The searchable picker supports common aliases, categories, removable selections, and Apply/Cancel.
- **Reset demo:** Available in desktop navigation and mobile bottom navigation. Confirmation restores the original fictional profiles, requests, filters, and passes.

This is a single-browser prototype. There are no accounts, backend, real invitations, messages, uploads, or payments. All people, games, and contact details are fictional; contact URLs use `example.com`. Incoming requests and an accepted connection are seeded so the complete flow can be explored.

Profile edits, decisions, requests, and filters persist under the versioned local-storage key `gamedevfinder:v1`. Invalid saves restore a fresh demo with a notice. When storage is blocked or full, the app remains usable for the current session and displays a warning. Contact visibility is a demo UI rule, not server-side access control.

Illustrated project landscapes and icons are bundled SVG components. Google Fonts provides optional typography; system fonts work if offline. Dialogs support keyboard focus trapping/restoration and Escape, and animations honor reduced-motion preferences.

## Checks

```sh
npm test -- --watchAll=false --runInBand
npm run build
node tools/browser-check.cjs
```

The automated tests cover requests and contact visibility, duplicate prevention, swiping versus scrolling, filtering, catalog selection, profile/project persistence, storage recovery, reset, and dialog focus. The production bundle is emitted to `build/`.

The optional browser check uses an installed Chrome with the DevTools protocol and starts a temporary local server. On Windows it defaults to `C:/Program Files/Google/Chrome/Application/chrome.exe`; set `CHROME_PATH` to use another installed Chrome/Chromium executable. It exercises desktop and mobile flows and saves screenshots in ignored `.cache/`. The browser and temporary server are stopped when the check finishes. No extra browser dependency or download is required.

## Implementation

- `src/data/`: Shared game catalog, role/engine options, fictional developers, initial profile, and requests.
- `src/state/`: Reducer, discovery filtering, safe URL handling, and validated versioned persistence.
- `src/components/`: Swipe cards, SVG artwork, filters, searchable picker, accessible dialogs, requests, and profile editor.
- `src/styles.css`: Responsive dark studio styling; desktop sidebar and mobile bottom navigation.

No public API is defined. Request records contain an ID, sender, recipient, pitch, status (`pending`, `accepted`, or `declined`), and timestamp. A real multi-user version would need authentication, server-side storage, authorization, and actual request delivery.
