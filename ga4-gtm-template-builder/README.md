GA4/GTM Template Builder
========================

Google Apps Script that fills the Salsus Designs GA4/GTM Configuration Template (a Google Sheet) from an organization's live GTM container and GA4 property.

It is **read-only** against GA4 and GTM. The only thing it changes is the spreadsheet it is bound to.

## Files

| File | What it is |
|---|---|
| `Code.gs` | The script: menu, fill logic, one function per tab. |
| `Setup.html` | The Set up window: pick the GA4 property and GTM container, or upload a container export. |
| `appsscript.json` | Manifest: advanced services, OAuth scopes, time zone. |
| `CHANGELOG.md` | What changed in each version. |

## What fills what

| Source | Tabs |
|---|---|
| Tag Manager API (live container version) | GTM, Events, eCommerce, Consent, Custom Parameters |
| Analytics Admin API | TOC, GA4, Key Events, Audiences, Custom Parameters (including calculated metrics) |
| Analytics Data API | Key event counts (last 7 days), hostnames, Unassigned traffic, item parameters, example values (last 90 days) |

No GTM access? Ask someone who has it for a container export (GTM > Admin > Export Container), then upload the JSON in the Set up window. That fills the GTM-based tabs.

## Install in a copy of the template

1. Open the template copy, then **Extensions > Apps Script**.
2. Show the manifest: **Project Settings > Show "appsscript.json" manifest file in editor**.
3. Paste in `Code.gs`, `appsscript.json`, and add an HTML file named exactly `Setup` with the contents of `Setup.html`.
4. Save, reload the spreadsheet. A **Config Template** menu appears.
5. Run **1. Set up** and approve the permissions. The Google account needs at least Viewer on the GA4 property and Read on the GTM container.
6. Pick the property and container, Save, then run **2. Fill everything**.

The advanced services (Tag Manager v2, Analytics Admin v1alpha, Analytics Data v1beta) are turned on by the manifest. If the editor complains, add them under **Services** with the same identifiers: `TagManager`, `AnalyticsAdmin`, `AnalyticsData`.

## Versions

`Code.gs` and `Setup.html` share one version number (`VERSION` and `SETUP_VERSION`). To see which version a sheet is running, open **1. Set up**: it's at the bottom of the window, and the window warns if the two files don't match. Each fill message and Fill Log row starts with it too.

When you change either file, raise the number in both and add an entry to [CHANGELOG.md](CHANGELOG.md). After updating the script in a sheet, paste **both** files, even if only one changed.

## Menu

- **1. Set up**: choose the GA4 property and GTM container. Choices are saved to this spreadsheet only; a copy made for another organization starts empty, so it can't be filled with the previous organization's data.
- **2. Fill everything**, **Fill GTM tabs only**, **Fill GA4 tabs only**.
- **Fill the tab I am on** and **Fill one tab**: refresh a single tab.

## How hand-typed notes are kept

- **GTM tab** is replaced on every run. The previous version is copied first to a dated tab, e.g. `GTM-2026-10-03` (once per day).
- **Every other tab** is matched row by row on a key (tag name, event name, audience ID, parameter name). Only the columns listed in that tab's function are written. Notes, recommendations and check boxes stay.
- Rows that no longer exist in GTM or GA4 are kept and listed in the run summary, not deleted.
- Columns on Events, Key Events and Custom Parameters are found by their heading, so extra columns can be added anywhere. Renaming a template heading stops that column being filled.
- The Events tab can have one header row (older copies) or three sections, Settings, Built-in events and Custom events, each with its own "S.No" header row (1.2.0 on). The built-in rows are never written.

## When the data was pulled

- Each tab has a "Last filled" line near the top with the dates it covers.
- The TOC tab has "Last filled" and "Data covers" columns for every tab.
- The **Fill Log** tab keeps the run history, newest at the top.

## Settings worth knowing

All at the top of `Code.gs`, section 1:

| Setting | Default | Example of when to change it |
|---|---|---|
| `TRAFFIC_DAYS` | 90 | A new site with little history: use 30. |
| `KEY_EVENT_DAYS` | 7 | Change the Key Events tab heading to match. |
| `MAX_EXAMPLES` | 5 | More sample values per parameter on Custom Parameters. |
| `MAX_EXAMPLE_LOOKUPS` | 200 | A GA360 property with many custom dimensions. One Data API report per dimension. |
| `TABS` | template tab names | A tab was renamed in the template. |
| `ECOMMERCE_EVENTS`, `EVENT_DEFAULTS`, `CONSENT_TYPES`, `BUILT_IN_CONSENT` | Google's lists as of December 2026 | Google adds or changes recommended parameters or consent behavior. |

## Privacy

Example values pulled from GA4 are checked before they are written: anything that looks like an email address (including `%40` in URLs) or a US phone number is replaced with `(email hidden)` or `(phone hidden)`.

## Limits

- Apps Script runs stop at 6 minutes. A large container plus a GA360 property with many custom dimensions can hit this; fill one tab at a time if so.
- Some GA4 settings need a higher role than Viewer. Those rows are left blank and named in the run summary.
- The Analytics Admin API is v1alpha, so Google can change it. If a GA4 setting stops filling, check the Admin API release notes first.
- GTM can't show what is inside the items array. The eCommerce item tables use GA4 data to check what actually arrived.
