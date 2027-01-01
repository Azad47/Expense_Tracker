# Costopolis

A small expense tracker with monthly budgets, regular payments, custom categories, backup and offline use.
It is a plain website: no accounts, no server and no build step. Everything a person enters
stays in their own browser.

## Files

| Path | What it holds |
|---|---|
| `index.html` | The page itself |
| `css/style.css` | All styling |
| `js/data.js` | Shared helpers, and loading, checking and saving data |
| `js/icons.js` | Icons for tabs, actions and categories |
| `js/feedback.js` | Short messages, undo, closing sheets |
| `js/expenses.js` | Expenses, monthly summary, CSV export |
| `privacy.html` | The privacy page |
| `js/search.js` | Search and filters |
| `js/budgets.js` | Optional budgets for categories |
| `js/compare.js` | Recent months side by side and what changed since last month |
| `js/bills.js` | Upcoming payments: rent, subscriptions and other regular ones |
| `js/categories.js` | Adding, editing and deleting categories |
| `js/calendar.js` | Month and date pickers |
| `js/backup.js` | Backup and restore |
| `js/guide.js` | The short guide for new people |
| `js/install.js` | Install button and offline setup |
| `js/city.js` | The 3D city, and the flat one for slower phones |
| `js/app.js` | Draws the page and switches screens; loaded last |
| `js/vendor/three.min.js` | three.js r128 (MIT licence), used by the city |
| `sw.js`, `manifest.webmanifest`, `icons/` | Phone install and offline use |
| `prototypes/city.html` | 3D city experiment with sample numbers |

`sw.js` and `manifest.webmanifest` must stay in the top folder, or offline use and install stop working.

## Try it locally

Open `index.html` in a browser. To test install and offline use, run a local server instead:

    python -m http.server 8000

Then open http://localhost:8000. Data entered locally is separate from the published site.

## Before publishing a change

- Added, renamed or removed a file that `index.html` uses? Update `FILES` in `sw.js`.
- Never change `KEY` in `js/data.js`: people would lose sight of their saved data.
- Data and backups saved by older versions must still open.
