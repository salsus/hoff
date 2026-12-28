Changelog
=========

What changed in each version of the Template Builder (`Code.gs` and `Setup.html`). Newest first.

Both files share one version number: `VERSION` in `Code.gs` and `SETUP_VERSION` in `Setup.html`. When either file changes, raise the number in both and add an entry here.

- **Patch** (1.1.0 to 1.1.1): a fix. The sheet fills the same way, just more correctly.
- **Minor** (1.1.0 to 1.2.0): something new, like a menu item or a newly filled column.
- **Major** (1.1.0 to 2.0.0): a template copy has to change to keep working, like a renamed tab or heading the script looks for.

## 1.1.0 (2026-12-28)

- Version numbers. The Set up window shows the version, and every fill message and Fill Log row starts with it.
- The Set up window warns when `Code.gs` and `Setup.html` are different versions, e.g. a new `Code.gs` pasted in next to an old `Setup.html`.

## 1.0.1 (2026-12-28)

- The organization name from Set up now fills TOC cell A1. It was saved as `orgName` but read as `clientName`, so it never filled. Copies set up before the rename still work.
- The "No GTM access?" hint in the Set up window now says to ask someone with access for a container export.
- Moved a misplaced code comment. No change to how it runs.

## 1.0.0 (2026-12-18)

First version in GitHub. Fills the GTM, Events, eCommerce, Consent, Custom Parameters, TOC, GA4, Key Events, Audiences and Channel Groupings tabs, with "Fill one tab," "Last filled" dates, example values on Custom Parameters, and the "% of all sessions" column on Channel Groupings.

Template copies made before this (including MASTER before December 28, 2026) ran an older script without those features. That older script has no version number.
