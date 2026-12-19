hoff
====

This is stuff I've written. Mostly Google Tag Manager, GA4 and Data Studio, plus a bunch of older Convio Luminate Online and Engaging Networks code from my nonprofit days.

Take what's useful and tweak it for your site. Some older files started out on a specific organization's site; current client work doesn't live here.

## What's in here

| Folder | What it is | Still good? |
|---|---|---|
| [`ga4-gtm-template-builder/`](ga4-gtm-template-builder/) | Apps Script that fills my GA4/GTM Configuration Template (a Google Sheet) from a live GTM container and GA4 property. Only reads from GA4 and GTM; the only thing it writes to is the sheet. | Yes |
| [`looker-studio-snippets/`](looker-studio-snippets/) | Data Studio calculated fields for GA4: referrer cleanup, URL normalization, device and screen size buckets, video completion, time on page. | Yes |
| [`gtm/`](gtm/) | Tags, listeners and dataLayer examples: GA4 purchase, internal promotions, "did they use the nav or search first," a survey invite, and a couple of starter container exports. | Mixed. Some of it is Universal Analytics |
| [`consent/`](consent/) | Paste-in-the-console script to see what OneTrust is up to on a page. | Yes |
| [`screamingfrog/`](screamingfrog/) | Crawl a site with Screaming Frog and pull out its dataLayer. | Yes |
| [`convio/`](convio/) | Luminate Online (formerly Convio): ecommerce dataLayer for donations and ticketed events, plus self-referral fixes. | The GA4 dataLayer file is. The rest is Universal Analytics |
| [`en/`](en/) | Engaging Networks: grabs donation details from `pageJson` and sends them to the dataLayer. | The GA4 file is. The rest is Universal Analytics |
| [`macros/`](macros/) | iMacros scripts I used to automate boring Luminate Online admin and QA clicking. | Archive. Kept for nostalgia |

Folders with more going on have their own README.

## How I write GTM code

Newer stuff follows these. Older files might not.

- **ES5 only.** No arrow functions, `let`, `const`, template literals or async. GTM will yell at you.
- **camelCase in the dataLayer** (`userType`), **snake_case in GA4** (`file_download`).
- **Debug with GTM Preview,** and only `console.log` when `{{Debug Mode}}` is on. Never `alert()`.
- **Return `undefined`, not `''`,** when there's nothing to send. An empty string shows up in GA4 as its own value instead of `(not set)`.
- **Comment everything,** so the next person (or me in two years) can follow it.

## About the Universal Analytics stuff

Google turned off Universal Analytics in 2024. If a file uses `ga()`, `_gaq`, `analytics.js` or `ecommerce.purchase.actionField`, it's UA. The logic for scraping the page or the platform usually still works; the tag and dataLayer format need updating to GA4 before you reuse it.
