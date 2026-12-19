hoff
====

Code and how-to notes written by Sara "Hoff" Hoffman ([Salsus Designs](https://github.com/salsus)) for Google Tag Manager, Google Analytics 4, Data Studio and the nonprofit platforms they sit on top of.

Everything here is meant to be copied and adapted. Some older files started on a specific organization's site, but current client work lives elsewhere.

## What's in here

| Folder | What it is | Status |
|---|---|---|
| [`ga4-gtm-template-builder/`](ga4-gtm-template-builder/) | Apps Script that fills the GA4/GTM Configuration Template (a Google Sheet) from a live GTM container and GA4 property. Read-only against GA4 and GTM. | Current |
| [`looker-studio-snippets/`](looker-studio-snippets/) | Data Studio calculated field formulas for GA4 data: referrer cleanup, URL normalization, device and screen size grouping, video completion, time on page. | Current |
| [`gtm/`](gtm/) | GTM tags, listeners and dataLayer examples: GA4 ecommerce purchase, internal promotions, "which feature was used first" (navigation vs search), a task completion survey invite, and two starter container exports. | Mixed; some files are from the Universal Analytics era |
| [`consent/`](consent/) | Console script to inspect what OneTrust is doing on a page. | Current |
| [`screamingfrog/`](screamingfrog/) | Screaming Frog custom JavaScript extraction to crawl a site and read its dataLayer. | Current |
| [`convio/`](convio/) | Blackbaud Luminate Online (formerly Convio): ecommerce dataLayer for donations and ticketed events, plus fixes for self-referral traffic. | GA4 dataLayer file is current; the rest is Universal Analytics |
| [`en/`](en/) | Engaging Networks: reads the page's `pageJson` to send donation and transaction data to the dataLayer. | GA4 file is current; the rest is Universal Analytics |
| [`macros/`](macros/) | iMacros (`.iim`) browser scripts that automated repetitive Luminate Online admin and QA work. | Archive |

Folders with more detail have their own README.

## Conventions

New code follows these; older files may not.

- **GTM JavaScript is ES5.** No arrow functions, `let`, `const`, template literals or async code. GTM rejects them in Custom JavaScript variables and Custom HTML tags.
- **Naming:** dataLayer keys in camelCase (`userType`), GA4 event and parameter names in snake_case (`file_download`).
- **Debug with GTM Preview** and `console.log` gated on `{{Debug Mode}}`. No `alert()`.
- **Return `undefined`, not `''`,** when a variable has nothing to report. An empty string shows up in GA4 as a real value, separate from `(not set)`.
- **Code is commented** so someone who didn't write it can follow it.

## Universal Analytics files

Google turned off Universal Analytics in 2024. Files that use `ga()`, `_gaq`, `analytics.js` or Enhanced Ecommerce (`ecommerce.purchase.actionField`) are kept for reference: the page-scraping and platform logic still applies, but the tag and dataLayer format need updating to GA4 before reuse.
