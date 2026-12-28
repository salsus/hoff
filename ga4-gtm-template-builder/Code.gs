/**
 * GA4/GTM Configuration Template: auto-fill
 * Salsus Designs, LLC
 *
 * Fills the configuration template from three Google APIs. Everything is
 * READ-ONLY against GA4 and GTM; the only thing this script changes is this
 * spreadsheet.
 *
 *   Tag Manager API     -> GTM, Events, eCommerce, Consent, Custom Parameters
 *   Analytics Admin API -> TOC, GA4, Key Events, Audiences, Custom Parameters
 *                          (custom dimensions, custom metrics, calculated metrics)
 *   Analytics Data API  -> key event counts, hostnames, Unassigned traffic, item data
 *
 * HOW THIS FILE IS ORGANIZED
 *   1. Settings            names, lists and limits you may want to change
 *   2. Menu and Set Up     what the user clicks
 *   3. Run                 decides what to fill and in what order
 *   4. Reading GTM         turns a container into plain rows
 *   5. Reading GA4         calls the Admin and Data APIs
 *   6. Filling the tabs    one function per tab
 *   7. Sheet helpers       shared, careful ways to write to a tab
 *
 * HOW HAND-TYPED NOTES ARE PROTECTED
 *   - The GTM tab is replaced on each run. The previous version is first copied
 *     to a dated tab, e.g. "GTM-2026-10-03".
 *   - Every other tab is matched row by row (by tag name, event name, audience
 *     ID and so on). Only the columns listed in that tab's function are written.
 *     Notes, recommendations and checkboxes are left alone.
 *   - On the Events and Custom Parameters tabs, columns are found by their
 *     headings, so copies made before version 1.2.0 (one Events header, "Parameter
 *     Type (CD/CM)", "Data Source") and newer copies (three Events sections, "Type",
 *     "Sent From", "Value From") both fill. See EVENTS_LAYOUT and eventSections_.
 *
 * HOW TO SEE WHEN DATA WAS PULLED
 *   Each tab has a "Last filled" line near the top with the dates it covers. The
 *   TOC tab lists the same thing for every tab, and the Fill Log keeps the history.
 *
 * VERSION
 *   See VERSION in section 1. Code.gs and Setup.html share one version number,
 *   and CHANGELOG.md in GitHub (salsus/hoff, ga4-gtm-template-builder/) says
 *   what changed in each one.
 */


/* ==========================================================================
 * 1. SETTINGS
 * ======================================================================== */

/**
 * Version of the Template Builder. Setup.html has the same number in
 * SETUP_VERSION; the Set up window warns when the two don't match, e.g. when
 * a new Code.gs was pasted in but the old Setup.html was left behind.
 *
 * When you change either file, raise the number in BOTH files and add a line
 * to CHANGELOG.md:
 *   1.0.1 -> 1.0.2  a fix; the sheet fills the same, only more correctly
 *   1.0.1 -> 1.1.0  something new, e.g. a new menu item or a new column filled
 *   1.0.1 -> 2.0.0  a template copy has to change for it to keep working,
 *                   e.g. a tab or heading the script looks for was renamed
 * The version is shown in the Set up window and at the top of every fill
 * message and Fill Log row, so you can tell which code filled a sheet.
 */
const VERSION = '1.2.0';

/** Tab names. If you rename a tab in the template, change it here too. */
const TABS = {
  toc: 'TOC',
  ga4: 'GA4',
  keyEvents: 'Key Events',
  events: 'Events',
  params: 'Custom Parameters',
  ecommerce: 'eCommerce',
  audiences: 'Audiences',
  channels: 'Channel Groupings',
  gtm: 'GTM',
  consent: 'Consent',
  log: 'Fill Log'
};

/** Days of data for hostnames, Unassigned traffic and item parameters. */
const TRAFFIC_DAYS = 90;

/** Most example values shown for one parameter on the Custom Parameters tab. */
const MAX_EXAMPLES = 5;

/** Most parameters looked up for example values in one run (one GA4 report each). */
const MAX_EXAMPLE_LOOKUPS = 200;

/** Days of data for the Key Events tab. Its heading says 7, so change both. */
const KEY_EVENT_DAYS = 7;

/** An empty cell near the top of each tab, for the "Last filled" line. */
const STAMP_CELLS = {
  'GA4': 'A2', 'Key Events': 'A2', 'Events': 'A2', 'Custom Parameters': 'A2',
  'eCommerce': 'D1', 'Audiences': 'A2', 'Channel Groupings': 'A3', 'GTM': 'A3', 'Consent': 'C1'
};

/**
 * The template's column headings on the Events, Key Events and Custom Parameters
 * tabs. The script finds each column by its heading, so you can add your own
 * columns, such as Event Categorization, anywhere. Renaming one of these headings
 * stops it being filled.
 *
 * A list in place of one heading means any of those names, newest first. That is
 * how copies made before version 1.2.0 still fill: they say "Parameter Type (CD/CM)"
 * where newer copies say "Type", and they have no Sent From or Value From column.
 * A heading a copy doesn't have is simply not filled.
 *
 * The numbers the fill functions use are places in these lists, counted from 1.
 * Example: on the Events tab, 7 is Value From and 13 is GTM Tag Name, wherever
 * those columns are in the copy.
 */
const EVENTS_LAYOUT = [
  'S.No', '', ['Event Name', 'Setting Name'], 'Sent From', 'Parameter Key',
  'Parameter Value', 'Value From', ['Type', 'Parameter Type (CD/CM)'], 'Scope',
  'Configuration', 'Notes / Questions', 'GTM Trigger', 'GTM Tag Name',
  'URL to test event', 'QA findings'
];
/** Both tables on the Custom Parameters tab: the defaults (numbered 0) and the custom list. */
const PARAMS_LAYOUT = [
  'S.No', 'Parameter Key', 'Sent From', ['Parameter Value', 'Example values'],
  ['Value From', 'Data Source'], ['Type', 'Parameter Type (CD/CM)'], 'Scope',
  'Sent With (events)', 'GTM Tag Name', 'Notes'
];
const KEY_EVENTS_LAYOUT = ['S.No', '', 'Key Event Name', 'Key Events Over Last 7 Days',
  'Counting Method', 'Description / Notes', 'Action', 'GTM Trigger', 'GTM Tag Name'];

/** What each tab is called in the list on the TOC tab. */
const TOC_NAMES = {
  'GA4': 'Property Level Settings', 'Key Events': 'Key Event Tracking',
  'Events': 'Events Tracking', 'Custom Parameters': 'Custom Parameters',
  'eCommerce': 'eCommerce Tracking', 'Audiences': 'Audiences',
  'Channel Groupings': 'Channel Groupings', 'GTM': 'Google Tag Manager', 'Consent': 'Consent'
};

/** Older names for GA4 tab rows, so copies made before December 2026 still fill. */
const OLD_LABELS = {
  'Google Ads Linking': 'Google Ads links',
  'BigQuery': 'BigQuery links',
  'Display & Video 360': 'Display & Video 360 links',
  'Search Ads 360': 'Search Ads 360 links'
};

/** Most rows to list for hostnames and for Unassigned source / medium. */
const MAX_HOSTNAMES = 100;
const MAX_UNASSIGNED = 250;

/** A Google Sheets cell holds 50,000 characters. Longer HTML is cut here. */
const MAX_CELL_CHARS = 49000;

/** GTM tab columns: same names and order as the gtmexport tool (Oct 2025 on). */
const GTM_COLUMNS = [
  'tagName', 'tagType', 'eventName', 'eventParamKeys', 'eventParamValues',
  'templateKeys', 'templateValues', 'booleanKeys', 'booleanValues',
  'firingTriggerKeys', 'firingTriggerValues', 'blockingTriggerKeys',
  'blockingTriggerValues', 'tagPaused', 'html', 'consentSettings'
];

/** Triggers GTM provides itself. They have fixed IDs and are not in the export. */
const BUILT_IN_TRIGGERS = {
  '2147479553': ['Page View - All Pages', 'na~ PAGE_VIEW - gtm.js', 'PAGEVIEW'],
  '2147479572': ['Consent Initialization - All Pages', 'na~ gtm.init_consent', 'CONSENT_INIT'],
  '2147479573': ['Initialization - All Pages', 'na~ gtm.init', 'INIT']
};

/**
 * Parameters GA4 can already report on when they are sent with the EVENT.
 * The default list on the Custom Parameters tab is added to these at run time
 * (rows numbered 0 whose type starts with "default"), so new defaults can be
 * added on the tab without touching this script.
 *
 * Not here on purpose, because Google collects or recommends them but has no
 * dimension for them: video_current_time, video_duration, video_percent,
 * form_id, form_name, form_destination, form_submit_text, payment_type.
 * Source: Google's "Enhanced measurement events" help page and the Data API
 * dimension list, checked December 2026.
 */
const EVENT_DEFAULTS = [
  'achievement_id', 'affiliation', 'app_version', 'character', 'content_group',
  'content_id', 'content_type', 'coupon', 'creative_name', 'creative_slot',
  'currency', 'engagement_time_msec', 'file_extension', 'file_name',
  'firebase_screen_class', 'group_id', 'items', 'item_list_id',
  'item_list_name', 'language', 'level', 'link_classes', 'link_domain',
  'link_id', 'link_text', 'link_url', 'location_id', 'method', 'outbound',
  'page_location', 'page_referrer', 'page_title', 'percent_scrolled',
  'promotion_id', 'promotion_name', 'screen_resolution', 'search_term',
  'shipping', 'shipping_tier', 'tax', 'transaction_id', 'value',
  'video_provider', 'video_title', 'video_url', 'virtual_currency_name', 'visible'
];

/** Parameters GA4 can only report on from INSIDE the items array. */
const ITEM_ONLY_DEFAULTS = [
  'discount', 'index', 'item_brand', 'item_category', 'item_category2',
  'item_category3', 'item_category4', 'item_category5', 'item_id', 'item_name',
  'item_variant', 'price', 'quantity'
];

/** Settings for the Google tag. They are not data, so they are never listed. */
const TAG_SETTINGS = [
  'allow_google_signals', 'campaign_content', 'campaign_id', 'campaign_medium',
  'campaign_name', 'campaign_source', 'campaign_term', 'client_id',
  'cookie_domain', 'cookie_expires', 'cookie_flags', 'cookie_path',
  'cookie_prefix', 'cookie_update', 'debug_mode', 'first_party_collection',
  'ignore_referrer', 'send_page_view', 'server_container_url',
  'session_id', 'traffic_type', 'transport_url', 'user_data', 'user_id'
];

/**
 * Event-level parameters for each ecommerce event, for the grid on the
 * eCommerce tab. Source: Google's "Recommended events" reference, December 2026.
 * Google marks currency and value as needed for revenue to be right, so both
 * are treated as required where the event takes them.
 */
const ECOMMERCE_EVENTS = {
  add_payment_info: {required: ['currency', 'value', 'items'], optional: ['coupon', 'payment_type']},
  add_shipping_info: {required: ['currency', 'value', 'items'], optional: ['coupon', 'shipping_tier']},
  add_to_cart: {required: ['currency', 'value', 'items'], optional: []},
  add_to_wishlist: {required: ['currency', 'value', 'items'], optional: []},
  begin_checkout: {required: ['currency', 'value', 'items'], optional: ['coupon']},
  purchase: {
    required: ['currency', 'value', 'items', 'transaction_id'],
    optional: ['coupon', 'shipping', 'tax', 'customer_type']
  },
  // items is only needed for a partial refund.
  refund: {required: ['currency', 'value', 'transaction_id'], optional: ['items', 'coupon', 'shipping', 'tax']},
  remove_from_cart: {required: ['currency', 'value', 'items'], optional: []},
  select_item: {required: ['items'], optional: ['item_list_id', 'item_list_name']},
  select_promotion: {
    required: [],
    optional: ['items', 'promotion_id', 'promotion_name', 'creative_name', 'creative_slot']
  },
  view_cart: {required: ['currency', 'value', 'items'], optional: []},
  view_item: {required: ['currency', 'value', 'items'], optional: []},
  view_item_list: {required: ['items'], optional: ['currency', 'item_list_id', 'item_list_name']},
  view_promotion: {
    required: ['items'],
    optional: ['promotion_id', 'promotion_name', 'creative_name', 'creative_slot']
  }
};

/**
 * Used for events outside Google's ecommerce list that still send items, e.g.
 * add_to_bundle. Google sets no rules for these, so nothing is "required".
 */
const OTHER_ITEM_EVENT = {required: [], optional: ['currency', 'value', 'items']};

/** Item parameter -> the GA4 dimension that reports it. */
const ITEM_DIMENSIONS = {
  item_id: 'itemId', item_name: 'itemName', item_brand: 'itemBrand',
  item_category: 'itemCategory', item_category2: 'itemCategory2',
  item_category3: 'itemCategory3', item_category4: 'itemCategory4',
  item_category5: 'itemCategory5', item_variant: 'itemVariant',
  affiliation: 'itemAffiliation', location_id: 'itemLocationID',
  item_list_id: 'itemListId', item_list_name: 'itemListName', index: 'itemListPosition',
  promotion_id: 'itemPromotionId', promotion_name: 'itemPromotionName',
  creative_name: 'itemPromotionCreativeName', creative_slot: 'itemPromotionCreativeSlot'
};

/** Item parameters GA4 reports as an amount: in use if the amount is not 0. */
const ITEM_AMOUNTS = {price: 'itemRevenue', discount: 'itemDiscountAmount'};

/** The consent types Google's consent mode uses. */
const CONSENT_TYPES = [
  'ad_storage', 'ad_user_data', 'ad_personalization', 'analytics_storage',
  'functionality_storage', 'personalization_storage', 'security_storage'
];

/**
 * Tag types that check consent by themselves. The list of tags is from Google's
 * "Consent mode overview", December 2026. Google lists phone call conversions
 * (awcc) as not supported yet, so that type is left out. The consent types next to
 * each tag are the usual ones, because the API does not return them. The exact list
 * is in GTM, on the tag, under Advanced Settings > Consent Settings.
 */
const BUILT_IN_CONSENT = {
  googtag: 'analytics_storage, ad_storage, ad_user_data, ad_personalization',
  gaawe: 'analytics_storage, ad_storage, ad_user_data, ad_personalization',
  awct: 'ad_storage, ad_user_data, ad_personalization',
  sp: 'ad_storage, ad_user_data, ad_personalization',
  flc: 'ad_storage, ad_user_data, ad_personalization',
  fls: 'ad_storage, ad_user_data, ad_personalization',
  gclidw: 'ad_storage'
};

/** Consent tools, recognized by these words in tag names, code and triggers. */
const CONSENT_TOOLS = {
  'OneTrust': /onetrust|optanon/i,
  'Cookiebot': /cookiebot/i,
  'CookieScript': /cookie-?script/i,
  'CookieYes': /cookie-?yes/i,
  'Usercentrics': /usercentrics/i,
  'TrustArc': /trustarc|truste\b/i,
  'Osano': /osano/i,
  'Didomi': /didomi/i,
  'iubenda': /iubenda/i,
  'Termly': /termly/i
};

/** OneTrust's usual category names. A client can rename them, so check these. */
const ONETRUST_CATEGORIES = {
  C0001: 'Strictly necessary', C0002: 'Performance', C0003: 'Functional',
  C0004: 'Targeting', C0005: 'Social media'
};

/** Extra advice for tags that handle consent in a way GTM does not show. */
const CONSENT_HINTS = [
  [/clarity/i, 'Microsoft says Clarity follows Google consent mode by itself. ' +
    'Confirm in Preview, then record the decision.']
];

/** Wording for parameters that are sent but have no custom definition. */
const NOT_CONFIGURED = 'Not configured in UI, would only be available in BigQuery';
const NOT_REPORTABLE = "This can't be reported on today";
const NOT_SENT = 'Registered in GA4, but no active GTM tag sends it';
const ITEM_ONLY = 'Default only inside the items array; GTM sends it with the event';
const DUPLICATE = 'Also a default in GA4, so the custom one may not be needed';

/**
 * How a parameter is set up in GA4, in the words of the Type column (1.2.0 on).
 * Copies whose heading still says "Parameter Type (CD/CM)" keep the short codes
 * (CD, CM, "CD / default", "not registered"), so their wording doesn't change.
 */
const TYPE_WORDS = {
  CD: 'Custom dimension', CM: 'Custom metric', calculated: 'Calculated metric',
  defaultDimension: 'Default dimension', defaultMetric: 'Default metric',
  tagSetting: 'Tag setting', notRegistered: 'Not registered'
};

/** Older wording on the Custom Parameters default rows -> the Type words. */
const OLD_TYPES = {
  'default CD': 'Default dimension', 'default CM': 'Default metric',
  'collected, needs CD': 'Collected, needs custom dimension',
  'needs CD': 'Needs custom dimension'
};

/** GA4 defaults that are metrics, not dimensions, when sent with an event. */
const DEFAULT_METRICS = ['engagement_time_msec', 'value', 'shipping', 'tax'];

/**
 * What Sent From says on rows this script fills from GTM. Existing text in the
 * cell, e.g. "GTM and App" typed by hand, is kept. Version 1.3.0 will work out
 * App only, GTM and App and No known source from GA4's own data.
 */
const SENT_FROM_GTM = 'GTM only';


/* ==========================================================================
 * 2. MENU AND SET UP
 * ======================================================================== */

/** Adds the menu when the spreadsheet opens. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Config Template')
    .addItem('1. Set up (pick GA4 property and GTM container)', 'showSetup')
    .addSeparator()
    .addItem('2. Fill everything', 'fillEverything')
    .addItem('Fill GTM tabs only', 'fillGtmTabs')
    .addItem('Fill GA4 tabs only', 'fillGa4Tabs')
    .addSeparator()
    .addItem('Fill the tab I am on', 'fillThisTab')
    .addSubMenu(SpreadsheetApp.getUi().createMenu('Fill one tab')
      .addItem(TABS.ga4, 'fillGa4')
      .addItem(TABS.keyEvents, 'fillKeyEvents')
      .addItem(TABS.events, 'fillEvents')
      .addItem(TABS.params, 'fillParameters')
      .addItem(TABS.ecommerce, 'fillEcommerce')
      .addItem(TABS.audiences, 'fillAudiences')
      .addItem(TABS.channels, 'fillChannels')
      .addItem(TABS.gtm, 'fillGtm')
      .addItem(TABS.consent, 'fillConsent'))
    .addToUi();
}

/** Opens the Set Up window (Setup.html). */
function showSetup() {
  const html = HtmlService.createHtmlOutputFromFile('Setup')
    .setWidth(560).setHeight(560);
  SpreadsheetApp.getUi().showModalDialog(html, 'Set up this template');
}

/**
 * Called by Setup.html when it opens. Returns the saved choices plus the lists
 * for the dropdowns. A missing permission on one side does not block the other.
 */
function getSetupData() {
  const out = {
    version: VERSION, // compared with SETUP_VERSION in Setup.html
    saved: getConfig_(), properties: [], accounts: [], errors: []
  };
  try {
    out.properties = listAllPages_(
      options => AnalyticsAdmin.AccountSummaries.list(options), 'accountSummaries')
      .reduce((all, account) => all.concat((account.propertySummaries || []).map(p => ({
        accountId: account.account.split('/')[1],
        accountName: account.displayName,
        id: p.property.split('/')[1],
        name: p.displayName
      }))), []);
  } catch (e) {
    out.errors.push('GA4 properties could not be listed: ' + e.message);
  }
  try {
    out.accounts = listAllPages_(
      options => TagManager.Accounts.list(options), 'account', true)
      .map(a => ({path: a.path, name: a.name}));
  } catch (e) {
    out.errors.push('GTM accounts could not be listed: ' + e.message);
  }
  return out;
}

/** Called by Setup.html after a GTM account is picked. */
function getContainers(accountPath) {
  return listAllPages_(
    options => TagManager.Accounts.Containers.list(accountPath, options),
    'container', true)
    .map(c => ({path: c.path, name: c.name, publicId: c.publicId}));
}

/** Called by Setup.html on Save. */
function saveSetup(choices) {
  choices.spreadsheetId = SpreadsheetApp.getActive().getId();
  PropertiesService.getDocumentProperties()
    .setProperty('config', JSON.stringify(choices));
  return 'Saved.';
}

/**
 * Reads the saved choices. The spreadsheet ID is checked so a copy made for a
 * new client can never be filled with the previous client's data.
 */
function getConfig_() {
  const raw = PropertiesService.getDocumentProperties().getProperty('config');
  const config = raw ? JSON.parse(raw) : {};
  return config.spreadsheetId === SpreadsheetApp.getActive().getId() ? config : {};
}


/* ==========================================================================
 * 3. RUN
 * ======================================================================== */

function fillEverything() { runFromMenu_({gtm: true, ga4: true}); }
function fillGtmTabs() { runFromMenu_({gtm: true, ga4: false}); }
function fillGa4Tabs() { runFromMenu_({gtm: false, ga4: true}); }

// One tab at a time. Other tabs are not touched, apart from the TOC's "Last filled"
// columns and the Fill Log.
function fillGa4() { runFromMenu_({tab: TABS.ga4}); }
function fillKeyEvents() { runFromMenu_({tab: TABS.keyEvents}); }
function fillEvents() { runFromMenu_({tab: TABS.events}); }
function fillParameters() { runFromMenu_({tab: TABS.params}); }
function fillEcommerce() { runFromMenu_({tab: TABS.ecommerce}); }
function fillAudiences() { runFromMenu_({tab: TABS.audiences}); }
function fillChannels() { runFromMenu_({tab: TABS.channels}); }
function fillGtm() { runFromMenu_({tab: TABS.gtm}); }
function fillConsent() { runFromMenu_({tab: TABS.consent}); }

/** Fills whichever tab is open. Dated copies and your own tabs are refused. */
function fillThisTab() {
  const name = SpreadsheetApp.getActive().getActiveSheet().getName();
  if (STAMP_CELLS[name]) {
    runFromMenu_({tab: name});
    return;
  }
  SpreadsheetApp.getUi().alert('Config Template', '"' + name + '" is not filled by this script. ' +
    'Open one of these tabs first: ' + Object.keys(STAMP_CELLS).join(', ') + '.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}

function runFromMenu_(what) {
  const messages = run_(what, null);
  SpreadsheetApp.getUi().alert('Config Template', messages.join('\n'),
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/**
 * Called by Setup.html when a container export file is uploaded. Use this when
 * you have the JSON (GTM > Admin > Export Container) but no API access.
 * @param {string} text Contents of the exported JSON file.
 */
function fillFromExport(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new Error('That file is not valid JSON. Use GTM > Admin > Export Container.');
  }
  if (!parsed.containerVersion) {
    throw new Error('That JSON is not a GTM container export (no containerVersion in it).');
  }
  return run_({gtm: true, ga4: false}, parsed.containerVersion);
}

/**
 * Runs the fill. Each step is separate, so one failure (say, no access to one
 * GA4 setting) is reported and the rest still runs.
 *
 * @param {{gtm: (boolean|undefined), ga4: (boolean|undefined), tab: (string|undefined)}} what
 *     Either groups of tabs, or the name of one tab.
 * @param {?Object} uploaded a containerVersion from an export file, or null
 * @return {!Array<string>} what happened, one line per step
 */
function run_(what, uploaded) {
  const config = getConfig_();
  const messages = [];

  // Two runs at once would write over each other.
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(1000)) {
    return ['Another fill is already running in this spreadsheet. Try again when it ends.'];
  }

  try {
    // Returns true when the step worked.
    const step = (name, fn) => {
      try {
        const note = fn();
        if (note) messages.push(name + ': ' + note);
        return !/^skipped/.test(note || '');
      } catch (e) {
        console.error(name + ' failed: ' + (e.stack || e));
        messages.push('PROBLEM - ' + name + ': ' + e.message);
        return false;
      }
    };
    // wants('gtm', TABS.events): is this tab part of what was asked for?
    const wants = (group, tab) => what.tab ? what.tab === tab : !!what[group];
    const oneOf = tabs => !what.tab || tabs.indexOf(what.tab) !== -1;
    if (what.tab) messages.push('One tab only: ' + what.tab);

    // --- Load -------------------------------------------------------------
    // One tab loads only what it needs. Key Events uses GTM for its trigger and
    // tag columns, and still fills without it.
    const gtmTabs = [TABS.gtm, TABS.events, TABS.ecommerce, TABS.consent];
    const ga4Tabs = [TABS.ga4, TABS.keyEvents, TABS.audiences, TABS.channels, TABS.ecommerce];
    let gtm = null;
    let definitions = null;
    if (uploaded) {
      step('Reading the export', () => { gtm = readContainer_(uploaded); });
    } else if (config.containerPath) {
      if (oneOf(gtmTabs.concat(TABS.params, TABS.keyEvents))) {
        step('Reading GTM', () => {
          gtm = readContainer_(TagManager.Accounts.Containers.Versions.live(config.containerPath));
        });
      }
    } else if (what.gtm || gtmTabs.indexOf(what.tab) !== -1) {
      messages.push('GTM data skipped: no container picked yet. Use Set up.');
    }
    if (config.propertyId) {
      if (oneOf([TABS.events, TABS.ecommerce, TABS.params])) {
        step('Reading GA4 definitions', () => { definitions = readDefinitions_(config.propertyId); });
      }
    } else if (what.ga4 || ga4Tabs.indexOf(what.tab) !== -1) {
      messages.push('GA4 data skipped: no property picked yet. Use Set up.');
    }

    // --- Dates ------------------------------------------------------------
    // Worked out once, so every tab in this run covers the same days.
    const stamps = {};
    const stamp = (tab, source, text) => {
      stamps[tab] = stamps[tab] || {};
      stamps[tab][source] = text;
    };
    const version = gtm && (gtm.versionId ? 'GTM version ' + gtm.versionId : 'GTM container export');
    if (version) messages.push('Data from ' + version);
    let traffic = null;
    let week = null;
    // Custom Parameters needs the period too, for its example values.
    if (config.propertyId && (what.ga4 || ga4Tabs.indexOf(what.tab) !== -1 ||
        definitions && oneOf([TABS.params]))) {
      const zone = propertyTimeZone_(config.propertyId);
      traffic = period_(TRAFFIC_DAYS, zone);
      week = period_(KEY_EVENT_DAYS, zone);
    }

    // --- Fill -------------------------------------------------------------
    if (gtm) {
      if (wants('gtm', TABS.gtm) && step(TABS.gtm, () => fillGtm_(gtm))) {
        stamp(TABS.gtm, 'GTM', version);
      }
      if (wants('gtm', TABS.events) && step(TABS.events, () => fillEvents_(gtm, definitions))) {
        stamp(TABS.events, 'GTM', version);
      }
      // The eCommerce event names are kept in the tab, not in this script.
      if (wants('gtm', TABS.ecommerce) && step(TABS.ecommerce, () => fillEcommerce_(gtm))) {
        stamp(TABS.ecommerce, 'GTM', version);
      }
      if (wants('gtm', TABS.consent) && step(TABS.consent, () => fillConsent_(gtm))) {
        stamp(TABS.consent, 'GTM', version);
      }
    }
    if (config.propertyId) {
      const id = config.propertyId;
      const counts = {};
      if (wants('ga4', TABS.keyEvents) &&
          step(TABS.keyEvents, () => fillKeyEvents_(id, gtm, counts, week))) {
        stamp(TABS.keyEvents, 'GA4', 'Key event counts ' + week.text);
        if (gtm) stamp(TABS.keyEvents, 'GTM', version);
      }
      if (wants('ga4', TABS.audiences) && step(TABS.audiences, () => fillAudiences_(config, counts))) {
        stamp(TABS.audiences, 'GA4', 'Current GA4 audiences');
      }
      if (wants('ga4', TABS.ecommerce) &&
          step('Item parameters', () => fillItemParameters_(id, definitions, traffic))) {
        stamp(TABS.ecommerce, 'GA4', 'Item data ' + traffic.text);
      }
      if (wants('ga4', TABS.channels) && step(TABS.channels, () => fillChannels_(id, traffic))) {
        stamp(TABS.channels, 'GA4', 'Sessions ' + traffic.text);
      }
      if (wants('ga4', TABS.ga4)) {
        const filled = step(TABS.ga4, () => fillGa4Settings_(id, counts, week));
        step('GA4 admin links', () => fillAdminLinks_(config));
        const hosts = step('Host names', () => fillHostnames_(id, traffic));
        if (filled) {
          stamp(TABS.ga4, 'GA4', 'Current GA4 settings' + (hosts ? '. Host names ' + traffic.text : ''));
        }
      }
    }
    if ((gtm || definitions) && oneOf([TABS.params]) &&
        step(TABS.params, () => fillParameters_(gtm, definitions, config.propertyId, traffic))) {
      if (gtm) stamp(TABS.params, 'GTM', version);
      if (definitions) {
        stamp(TABS.params, 'GA4', 'Current GA4 custom definitions' +
          (traffic ? '. Example values ' + traffic.text : ''));
      }
    }
    if ((gtm || definitions) && !what.tab) step(TABS.toc, () => fillToc_(config, gtm));
    step('Last filled dates', () => writeStamps_(stamps));
    // The version goes first, so the alert and the Fill Log say which code ran.
    writeLog_(['Template Builder ' + VERSION].concat(messages));
  } finally {
    lock.releaseLock();
  }
  return ['Template Builder ' + VERSION].concat(messages.length ? messages : ['Nothing to fill.']);
}

/**
 * Writes when each tab was filled and which dates it covers, in two places: a line
 * at the top of the tab, and the "Last filled" and "Data covers" columns on the TOC.
 *
 * GTM and GA4 data are remembered separately. Example: "Fill GTM tabs only" updates
 * the eCommerce grid but not its item data, so the line becomes
 *   Last filled 2026-12-17 10:00. GTM version 423. Item data Sep 16 to
 *   Dec 14, 2026 (90 days), pulled 2026-12-15.
 */
function writeStamps_(stamps) {
  const names = Object.keys(stamps);
  if (!names.length) return '';
  const ss = SpreadsheetApp.getActive();
  const store = PropertiesService.getDocumentProperties();
  const key = 'stamps:' + ss.getId();
  const saved = JSON.parse(store.getProperty(key) || '{}');
  const today = formatDate_(new Date(), 'yyyy-MM-dd');
  const now = formatDate_(new Date(), 'yyyy-MM-dd HH:mm');

  const covers = {};
  names.forEach(name => {
    saved[name] = saved[name] || {};
    Object.keys(stamps[name]).forEach(source => {
      saved[name][source] = {day: today, text: stamps[name][source]};
    });
    covers[name] = ['GTM', 'GA4'].filter(source => saved[name][source]).map(source => {
      const part = saved[name][source];
      return part.text + (part.day === today ? '' : ', pulled ' + part.day);
    });

    // Only use the cell if it is empty or already holds this line.
    const cell = ss.getSheetByName(name).getRange(STAMP_CELLS[name]);
    const current = String(cell.getValues()[0][0]);
    if (current === '' || /^Last filled /.test(current)) {
      cell.setValue('Last filled ' + now + '. ' + covers[name].join('. ') + '.')
        .setWrapStrategy(SpreadsheetApp.WrapStrategy.OVERFLOW);
    }
  });
  store.setProperty(key, JSON.stringify(saved));

  // The TOC list. The two columns are added when a copy doesn't have them yet.
  const toc = getTab_(TABS.toc);
  const header = findRow_(toc, 2, 'Reference Sheet');
  const headings = toc.getRange(header, 4, 1, 2).getValues()[0].map(String);
  if (headings[0] === '' && headings[1] === '') {
    toc.getRange(header, 3).copyTo(toc.getRange(header, 4, 1, 2),
      SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    const listed = toc.getRange(header + 1, 2, 30, 1).getValues();
    const rows = Math.max(listed.findIndex(row => row[0] === ''), 1);
    toc.getRange(header + 1, 3, rows, 1).copyTo(toc.getRange(header + 1, 4, rows, 2),
      SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    toc.getRange(header, 4, 1, 2).setValues([['Last filled', 'Data covers']]);
    toc.setColumnWidth(4, 130);
    toc.setColumnWidth(5, 380);
  } else if (headings[0] !== 'Last filled' || headings[1] !== 'Data covers') {
    return 'TOC not updated, because columns D and E there are used for something else';
  }
  toc.getRange(header + 1, 2, Math.max(toc.getLastRow() - header, 1), 1).getValues()
    .forEach((row, i) => {
      const name = names.filter(n => TOC_NAMES[n] === String(row[0]).trim())[0];
      if (name) writeBlock_(toc, header + 1 + i, 4, [[now, covers[name].join('\n')]]);
    });
  return '';
}


/* ==========================================================================
 * 4. READING GTM
 * ======================================================================== */

/**
 * Turns a container version into simple lists the fill functions can use.
 * Works for both sources. The API says "matchRegex" where the export file says
 * "MATCH_REGEX", so every such word goes through upperSnake_().
 *
 * @param {!Object} version ContainerVersion from the API or an export file.
 * @return {{publicId: string, versionId: string, rows: !Array<!Array<string>>,
 *     events: !Array<!Object>, googleTags: !Array<!Object>,
 *     sharedSettings: !Object, params: !Object, templates: !Object,
 *     consent: !Array<!Object>}}
 */
function readContainer_(version) {
  const tags = version.tag || [];
  const triggers = {};
  (version.trigger || []).forEach(t => { triggers[t.triggerId] = describeTrigger_(t); });

  // Settings variables hold shared parameters, so look them up by name.
  const settingsVariables = {};
  (version.variable || []).forEach(v => {
    if (v.type === 'gtes' || v.type === 'gtcs') {
      settingsVariables['{{' + v.name + '}}'] = readParameters_(v.parameter);
    }
  });

  // Data Layer Variables, and the dataLayer key each one reads, so Value From can
  // say e.g. "{{dlv - form_name}} (dataLayer: formName)".
  const dataLayerKeys = {};
  (version.variable || []).forEach(v => {
    if (v.type !== 'v') return;
    const key = readParameters_(v.parameter).text.name;
    if (key) dataLayerKeys['{{' + v.name + '}}'] = key;
  });

  // Custom template tags show as cvt_280148_700. Keep their readable names.
  const templates = {};
  const templateConsent = {};
  (version.customTemplate || []).forEach(t => {
    const gallery = t.galleryReference && t.galleryReference.galleryTemplateId;
    ['cvt_' + t.containerId + '_' + t.templateId, gallery && 'cvt_' + gallery]
      .filter(Boolean).forEach(type => {
        templates[type] = t.name;
        templateConsent[type] = readTemplateConsent_(t.templateData);
      });
  });

  // Tag sequencing: which tags run another tag before (setup) or after (cleanup)
  // themselves. {'Clear DL': {before: [], after: ['GA4 - Purchase']}}
  const runsWith = Object.create(null);
  const addSequence = (list, when, tag) => (list || []).forEach(x => {
    runsWith[x.tagName] = runsWith[x.tagName] || {before: [], after: []};
    addOnce_(runsWith[x.tagName][when], tag.name + (tag.paused === true ? ' (paused)' : ''));
  });
  tags.forEach(tag => {
    addSequence(tag.setupTag, 'before', tag);
    addSequence(tag.teardownTag, 'after', tag);
  });

  const rows = [];
  const events = [];
  const googleTags = [];
  const params = {};
  const consent = [];
  tags.forEach(tag => {
    const p = readParameters_(tag.parameter);
    const firing = (tag.firingTriggerId || []).map(id => lookUpTrigger_(triggers, id));
    const blocking = (tag.blockingTriggerId || []).map(id => lookUpTrigger_(triggers, id));
    rows.push(buildGtmRow_(tag, p, firing, blocking));
    consent.push({
      tagName: tag.name,
      type: tag.type,
      templateName: templates[tag.type] || '',
      template: templateConsent[tag.type] || {read: [], write: []},
      paused: tag.paused === true,
      setting: describeConsent_(tag.consentSettings),
      html: p.text.html || '',
      firing: firing,
      blocking: blocking,
      runsWith: runsWith[tag.name] || {before: [], after: []}
    });

    // Only GA4 event tags and Google tags feed the other tabs.
    if (tag.type !== 'gaawe' && tag.type !== 'googtag') return;
    // A Google tag can use two variables: one for configuration settings and
    // one for event settings. An event tag uses only the second kind.
    const variables = [p.text.configSettingsVariable, p.text.eventSettingsVariable]
      .filter(Boolean);
    const all = variables.reduce((sum, name) => {
      const v = settingsVariables[name] || {table: [], user: []};
      return {table: addMissing_(sum.table, v.table), user: addMissing_(sum.user, v.user)};
    }, {table: p.table, user: p.user});

    const entry = {
      tagName: tag.name,
      paused: tag.paused === true,
      table: p.table, // only what is typed on this tag
      user: p.user,
      variables: variables,
      configVariable: p.text.configSettingsVariable || '',
      sent: all.table.map(x => x[0]), // typed on the tag or in a shared variable
      // "Send Ecommerce data" passes along whatever the dataLayer holds.
      usesDataLayer: p.booleans.sendEcommerceData === 'true',
      triggers: firing.map(t => t[0])
    };
    if (tag.type === 'gaawe') {
      entry.name = p.text.eventName || '';
      events.push(entry);
    } else {
      entry.tagId = p.text.tagId || '';
      googleTags.push(entry);
    }
    if (tag.paused === true) return;
    // Which event a parameter goes out with, for Sent With (events) on the Custom
    // Parameters tab. The Google tag's parameters go with every event.
    const sentWith = tag.type === 'gaawe' ? (p.text.eventName || '') : 'all events';
    all.table.forEach(x => addParameter_(params, x, 'EVENT', tag.name, sentWith));
    all.user.forEach(x => addParameter_(params, x, 'USER', tag.name, sentWith));
    // Parameters that come from a settings variable say so, in the same words as
    // the Config rows on the Events tab, e.g. "Shared settings: {{GCS - Link Clicks}}".
    variables.forEach(name => {
      const v = settingsVariables[name];
      if (!v) return;
      v.table.concat(v.user).forEach(x => addOnce_(params[x[0]].shared, 'Shared settings: ' + name));
    });
  });

  return {
    publicId: (version.container && version.container.publicId) || '',
    versionId: version.containerVersionId || '',
    rows: rows,
    events: events,
    googleTags: googleTags,
    sharedSettings: settingsVariables,
    dataLayerKeys: dataLayerKeys,
    params: params,
    templates: templates,
    consent: consent
  };
}

/** Adds pairs whose name is not there yet. A value on the tag itself wins. */
function addMissing_(pairs, more) {
  const names = pairs.map(x => x[0]);
  return pairs.concat(more.filter(x => names.indexOf(x[0]) === -1));
}

/** Remembers which tags send a parameter, with which events, and with what values. */
function addParameter_(params, pair, scope, tagName, eventName) {
  const key = pair[0];
  if (!Object.prototype.hasOwnProperty.call(params, key)) {
    params[key] = {scopes: [], values: [], tags: [], shared: [], events: []};
  }
  addOnce_(params[key].scopes, scope);
  addOnce_(params[key].values, pair[1]);
  addOnce_(params[key].tags, tagName);
  if (eventName) addOnce_(params[key].events, eventName);
}

/**
 * Sorts a tag's parameter list into the groups the export tool uses.
 *   text      single values, e.g. eventName, measurementIdOverride
 *   booleans  check boxes, e.g. sendEcommerceData
 *   table     event parameters, as [name, value] pairs
 *   user      user properties, as [name, value] pairs
 */
function readParameters_(parameters) {
  const out = {text: {}, booleans: {}, table: [], user: []};
  (parameters || []).forEach(p => {
    const type = upperSnake_(p.type);
    if (type === 'BOOLEAN') {
      out.booleans[p.key] = String(p.value);
    } else if (type === 'LIST') {
      const pairs = (p.list || []).map(readPair_).filter(x => x[0]);
      if (p.key === 'userProperties') {
        out.user = out.user.concat(pairs);
      } else if (['eventSettingsTable', 'configSettingsTable', 'eventParameters',
          'fieldsToSet'].indexOf(p.key) !== -1) {
        out.table = out.table.concat(pairs);
      }
      // Other lists (e.g. Meta or TikTok object properties) are left out, as in
      // the export tool.
    } else if (type !== 'MAP' && p.value !== undefined) {
      out.text[p.key] = String(p.value);
    }
  });
  return out;
}

/** Reads one table row. GTM has used three sets of column names over the years. */
function readPair_(item) {
  const cell = {};
  (item.map || []).forEach(m => { cell[m.key] = m.value === undefined ? '' : String(m.value); });
  const key = cell.parameter || cell.name || cell.fieldName || '';
  const value = [cell.parameterValue, cell.value].find(v => v !== undefined);
  return [key, value === undefined ? '' : value];
}

/** Builds one GTM tab row, in GTM_COLUMNS order. */
function buildGtmRow_(tag, p, firing, blocking) {
  // trackType becomes part of the tag type (ua_TRACK_PAGEVIEW); html has its
  // own column.
  const textKeys = Object.keys(p.text).filter(k => k !== 'html' && k !== 'trackType');
  const booleanKeys = Object.keys(p.booleans);
  // User properties get "up:" in front so they are not mistaken for parameters.
  const pairs = p.table.concat(p.user.map(x => ['up:' + x[0], x[1]]));
  const type = tag.type + (p.text.trackType ? '_' + p.text.trackType : '');
  return [
    tag.name,
    type,
    tag.type === 'gaawe' ? (p.text.eventName || '') : '',
    pairs.map(x => x[0]).join('\n'),
    pairs.map(x => x[1]).join('\n'),
    textKeys.join('\n'),
    textKeys.map(k => p.text[k]).join('\n'),
    booleanKeys.join('\n'),
    booleanKeys.map(k => p.booleans[k]).join('\n'),
    firing.map(t => t[0]).join('\n') || 'na',
    firing.map(t => t[1]).join('\n') || 'na',
    blocking.map(t => t[0]).join('\n') || 'na',
    blocking.map(t => t[1]).join('\n') || 'na',
    tag.paused === true ? '1' : '',
    // One line, so a 200-line script does not make a 200-line row.
    (p.text.html || '').replace(/\s+/g, ' ').trim(),
    describeConsent_(tag.consentSettings)
  ];
}

/** Finds a trigger by ID, including the ones GTM provides itself. */
function lookUpTrigger_(triggers, id) {
  return triggers[id] || BUILT_IN_TRIGGERS[id] || ['(unknown trigger ' + id + ')', 'na'];
}

/**
 * Describes a trigger as [name, conditions, type]. The conditions use the export
 * tool's wording:
 *   {{Page Path}} [CONTAINS]= '/donate' {&&} {{Click Text}} [EQUALS]= 'Give'
 *   na~ WINDOW_LOADED      (a trigger with no conditions)
 * Custom event names are wrapped in #, e.g. '#purchase#', as the tool does.
 */
function describeTrigger_(trigger) {
  const conditions = (trigger.customEventFilter || []).map(c => describeCondition_(c, true))
    .concat((trigger.filter || []).map(c => describeCondition_(c, false)));
  const type = upperSnake_(trigger.type);
  return [trigger.name, conditions.length ? conditions.join(' {&&} ') : 'na~ ' + type, type];
}

/** Describes one condition. A "!" in front of the operator means "does not". */
function describeCondition_(condition, isEventName) {
  const p = {};
  (condition.parameter || []).forEach(x => { p[x.key] = x.value; });
  const operator = (String(p.negate) === 'true' ? '!' : '') + upperSnake_(condition.type);
  const value = p.arg1 === undefined ? '' : p.arg1;
  return p.arg0 + ' [' + operator + "]= '" + (isEventName ? '#' + value + '#' : value) + "'";
}

/** Describes a tag's additional consent checks. */
function describeConsent_(settings) {
  const status = settings ? upperSnake_(settings.consentStatus) : '';
  if (status === 'NOT_NEEDED') return 'no_additional_consent';
  if (status === 'NEEDED') {
    const list = (settings.consentType && settings.consentType.list) || [];
    return 'additional_consent: ' + list.map(x => x.value).join(', ');
  }
  return 'not set';
}

/**
 * Reads which consent types a custom template may look at (read) or change
 * (write). Templates must declare this in their permissions, so it can be read
 * without running them. Returns empty lists when there is nothing to find.
 */
function readTemplateConsent_(templateData) {
  const out = {read: [], write: []};
  const section = /___WEB_PERMISSIONS___\s*([\s\S]*?)(?=\n___[A-Z_]+___|$)/.exec(templateData || '');
  if (!section) return out;
  let permissions;
  try {
    permissions = JSON.parse(section[1]);
  } catch (e) {
    return out;
  }
  permissions.forEach(x => {
    const instance = x.instance || {};
    if (!instance.key || instance.key.publicId !== 'access_consent') return;
    (instance.param || []).filter(p => p.key === 'consentTypes').forEach(p => {
      ((p.value && p.value.listItem) || []).forEach(item => {
        const row = {};
        (item.mapKey || []).forEach((k, i) => {
          const v = item.mapValue[i] || {};
          row[k.string] = v.string !== undefined ? v.string : v.boolean;
        });
        if (row.read) addOnce_(out.read, row.consentType);
        if (row.write) addOnce_(out.write, row.consentType);
      });
    });
  });
  return out;
}

/** matchRegex -> MATCH_REGEX. Leaves MATCH_REGEX as it is. */
function upperSnake_(text) {
  return String(text || '').replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
}


/* ==========================================================================
 * 5. READING GA4
 * ======================================================================== */

/**
 * Custom dimensions and metrics, grouped by parameter name. One parameter can
 * be registered more than once, e.g. at event scope and at user scope.
 * @return {!Object<string, !Array<{kind: string, scope: string}>>}
 */
function readDefinitions_(propertyId) {
  const parent = 'properties/' + propertyId;
  const out = {};
  const add = kind => d => {
    if (!Object.prototype.hasOwnProperty.call(out, d.parameterName)) out[d.parameterName] = [];
    out[d.parameterName].push({kind: kind, scope: d.scope});
  };
  listAllPages_(o => AnalyticsAdmin.Properties.CustomDimensions.list(parent, o),
    'customDimensions').forEach(add('CD'));
  listAllPages_(o => AnalyticsAdmin.Properties.CustomMetrics.list(parent, o),
    'customMetrics').forEach(add('CM'));
  return out;
}

/**
 * Runs one GA4 report with one metric, largest first.
 * Returns rows such as ['purchase', 1989]: the dimensions, then the number.
 * The period comes from period_().
 */
function runReport_(propertyId, dimensions, metric, period, limit, filter) {
  const request = {
    metrics: [{name: metric}],
    dateRanges: [{startDate: period.start, endDate: period.end}],
    limit: limit
  };
  // No dimensions means one row: the total for the whole property.
  if (dimensions.length) {
    request.dimensions = dimensions.map(name => ({name: name}));
    request.orderBys = [{metric: {metricName: metric}, desc: true}];
  }
  if (filter) request.dimensionFilter = filter;
  const response = AnalyticsData.Properties.runReport(request, 'properties/' + propertyId);
  return (response.rows || []).map(row =>
    (row.dimensionValues || []).map(v => v.value).concat(Number(row.metricValues[0].value)));
}

/** The property's own time zone. GA4 uses it to decide when a day starts. */
function propertyTimeZone_(propertyId) {
  try {
    return AnalyticsAdmin.Properties.get('properties/' + propertyId).timeZone;
  } catch (e) {
    console.warn('Time zone: ' + e.message);
    return SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  }
}

/**
 * The last so many full days, ending yesterday in the property's time zone.
 * Example: period_(7, 'America/Los_Angeles') on December 17, 2026 gives
 *   {start: '2026-12-10', end: '2026-12-16', text: 'Dec 10 to Dec 16, 2026 (7 days)'}
 */
function period_(days, timeZone) {
  const parts = Utilities.formatDate(new Date(), timeZone, 'yyyy-MM-dd').split('-').map(Number);
  // Counting in UTC keeps daylight saving changes from shifting a day.
  const dayBefore = n => new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] - n));
  const start = dayBefore(days);
  const end = dayBefore(1);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const short = d => MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
  const startYear = start.getUTCFullYear() === end.getUTCFullYear() ? '' : ', ' + start.getUTCFullYear();
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
    text: short(start) + startYear + ' to ' + short(end) + ', ' + end.getUTCFullYear() +
      ' (' + days + ' days)'
  };
}

/** Key events, and how many of each there were in the period. */
function readKeyEvents_(propertyId, period) {
  const keyEvents = listAllPages_(
    o => AnalyticsAdmin.Properties.KeyEvents.list('properties/' + propertyId, o), 'keyEvents');
  const totals = Object.create(null);
  runReport_(propertyId, ['eventName'], 'keyEvents', period, 1000)
    .forEach(row => { totals[row[0]] = row[1]; });
  return {keyEvents: keyEvents, totals: totals};
}

/**
 * Calls a list method until there are no more pages.
 * @param {function(!Object): !Object} call Makes one request with the options.
 * @param {string} field Where the items are in the response.
 * @param {boolean=} noPageSize True for Tag Manager, which has no page size.
 */
function listAllPages_(call, field, noPageSize) {
  const options = noPageSize ? {} : {pageSize: 200};
  let items = [];
  do {
    const response = call(options) || {};
    items = items.concat(response[field] || []);
    options.pageToken = response.nextPageToken;
  } while (options.pageToken);
  return items;
}


/* ==========================================================================
 * 6. FILLING THE TABS
 * ======================================================================== */

/** TOC: the identifiers block, plus the organization name at the top. */
function fillToc_(config, gtm) {
  const sheet = getTab_(TABS.toc);
  const values = {
    'Account ID': config.accountId,
    'GTM Container': (gtm && gtm.publicId) || config.containerPublicId,
    'Property': config.propertyId && config.propertyName + ' (' + config.propertyId + ')',
    'Date': formatDate_(new Date(), 'MMMM d, yyyy')
  };
  if (config.propertyId) {
    const streams = listAllPages_(
      o => AnalyticsAdmin.Properties.DataStreams.list('properties/' + config.propertyId, o),
      'dataStreams');
    // App streams have no measurement ID, so they show their Firebase app ID.
    values['Measurement ID'] = streams.map(s =>
      (s.webStreamData && s.webStreamData.measurementId) ||
      (s.androidAppStreamData && s.androidAppStreamData.firebaseAppId) ||
      (s.iosAppStreamData && s.iosAppStreamData.firebaseAppId) || '').join('\n');
    values['Stream'] = streams.map(s => s.displayName).join('\n');
  }
  // Organization name from Set up. Copies set up before the switch from "client"
  // to "organization" saved it as clientName, so that still works too.
  const orgName = config.orgName || config.clientName;
  if (orgName) sheet.getRange('A1').setValue(safe_(orgName));
  const labels = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues();
  labels.forEach((row, i) => {
    const value = values[String(row[0]).trim()];
    if (value) sheet.getRange(i + 1, 2).setValue(safe_(value));
  });
  return '';
}

/**
 * GA4: the Details column (D). Rows are found by their label in column C, so
 * they can be moved. Settings Google does not offer in the API are not touched.
 */
function fillGa4Settings_(propertyId, counts, period) {
  const sheet = getTab_(TABS.ga4);
  const parent = 'properties/' + propertyId;
  const api = AnalyticsAdmin.Properties;
  const failed = [];
  const details = {};

  // Each setting is its own request, and some need a higher GA4 role. One
  // refusal should leave one blank row, not an empty tab.
  const look = (label, fn) => {
    try {
      details[label] = fn();
    } catch (e) {
      console.warn(label + ': ' + e.message);
      failed.push(label);
    }
  };
  const list = (collection, field) => listAllPages_(o => api[collection].list(parent, o), field);
  const onOff = value => value === true ? 'On' : 'Off';

  look('Google Ads links', () => list('GoogleAdsLinks', 'googleAdsLinks')
    .map(l => l.customerId + (l.canManageClients ? ' (manager account)' : ''))
    .join('\n') || 'Not linked');
  look('BigQuery links', () => list('BigQueryLinks', 'bigqueryLinks')
    .map(l => l.project + ': ' + ([
      l.dailyExportEnabled && 'daily', l.streamingExportEnabled && 'streaming',
      l.freshDailyExportEnabled && 'fresh daily'
    ].filter(Boolean).join(', ') || 'no export turned on') +
      (l.datasetLocation ? ' (' + l.datasetLocation + ')' : ''))
    .join('\n') || 'Not linked');
  look('Display & Video 360 links', () => list('DisplayVideo360AdvertiserLinks',
    'displayVideo360AdvertiserLinks')
    .map(l => l.advertiserDisplayName + ' (' + l.advertiserId + ')').join('\n') || 'Not linked');
  look('Search Ads 360 links', () => list('SearchAds360Links', 'searchAds360Links')
    .map(l => l.advertiserDisplayName + ' (' + l.advertiserId + ')').join('\n') || 'Not linked');
  look('AdSense links', () => list('AdSenseLinks', 'adsenseLinks')
    .map(l => l.adClientCode).join('\n') || 'Not linked');
  look('Firebase links', () => list('FirebaseLinks', 'firebaseLinks')
    .map(l => l.project).join('\n') || 'Not linked');
  look('Google Signals', () => {
    const state = api.getGoogleSignalsSettings(parent + '/googleSignalsSettings').state;
    return state === 'GOOGLE_SIGNALS_ENABLED' ? 'On' : 'Off';
  });
  look('User Collected Data', () => {
    const s = api.getUserProvidedDataSettings(parent + '/userProvidedDataSettings');
    return 'User-provided data collection: ' + onOff(s.userProvidedDataCollectionEnabled) +
      '\nAutomatic detection: ' + onOff(s.automaticallyDetectedDataCollectionEnabled);
  });
  look('Data Retention', () => {
    const s = api.getDataRetentionSettings(parent + '/dataRetentionSettings');
    return 'Event data: ' + readable_(s.eventDataRetention) +
      (s.userDataRetention ? '\nUser data: ' + readable_(s.userDataRetention) : '') +
      '\nReset on new activity: ' + onOff(s.resetUserDataOnNewActivity);
  });
  look('Reporting Identity', () => readable_(
    api.getReportingIdentitySettings(parent + '/reportingIdentitySettings').reportingIdentity));
  look('Attribution Settings', () => {
    const s = api.getAttributionSettings(parent + '/attributionSettings');
    const days = text => (/(\d+)_DAYS?$/.exec(text || '') || [])[1] || '?';
    return 'Model: ' + readable_(s.reportingAttributionModel) +
      '\nAcquisition lookback: ' + days(s.acquisitionConversionEventLookbackWindow) + ' days' +
      '\nOther key events lookback: ' + days(s.otherConversionEventLookbackWindow) + ' days';
  });
  look('Property Details', () => {
    const p = api.get(parent);
    return 'Time zone: ' + p.timeZone + '\nCurrency: ' + p.currencyCode +
      '\nTier: ' + (p.serviceLevel === 'GOOGLE_ANALYTICS_360' ? 'GA360' : 'Standard');
  });
  look('Enhanced Measurement', () => list('DataStreams', 'dataStreams')
    .filter(s => s.webStreamData)
    .map(s => {
      const m = api.DataStreams.getEnhancedMeasurementSettings(
        s.name + '/enhancedMeasurementSettings');
      if (!m.streamEnabled) return s.displayName + ': Off';
      const on = [
        ['scrollsEnabled', 'scrolls'], ['outboundClicksEnabled', 'outbound clicks'],
        ['siteSearchEnabled', 'site search'], ['videoEngagementEnabled', 'video'],
        ['fileDownloadsEnabled', 'file downloads'], ['pageChangesEnabled', 'page changes'],
        ['formInteractionsEnabled', 'form interactions']
      ].filter(x => m[x[0]] === true).map(x => x[1]);
      return s.displayName + ': ' + (on.join(', ') || 'page views only');
    }).join('\n') || 'No web stream');
  // Already counted when those tabs were filled in the same run.
  if (counts.keyEvents === undefined) {
    look('Key Events', () => {
      const found = readKeyEvents_(propertyId, period);
      counts.zeroKeyEvents = found.keyEvents.filter(k => !found.totals[k.eventName]).length;
      counts.keyEvents = found.keyEvents.length;
    });
  }
  if (counts.audiences === undefined) {
    look('Audiences', () => { counts.audiences = list('Audiences', 'audiences').length; });
  }
  if (counts.keyEvents !== undefined) {
    details['Key Events'] = counts.keyEvents + ' configured' +
      (counts.zeroKeyEvents ? '; ' + counts.zeroKeyEvents + ' had none ' + period.text : '');
  }
  if (counts.audiences !== undefined) details['Audiences'] = counts.audiences + ' configured';

  const labels = sheet.getRange(1, 3, sheet.getLastRow(), 1).getValues();
  labels.forEach((row, i) => {
    const text = String(row[0]).trim();
    const label = OLD_LABELS[text] || text;
    if (details[label] !== undefined) {
      sheet.getRange(i + 1, 4).setValue(safe_(details[label]));
    }
  });
  return failed.length ? 'filled, but could not read: ' + failed.join(', ') : 'filled';
}

/**
 * GA4: points the Admin UI links (column F) at this client's property. In the
 * template they hold stand-ins for the real IDs:
 *   .../#/aAAAApPPPP/admin/streams/table/DDDD
 * AAAA is the account ID, PPPP the property ID and DDDD the stream ID.
 * Only the web address changes; the text and formatting stay the same.
 */
function fillAdminLinks_(config) {
  const sheet = getTab_(TABS.ga4);
  const streams = listAllPages_(
    o => AnalyticsAdmin.Properties.DataStreams.list('properties/' + config.propertyId, o),
    'dataStreams');
  // The stream links are about the website, so use the first web stream.
  const web = streams.filter(s => s.webStreamData)[0] || streams[0];
  const streamId = web ? web.name.split('/').pop() : '';
  const range = sheet.getRange(1, 6, sheet.getLastRow(), 1);
  let changed = 0;

  range.getRichTextValues().forEach((row, i) => {
    const cell = row[0];
    if (!cell) return;
    // One cell can hold several links, so each stretch of text is checked.
    const fixes = cell.getRuns().map(run => {
      const url = run.getLinkUrl();
      if (!url || !/\/aA+pP+\//.test(url)) return null; // no stand-ins, or already done
      const fixed = url
        .replace(/\/aA+pP+\//, '/a' + config.accountId + 'p' + config.propertyId + '/')
        // With no stream to point at, open the list of streams.
        .replace(/\/table\/D+$/, streamId ? '/table/' + streamId : '');
      return [run.getStartIndex(), run.getEndIndex(), fixed];
    }).filter(Boolean);
    if (!fixes.length) return;
    const builder = cell.copy();
    fixes.forEach(f => builder.setLinkUrl(f[0], f[1], f[2]));
    sheet.getRange(i + 1, 6).setRichTextValue(builder.build());
    changed++;
  });
  return changed ? changed + ' now open this property' : '';
}

/** GA4: the Host names table on the right, columns K and L. */
function fillHostnames_(propertyId, period) {
  const sheet = getTab_(TABS.ga4);
  const header = findRow_(sheet, 11, 'Hostname');
  const rows = runReport_(propertyId, ['hostName'], 'activeUsers', period, MAX_HOSTNAMES);
  const last = sheet.getLastRow();
  if (last > header) sheet.getRange(header + 1, 11, last - header, 2).clearContent();
  writeBlock_(sheet, header + 1, 11, rows);
  sheet.getRange(header, 12).setNote('Active users, ' + period.text +
    '. Filled ' + formatDate_(new Date(), 'yyyy-MM-dd') + '.');
  return rows.length + ' listed, ' + period.text;
}

/**
 * Key Events. Matched on the event name (column C).
 * Writes: name, 7-day count, counting method, GTM trigger, GTM tag.
 * Keeps:  check box, Description / Notes, Action.
 */
function fillKeyEvents_(propertyId, gtm, counts, period) {
  const sheet = getTab_(TABS.keyEvents);
  const found = readKeyEvents_(propertyId, period);
  const totals = found.totals;

  const items = found.keyEvents.map(k => {
    const tags = gtm ? gtm.events.filter(e => e.name === k.eventName && !e.paused) : null;
    const triggers = [];
    (tags || []).forEach(e => e.triggers.forEach(t => addOnce_(triggers, t)));
    return {
      key: k.eventName,
      values: {
        3: k.eventName,
        4: totals[k.eventName] || 0,
        5: k.countingMethod === 'ONCE_PER_SESSION' ? 'Once per session' : 'Once per event',
        8: tags ? triggers.join('\n') : undefined,
        9: tags ? tags.map(e => e.tagName).join('\n') : undefined
      }
    };
  }).sort((a, b) => b.values[4] - a.values[4]);

  counts.keyEvents = items.length;
  counts.zeroKeyEvents = items.filter(i => i.values[4] === 0).length;

  const header = findRow_(sheet, 1, 'S.No');
  const layout = {row: header, names: KEY_EVENTS_LAYOUT};
  const nameColumn = columnsByHeading_(sheet, header, KEY_EVENTS_LAYOUT)[3] || 3;
  archive_(sheet, header + 1, nameColumn, row => isPlaceholder_(row[nameColumn]));
  return mergeRows_(sheet, {
    first: header + 1, last: sheet.getLastRow(), width: 9, layout: layout,
    keyColumn: 3, items: items,
    isSample: row => isPlaceholder_(row[3]), sampleColumns: [3, 4, 5, 6],
    goneLabel: 'no longer key events in GA4'
  }) + '; counts for ' + period.text;
}

/**
 * Events. Matched on the tag name (GTM Tag Name column). Two kinds of rows:
 *   "Config" rows: each Google tag, then each shared settings variable. These
 *     hold what is sent with every event, listed once.
 *   One numbered row per active GA4 event tag, with only its own parameters. A
 *     last line points to the shared settings, e.g. "Event Settings: {{GES}}".
 *
 * Where those rows go depends on the copy (see eventSections_):
 *   1.2.0 layout  Config rows in the Settings section, event rows in the Custom
 *                 events section. The Built-in events section is never touched.
 *   older layout  Config rows at the top, event rows under them, both above the
 *                 first "Built-in" row.
 *
 * Writes: event, Sent From, parameters, values or Value From, type, scope,
 *         trigger, tag name. Configuration is written on Config rows only.
 * Keeps:  check box, Parameter Value (in copies with Value From), Configuration
 *         you rewrote, Notes / Questions, URL, QA findings.
 */
function fillEvents_(gtm, definitions) {
  const sheet = getTab_(TABS.events);
  const known = standardParams_();
  const active = gtm.events.filter(e => !e.paused);
  let sections = eventSections_(sheet);

  // Columns D to I, one line per parameter, so the lines match up across cells.
  // style says what this copy's header row has (see headerStyle_).
  const describe = (entry, showVariables, style) => {
    const lines = entry.table
      .map(x => [x[0], x[1]].concat(describeType_(x[0], 'EVENT', definitions, known, style.words)))
      .concat(entry.user.map(x => [x[0] + ' (user property)', x[1]]
        .concat(describeType_(x[0], 'USER', definitions, known, style.words))));
    if (showVariables) {
      // Same wording as the Config rows and the Custom Parameters tab. The true
      // at the end marks the line as a shared settings variable for Value From.
      entry.variables.forEach(v => lines.push([
        (entry.isGoogleTag && v === entry.configVariable ? 'Config Settings: ' : 'Event Settings: ') + v,
        v, 'see Config rows', '-', true]));
    }
    const column = n => lines.map(l => l[n]).join('\n');
    const out = {
      5: column(0),
      // Without GA4 access the type is unknown, so what is there stays.
      8: definitions ? column(2) : undefined,
      9: definitions ? column(3) : undefined
    };
    if (style.valueFrom) {
      // 1.2.0 layout: where each value comes from goes in Value From, and
      // Parameter Value is left for the example values you type in.
      out[7] = lines.map(l => valueFrom_(l[1], gtm.dataLayerKeys, l[4])).join('\n');
    } else {
      out[6] = column(1);
    }
    return out;
  };
  // Sent From: filled when blank, kept when you typed something else in.
  const sentFrom = current => current.trim() ? current : SENT_FROM_GTM;

  // --- Config rows ---
  const settingsStyle = headerStyle_(sheet, sections.settingsHeader);
  const tags = gtm.googleTags.filter(t => !t.paused);
  // Your own wording is kept, e.g. "Shared settings: link clicks", as long as it
  // starts the same way. So is a Configuration note you rewrote.
  const keepIfStarts = (start, value) => current =>
    current.indexOf(start) === 0 ? current : value;
  const ourConfiguration = /^(GTM variable, not a tag\. Used by \d+ of \d+|Sends to: )/;
  const keepConfiguration = value => current =>
    current === '' || ourConfiguration.test(current) ? value : current;
  const config = tags.map(t => ({
    key: t.tagName,
    values: Object.assign(describe(Object.assign({isGoogleTag: true}, t), true, settingsStyle), {
      1: 'Config', 3: keepIfStarts('All events', 'All events (Google tag)'), 4: sentFrom,
      10: keepConfiguration('Sends to: ' + t.tagId), 12: t.triggers.join('\n'), 13: t.tagName
    })
  }));
  const onGoogleTag = v => tags.some(t => t.variables.indexOf(v) !== -1);
  const used = [];
  tags.concat(active).forEach(t => t.variables.forEach(v => addOnce_(used, v)));
  used.filter(v => gtm.sharedSettings[v]).forEach(v => {
    const users = active.filter(e => e.variables.indexOf(v) !== -1);
    const others = active.filter(e => e.variables.indexOf(v) === -1).map(e => e.tagName);
    config.push({
      key: v,
      values: Object.assign(describe(gtm.sharedSettings[v], false, settingsStyle), {
        1: 'Config', 3: keepIfStarts('Shared settings', 'Shared settings'), 4: sentFrom,
        // When only a few tags skip the shared settings it is often an oversight,
        // so name them.
        10: keepConfiguration(users.length || !onGoogleTag(v)
          ? 'GTM variable, not a tag. Used by ' + users.length + ' of ' + active.length +
            ' active GA4 event tags' +
            (others.length && others.length < users.length ? '.\nNot used by: ' + shortList_(others) : '') + '.'
          : 'GTM variable, not a tag. Used by 0 of ' + active.length + ' active GA4 event tags. ' +
            'Only the Google tag uses it, so these values go out with every event sent after it.'),
        13: v
      })
    });
  });
  if (config.length) {
    mergeRows_(sheet, {
      first: sections.settingsHeader + 1, last: sections.settingsLast, width: 15,
      layout: {row: sections.settingsHeader, names: EVENTS_LAYOUT},
      keyColumn: 13, items: config, insertAtTop: true
    });
    // New Config rows push everything below them down, so look again.
    sections = eventSections_(sheet);
  }

  // --- Event rows ---
  const eventsStyle = headerStyle_(sheet, sections.eventsHeader);
  const items = active.map(e => ({
    key: e.tagName,
    values: Object.assign(describe(e, true, eventsStyle), {
      3: e.name, 4: sentFrom, 12: e.triggers.join('\n'), 13: e.tagName
    })
  })).sort((a, b) => a.values[3].localeCompare(b.values[3]));
  const note = mergeRows_(sheet, {
    first: sections.eventsFirst, last: sections.eventsLast, width: 15,
    layout: {row: sections.eventsHeader, names: EVENTS_LAYOUT},
    keyColumn: 13, items: items, goneLabel: 'not active in the container'
  });
  const paused = gtm.events.length - active.length;
  return config.length + ' Config rows; events: ' + note +
    (paused ? '; ' + paused + ' paused GA4 tags left out (see GTM tab)' : '');
}

/**
 * Where the parts of the Events tab are.
 *
 * 1.2.0 layout: three sections, each with its own "S.No" header row in column A:
 *   Settings (Config rows), Built-in events, Custom events. Each section ends at
 *   the title row of the next one, e.g. "Built-in events: GA4 collects these...".
 * Older layout: one "S.No" header. Config rows come first, then the event rows,
 *   both above the first "Built-in" in column A.
 *
 * @return {{newLayout: boolean, settingsHeader: number, settingsLast: number,
 *     eventsHeader: number, eventsFirst: number, eventsLast: number}}
 */
function eventSections_(sheet) {
  const last = Math.max(sheet.getLastRow(), 1);
  const columnA = sheet.getRange(1, 1, last, 1).getValues().map(row => row[0]);
  const headers = [];
  columnA.forEach((v, i) => { if (String(v).trim() === 'S.No') headers.push(i + 1); });
  if (!headers.length) {
    throw new Error('Could not find "S.No" in column A. Was a heading renamed?');
  }
  if (headers.length >= 3) {
    return {
      newLayout: true,
      settingsHeader: headers[0],
      settingsLast: lastRowBeforeTitle_(columnA, headers[0] + 1, headers[1] - 1),
      eventsHeader: headers[2],
      eventsFirst: headers[2] + 1,
      eventsLast: lastRowBeforeTitle_(columnA, headers[2] + 1, last)
    };
  }
  const builtIn = findRow_(sheet, 1, 'Built-in');
  const configRows = columnA.slice(headers[0], builtIn - 1).filter(v => v === 'Config').length;
  return {
    newLayout: false,
    settingsHeader: headers[0],
    settingsLast: builtIn - 1,
    eventsHeader: headers[0],
    eventsFirst: headers[0] + 1 + configRows,
    eventsLast: builtIn - 1
  };
}

/**
 * The last row before a section title, between two rows (both included). A title
 * is text in column A that isn't a row number, "Config" or "Built-in", e.g.
 * "Built-in events: GA4 collects these on its own". With no title, the last row.
 */
function lastRowBeforeTitle_(columnA, from, to) {
  for (let row = from; row <= to; row++) {
    const v = columnA[row - 1];
    const text = String(v).trim();
    if (typeof v === 'string' && text !== '' && text !== 'Config' && text !== 'Built-in' &&
        !/^\d+$/.test(text)) {
      return Math.max(row - 1, from);
    }
  }
  return Math.max(to, from);
}

/**
 * Says where a value sent from GTM comes from, for the Value From column:
 *   {{dlv - form_name}}   -> {{dlv - form_name}} (dataLayer: formName)
 *   {{Click URL}}         -> {{Click URL}} (GTM variable)
 *   {{GES - Default}}     -> {{GES - Default}} (shared settings variable)
 *   Contact form          -> static GTM value
 * A value that mixes text and variables, e.g. "{{Page Path}}?x", stays as it is.
 */
function valueFrom_(value, dataLayerKeys, isSettingsVariable) {
  const text = String(value === undefined ? '' : value).trim();
  if (isSettingsVariable) return text + ' (shared settings variable)';
  if (text === '') return '';
  if (text.indexOf('{{') === -1) return 'static GTM value';
  const key = (dataLayerKeys || {})[text];
  if (key) return text + ' (dataLayer: ' + key + ')';
  return /^\{\{[^}]+\}\}$/.test(text) ? text + ' (GTM variable)' : text;
}

/**
 * Says how a parameter is set up in GA4: [type, scope].
 * words: true for copies whose heading says "Type" (spelled out, e.g. "Custom
 * dimension"), false for older copies (CD, CM, "CD / default").
 * known: from standardParams_(), which reads the Custom Parameters defaults.
 */
function describeType_(name, scope, definitions, known, words) {
  const found = definitions && definitions[name] &&
    definitions[name].filter(d => d.scope === scope)[0];
  if (found) return [words ? TYPE_WORDS[found.kind] : found.kind, readable_(found.scope)];
  if (TAG_SETTINGS.indexOf(name) !== -1) return [words ? TYPE_WORDS.tagSetting : 'tag setting', '-'];
  if (scope === 'EVENT' && known.standard[name]) {
    if (!words) return ['CD / default', 'Event'];
    return [known.types[name] || (DEFAULT_METRICS.indexOf(name) !== -1
      ? TYPE_WORDS.defaultMetric : TYPE_WORDS.defaultDimension), 'Event'];
  }
  // Collected by GA4 but not reportable without a definition, e.g. form_name.
  // Say so in the same words as the Custom Parameters tab.
  if (words && scope === 'EVENT' && known.types[name]) return [known.types[name], 'Event'];
  return [words ? TYPE_WORDS.notRegistered : 'not registered', '-'];
}

/**
 * eCommerce: the event grid. Rows are events (column B), columns are parameters
 * (found by their heading). Each cell says whether GTM sends that parameter:
 *   Yes        every active tag for the event sends it
 *   Some       only some of the event's tags send it
 *   Missing    Google requires it, and no tag sends it
 *   No         optional, and no tag sends it
 *   dataLayer  the tag passes the dataLayer along, so GTM alone can't tell
 *   Paused     a paused tag would send it
 *   No tag     there is no GA4 tag for this event
 *   (blank)    the parameter does not apply to this event
 * Events outside Google's list that send items (e.g. add_to_bundle) get their own
 * rows below the standard ones. They are added when they are not there yet.
 * Writes: status, grid, Also sent, GTM trigger, GTM tag.
 * Keeps:  check box, Fires when, Recommendation.
 */
function fillEcommerce_(gtm) {
  const sheet = getTab_(TABS.ecommerce);
  const header = findRow_(sheet, 2, 'GA4 Event Name');
  const headings = sheet.getRange(header, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map(h => String(h).trim());
  const col = name => headings.indexOf(name) + 1; // 0 when the column is not there
  if (!col('Status')) {
    return 'skipped: this copy has the older layout, without the parameter grid';
  }
  const params = [];
  headings.forEach((h, i) => {
    const known = Object.keys(ECOMMERCE_EVENTS).some(e =>
      ECOMMERCE_EVENTS[e].required.concat(ECOMMERCE_EVENTS[e].optional).indexOf(h) !== -1);
    if (known) params.push({name: h, column: i + 1});
  });

  // The grid ends at the first blank event name.
  const below = sheet.getRange(header + 1, 2, Math.max(sheet.getLastRow() - header, 1), 1)
    .getValues().map(row => String(row[0]).trim());
  const size = below.indexOf('') === -1 ? below.length : below.indexOf('');
  const names = below.slice(0, size);

  const others = [];
  gtm.events.filter(e => !e.paused && !ECOMMERCE_EVENTS[e.name] && names.indexOf(e.name) === -1 &&
    e.sent.indexOf('items') !== -1).forEach(e => addOnce_(others, e.name));
  if (others.length) {
    others.sort();
    const last = header + size;
    sheet.insertRowsAfter(last, others.length);
    copyLook_(sheet, last, last + 1, others.length, headings.length);
    writeBlock_(sheet, last + 1, 2,
      others.map(n => [n, "Not in Google's ecommerce list, but sends items"]));
    others.forEach(n => names.push(n));
  }

  const writes = [];
  const missing = [];
  let active = 0;
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    const spec = ECOMMERCE_EVENTS[name] || OTHER_ITEM_EVENT;
    const all = gtm.events.filter(e => e.name === name);
    const on = all.filter(e => !e.paused);
    const tags = on.length ? on : all; // a paused tag still shows what it would send
    const allowed = spec.required.concat(spec.optional);
    const values = {};
    if (on.length) active++;
    values[col('Status')] = on.length ? 'Active' : all.length ? 'Paused' : 'No tag';

    params.forEach(p => {
      if (allowed.indexOf(p.name) === -1) {
        values[p.column] = '';
        return;
      }
      const senders = tags.filter(t => t.sent.indexOf(p.name) !== -1).length;
      let cell;
      if (!tags.length) cell = 'No tag';
      else if (!on.length) cell = senders ? 'Paused' : 'No';
      else if (senders === tags.length) cell = 'Yes';
      else if (tags.some(t => t.usesDataLayer)) cell = 'dataLayer';
      else if (senders) cell = 'Some';
      else if (spec.required.indexOf(p.name) !== -1) cell = 'Missing';
      else cell = 'No';
      if (cell === 'Missing') missing.push(name + ': ' + p.name);
      values[p.column] = cell;
    });

    // Anything typed on the tag that is not one of this event's own parameters.
    const extra = [];
    tags.forEach(t => {
      t.table.forEach(x => { if (allowed.indexOf(x[0]) === -1) addOnce_(extra, x[0]); });
      t.user.forEach(x => addOnce_(extra, x[0] + ' (user property)'));
    });
    const triggers = [];
    tags.forEach(t => t.triggers.forEach(x => addOnce_(triggers, x)));
    values[col('Also sent')] = extra.join('\n');
    values[col('GTM Trigger')] = triggers.join('\n');
    values[col('GTM Tag')] = tags.map(t => t.tagName + (t.paused ? ' (paused)' : '')).join('\n');
    writes.push({row: header + 1 + i, values: values});
  }
  writeCells_(sheet, writes);

  return active + ' of ' + writes.length + ' events active' +
    (others.length ? '; rows added for ' + others.join(', ') : '') +
    (missing.length ? '; required but not sent: ' + missing.join(', ') : '');
}

/**
 * Consent. Three tables, each found by its heading in column B:
 *   "Setting"        consent tool, and whether GTM sets or updates consent
 *   "Category code"  banner category -> consent types, e.g. C0002 -> analytics_storage
 *   "GTM Tag"        one row per tag, and how its consent is handled
 * Writes: the rows marked "Script" in Setting; category codes and types; and
 *         Result, Why, Consent types, Tag type, Status, Fires on, Blocked by.
 * Keeps:  check box, rows marked "You", category names, Consent it should need,
 *         Notes.
 */
function fillConsent_(gtm) {
  if (!SpreadsheetApp.getActive().getSheetByName(TABS.consent)) {
    return 'skipped: this copy has no Consent tab';
  }
  const sheet = getTab_(TABS.consent);
  const live = gtm.consent.filter(t => !t.paused);
  const ifBlank = text => current => current.trim() ? current : text;

  // --- Setting ---
  const calls = kind => live.filter(t =>
    new RegExp("['\"]consent['\"]\\s*,\\s*['\"]" + kind + "['\"]").test(t.html)).map(t => t.tagName);
  const byTemplate = live.filter(t => t.template.write.length).map(t => t.tagName);
  const viaTemplate = byTemplate.length
    ? 'Maybe. This template can set consent, so check it: ' + byTemplate.join(', ') : '';
  const defaults = calls('default');
  const updates = calls('update');
  const tools = Object.keys(CONSENT_TOOLS).filter(name => live.some(t =>
    CONSENT_TOOLS[name].test([t.tagName, t.templateName, t.html]
      .concat(t.firing.concat(t.blocking).map(x => x[0] + ' ' + x[1])).join(' '))));
  const answers = {
    'Consent tool': tools.length ? ifBlank(tools.join(', ')) : undefined,
    'Default set in GTM?': defaults.length ? 'Yes: ' + defaults.join(', ')
      : viaTemplate || 'Not found in GTM. Look in the site code or the consent tool.',
    'Choice sent from GTM?': updates.length ? 'Yes: ' + updates.join(', ')
      : viaTemplate || 'Not found in GTM. The consent tool may send it directly.'
  };
  const settings = findRow_(sheet, 2, 'Setting');
  const labels = sheet.getRange(settings + 1, 2, findRow_(sheet, 2, 'Category code') - settings - 1, 3)
    .getValues();
  labels.forEach((row, i) => {
    const answer = answers[String(row[0]).trim()];
    if (answer === undefined) return;
    const text = typeof answer === 'function' ? answer(String(row[2])) : answer;
    if (text !== String(row[2])) writeBlock_(sheet, settings + 1 + i, 4, [[text]]);
  });

  // --- Category code ---
  const categories = readConsentCategories_(live);
  const codes = Object.keys(categories).sort();
  if (codes.length) {
    const top = findRow_(sheet, 2, 'Category code') + 1;
    mergeRows_(sheet, {
      first: top, last: findRow_(sheet, 2, 'Key') - 2, width: 5, keyColumn: 2,
      items: codes.map(code => ({
        key: code,
        values: {
          2: code,
          3: ifBlank(ONETRUST_CATEGORIES[code] || ''),
          4: categories[code].types.length ? categories[code].types.join('\n') : undefined,
          5: categories[code].places.join('\n')
        }
      }))
    });
  }

  // --- GTM Tag ---
  const order = ['Review', 'Sets consent', 'Requires consent', 'Blocked by trigger',
    'Built-in', 'No consent needed'];
  const checked = gtm.consent.map(t => ({tag: t, found: checkConsent_(t)}))
    .sort((a, b) => a.tag.paused - b.tag.paused ||
      order.indexOf(a.found.result) - order.indexOf(b.found.result) ||
      a.tag.tagName.localeCompare(b.tag.tagName));
  const header = findRow_(sheet, 2, 'GTM Tag');
  const note = mergeRows_(sheet, {
    first: header + 1, last: Math.max(sheet.getLastRow(), header + 1), width: 11, keyColumn: 2,
    items: checked.map(x => ({
      key: x.tag.tagName,
      values: {
        2: x.tag.tagName, 3: x.found.result, 4: x.found.why, 5: x.found.types,
        6: x.tag.templateName || x.tag.type,
        7: x.tag.paused ? 'Paused' : 'Active',
        8: x.tag.firing.map(f => f[0]).join('\n'),
        9: x.tag.blocking.map(b => b[0]).join('\n')
      }
    })),
    goneLabel: 'no longer in the container', goneValues: {7: 'Not in GTM'}
  });
  const review = checked.filter(x => !x.tag.paused && x.found.result === 'Review').length;
  return review + ' of ' + live.length + ' live tags to review; tags: ' + note;
}

/**
 * Decides how one tag handles consent. The first rule that fits wins.
 * Returns {result, why, types}, all plain text.
 */
function checkConsent_(tag) {
  const isConsent = text => /consent/i.test(text) ||
    Object.keys(CONSENT_TOOLS).some(name => CONSENT_TOOLS[name].test(text));
  // True when a trigger looks at the visitor's answer, e.g.
  //   {{dlv - OnetrustActiveGroups}} [CONTAINS]= 'C0002'
  // A trigger that only waits for a consent EVENT does not count: the event also
  // fires when the visitor says no.
  const checksAnswer = trigger => trigger[1].split(' {&&} ')
    .some(c => !/^\{\{_event\}\}/.test(c) && !/^na~/.test(c) && isConsent(c.split(' [')[0]));

  if (/['"]consent['"]\s*,\s*['"](default|update)['"]/.test(tag.html) || tag.template.write.length) {
    return {result: 'Sets consent', why: 'This tag tells Google tags what the visitor chose.',
      types: CONSENT_TYPES.filter(t => tag.html.indexOf(t) !== -1 ||
        tag.template.write.indexOf(t) !== -1).join('\n')};
  }

  if (/^additional_consent/.test(tag.setting)) {
    const once = ['CONSENT_INIT', 'INIT', 'PAGEVIEW', 'DOM_READY', 'WINDOW_LOADED'];
    const early = tag.firing.length && tag.firing.every(f => once.indexOf(f[2]) !== -1);
    return {
      result: 'Requires consent',
      why: (BUILT_IN_CONSENT[tag.type]
        ? 'Google tag, held back until consent is given (this is how basic consent mode works).'
        : 'GTM holds this tag back unless consent is given.') +
        (early ? ' It only fires while the page loads, so if the visitor accepts after that, ' +
          'it waits for the next page.' : ''),
      types: tag.setting.replace('additional_consent: ', '').split(', ').join('\n')
    };
  }

  const blocks = tag.blocking.filter(checksAnswer);
  if (blocks.length || (tag.firing.length && tag.firing.every(checksAnswer))) {
    return {
      result: 'Blocked by trigger',
      why: blocks.length
        ? 'Stopped by a blocking trigger: ' + blocks.map(b => b[0]).join(', ') +
          '. Check that it covers every event this tag fires on.'
        : 'Its triggers check consent before it fires.',
      types: ''
    };
  }

  const reads = BUILT_IN_CONSENT[tag.type] || tag.template.read.join(', ');
  if (reads) {
    return {result: 'Built-in', types: reads.split(', ').join('\n'),
      why: BUILT_IN_CONSENT[tag.type]
        ? 'Google tag. It checks consent by itself.'
        : 'The template is set up to read consent. Confirm in Preview.'};
  }

  if (tag.setting === 'no_additional_consent') {
    return {result: 'No consent needed', why: 'Someone marked it this way in GTM.', types: ''};
  }

  const hint = CONSENT_HINTS.filter(h => h[0].test(tag.tagName + ' ' + tag.templateName))[0];
  const some = tag.firing.filter(checksAnswer).length;
  // Every tag is listed, one per line, because this is what decides its consent.
  const sequence = ['before', 'after'].filter(when => tag.runsWith[when].length)
    .map(when => 'Runs ' + when + ':\n- ' + tag.runsWith[when].join('\n- '));
  const why = hint ? hint[1]
    : some ? 'Only some of its triggers check consent.'
    : tag.firing.length ? 'Nothing is set, so it fires no matter what the visitor chose.'
    : sequence.length ? 'Nothing is set. It has no trigger of its own.\n' + sequence.join('\n')
    : 'Nothing is set. It has no trigger, and no tag in GTM calls it, so it never runs.';
  return {result: 'Review', why: why, types: ''};
}

/**
 * Finds which banner category controls which consent type. Looks in two places:
 *   1. Tag code such as
 *        analytics_storage: OnetrustActiveGroups.includes('C0002') ? 'granted' : 'denied'
 *   2. Triggers such as {{dlv - OnetrustActiveGroups}} [CONTAINS]= 'C0002'. These
 *      give the category but not a consent type.
 * Returns {C0002: {types: ['analytics_storage'], places: ['Tag: ...']}}.
 */
function readConsentCategories_(tags) {
  const found = {};
  const add = (code, type, place) => {
    found[code] = found[code] || {types: [], places: []};
    if (type) addOnce_(found[code].types, type);
    addOnce_(found[code].places, place);
  };
  tags.forEach(tag => {
    CONSENT_TYPES.forEach(type => {
      const line = new RegExp(type + "['\"]?\\s*:([^?:;{}]*)\\?\\s*['\"]granted").exec(tag.html);
      const code = line && /['"],?([\w-]+),?['"]/.exec(line[1]);
      if (code) add(code[1], type, 'Tag: ' + tag.tagName);
    });
    tag.firing.concat(tag.blocking).forEach(trigger => {
      trigger[1].split(' {&&} ').forEach(c => {
        if (!/^\{\{(?!_event\})/.test(c) || !CONSENT_TOOLS.OneTrust.test(c.split(' [')[0])) return;
        (c.match(/\bC\d{4}\b/g) || []).forEach(code => add(code, '', 'Trigger: ' + trigger[0]));
      });
    });
  });
  return found;
}

/**
 * eCommerce: the item tables. GTM can't show what is inside the items array, so
 * this asks GA4 what arrived: of all units viewed, added to cart or purchased,
 * the share that had a value. Example: item_brand 98% viewed, 0% purchased means
 * the purchase event leaves the brand out.
 */
function fillItemParameters_(propertyId, definitions, period) {
  const sheet = getTab_(TABS.ecommerce);
  const labels = sheet.getRange(1, 2, sheet.getLastRow(), 1).getValues()
    .map(row => String(row[0]).trim());
  const main = labels.indexOf('Item parameter') + 1;
  const lists = labels.indexOf('List or promotion parameter') + 1;
  const custom = labels.indexOf('Custom item parameter') + 1;
  if (!main || !lists || !custom) return 'skipped: this copy has the older layout';

  const report = (dimension, metrics, onlyUnset) => {
    const request = {
      metrics: metrics.map(name => ({name: name})),
      dateRanges: [{startDate: period.start, endDate: period.end}]
    };
    if (dimension) request.dimensions = [{name: dimension}];
    if (onlyUnset) {
      request.dimensionFilter = {
        filter: {fieldName: dimension, stringFilter: {matchType: 'EXACT', value: '(not set)'}}
      };
    }
    const rows = AnalyticsData.Properties.runReport(request, 'properties/' + propertyId).rows || [];
    return metrics.map((m, i) => rows.reduce((sum, r) => sum + Number(r.metricValues[i].value), 0));
  };
  const FUNNEL = ['itemsViewed', 'itemsAddedToCart', 'itemsPurchased'];
  const LIST = ['itemsViewedInList', 'itemsClickedInList'];
  const PROMOTION = ['itemsViewedInPromotion', 'itemsClickedInPromotion'];
  const totals = {};
  const totalFor = metrics => {
    const key = metrics.join();
    if (!totals[key]) totals[key] = report(null, metrics, false);
    return totals[key];
  };

  const failed = [];
  // Returns [status, share, share, share] for columns D to G.
  const check = (name, dimension, metrics) => {
    try {
      const total = totalFor(metrics);
      const unset = report(dimension, metrics, true);
      const shares = total.map((t, i) => t ? Math.max(0, 1 - unset[i] / t) : 'No data');
      const known = shares.filter(x => x !== 'No data');
      const status = !known.length ? 'No data'
        : known.every(x => x >= 0.95) ? 'In use'
        : known.every(x => x < 0.005) ? 'Not in use' : 'Partly';
      while (shares.length < 3) shares.push('');
      return [status].concat(shares);
    } catch (e) {
      console.warn(name + ': ' + e.message);
      failed.push(name);
      return ['Not checked', '', '', ''];
    }
  };

  const fillTable = (header, metricsFor) => {
    for (let row = header + 1; labels[row - 1]; row++) {
      const name = labels[row - 1];
      let result;
      if (ITEM_DIMENSIONS[name]) {
        result = check(name, ITEM_DIMENSIONS[name], metricsFor(name));
      } else if (ITEM_AMOUNTS[name]) {
        // Only an amount is reported, so there is no share to show.
        try {
          result = [report(null, [ITEM_AMOUNTS[name]], false)[0] ? 'In use' : 'Not in use', '', '', ''];
        } catch (e) {
          failed.push(name);
          result = ['Not checked', '', '', ''];
        }
      } else {
        result = ['Check by hand', '', '', ''];
      }
      writeBlock_(sheet, row, 4, [result]);
      sheet.getRange(row, 5, 1, 3).setNumberFormat('0%');
    }
  };
  fillTable(main, () => FUNNEL);
  fillTable(lists, name => /^(promotion|creative)/.test(name) ? PROMOTION : LIST);

  // Custom item parameters differ per client, so this table is rebuilt.
  const last = sheet.getLastRow();
  if (last > custom) sheet.getRange(custom + 1, 2, last - custom, 6).clearContent();
  const names = Object.keys(definitions || {})
    .filter(n => definitions[n].some(d => d.scope === 'ITEM')).sort();
  const rows = names.map(n => [n, ITEM_DIMENSIONS[n] ? DUPLICATE : 'Custom dimension in GA4 (item scope)']
    .concat(check(n, 'customItem:' + n, FUNNEL)));
  if (rows.length) {
    writeBlock_(sheet, custom + 1, 2, rows);
    sheet.getRange(custom + 1, 5, rows.length, 3).setNumberFormat('0%');
  }
  sheet.getRange(main, 5).setNote('Share of units with a value, ' + period.text +
    '. Filled ' + formatDate_(new Date(), 'yyyy-MM-dd') + '.');
  return 'checked for ' + period.text + (names.length ? ', with ' + names.length + ' custom' : '') +
    (failed.length ? '; could not check: ' + failed.join(', ') : '');
}

/**
 * Custom Parameters. Compares what GTM sends with what GA4 has registered, and
 * lists the property's calculated metrics. Matched on the Parameter Key column.
 * The default rows (numbered 0) above the custom list are never written.
 *
 * Columns are found by their headings (PARAMS_LAYOUT), so this works in both
 * layouts:
 *   1.2.0 layout  Sent From, Parameter Value, Value From, Type, Scope,
 *                 Sent With (events), GTM Tag Name, Notes
 *   older layout  Example values, Parameter Type (CD/CM), Data Source, Notes,
 *                 GTM Tag Name. The type then includes the scope: "CD (Event)".
 *
 * Writes: Sent From (when blank), Value From or Data Source, type, scope, Sent
 *         With (events), tag names.
 * Example values, Notes, Sent With and GTM Tag Name are only written while blank
 * or still holding this script's own wording, so anything typed by hand stays.
 */
function fillParameters_(gtm, definitions, propertyId, period) {
  const sheet = getTab_(TABS.params);
  // The custom list starts under the second "S.No" heading on this tab.
  const header = findRow_(sheet, 1, 'S.No', findRow_(sheet, 1, 'S.No') + 1);
  const style = headerStyle_(sheet, header);
  const found = definitions && propertyId && period ?
    readExamples_(propertyId, definitions, period) : {values: {}, failed: [], skipped: 0};
  const calculated = definitions && propertyId ? readCalculatedMetrics_(propertyId) : {list: [], failed: false};
  // Example values the script wrote last time, so it knows it may replace them.
  // Kept as short fingerprints: a document property holds at most 9 KB.
  const store = PropertiesService.getDocumentProperties();
  const storeKey = 'examples:' + SpreadsheetApp.getActive().getId();
  const written = JSON.parse(store.getProperty(storeKey) || '{}');
  const nextWritten = {};
  const standard = standardParams_().standard;
  const sent = gtm ? gtm.params : {};
  const registered = definitions || {};
  const has = (object, name) => Object.prototype.hasOwnProperty.call(object, name);

  const names = Object.keys(registered).concat(
    Object.keys(sent).filter(n => !has(registered, n) && !standard[n]));
  names.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));

  // GTM Tag Name lists the tags that send a parameter. "All GA4 event tags" when
  // every active one does. Text you typed there yourself (anything that isn't a
  // tag name or a shared settings line) is kept.
  const knownTags = Object.create(null);
  const eventTags = gtm ? gtm.events.filter(e => !e.paused).map(e => e.tagName) : [];
  if (gtm) gtm.events.concat(gtm.googleTags).forEach(t => { knownTags[t.tagName] = true; });
  const tagList = s => {
    const all = eventTags.length > 1 && eventTags.every(t => s.tags.indexOf(t) !== -1);
    const others = all ? s.tags.filter(t => eventTags.indexOf(t) === -1) : s.tags;
    return s.shared.concat(all ? ['All GA4 event tags'] : [], others).join('\n');
  };
  const isTagList = text => text.split('\n').every(line => line === '' || knownTags[line] ||
    /^Shared settings: /.test(line) || line === 'All GA4 event tags');

  // Sent With (events) lists the events a parameter goes out with, e.g.
  // "generate_lead, login", or "all events" when the Google tag sends it. Kept
  // the same way: replaced only while it holds event names this script knows.
  const knownEvents = Object.create(null);
  if (gtm) gtm.events.forEach(e => { if (e.name) knownEvents[e.name] = true; });
  const eventList = s => s.events.indexOf('all events') !== -1
    ? 'all events' : s.events.slice().sort().join(', ');
  const isEventList = text => text.split(/,\s*|\n/).every(x => x === '' || knownEvents[x] ||
    x === 'all events');

  let missing = 0;
  let duplicates = 0;
  const items = names.map(name => {
    const s = has(sent, name) ? sent[name] : null;
    const r = has(registered, name) ? registered[name] : null;
    const itemScoped = r && r.every(d => d.scope === 'ITEM');
    // Type and Scope. A copy with no Scope column gets it inside the type, as
    // before: "CD (Event)". One line per registration, e.g. event and user scope.
    let type;
    let scope;
    if (r) {
      type = r.map(d => (style.words ? TYPE_WORDS[d.kind] : d.kind) +
        (style.scope ? '' : ' (' + readable_(d.scope) + ')')).join('\n');
      scope = r.map(d => readable_(d.scope)).join('\n');
    } else if (definitions) {
      type = style.words ? TYPE_WORDS.notRegistered : 'not registered';
      scope = s ? s.scopes.map(readable_).join('\n') : undefined;
    }

    let example = '';
    let notes = '';
    if (found.values[name]) {
      example = found.values[name];
      nextWritten[name] = fingerprint_(example);
    }
    if (!r && definitions) {
      missing++;
      example = NOT_CONFIGURED;
      // Example: item_id on a share_cart event. GA4 reads item_id only from the
      // items array, so this copy of it can't be reported on.
      notes = ITEM_ONLY_DEFAULTS.indexOf(name) !== -1 ? ITEM_ONLY : NOT_REPORTABLE;
    } else if (r) {
      const lines = [];
      // Item-scoped values sit inside the items array, where GTM can't show them.
      if (gtm && !s && !itemScoped) lines.push(NOT_SENT);
      // Example: a custom dimension for file_name, which GA4 already reports.
      // It uses up one of the property's custom dimensions.
      if (EVENT_DEFAULTS.indexOf(name) !== -1 && r.some(d => d.scope === 'EVENT') ||
          ITEM_ONLY_DEFAULTS.indexOf(name) !== -1 && r.some(d => d.scope === 'ITEM')) {
        lines.push(DUPLICATE);
        duplicates++;
      }
      notes = lines.join('\n');
    }
    // Value From (1.2.0) says where each value comes from, with the dataLayer key
    // when GTM reads one. Data Source (older) keeps its shorter wording.
    let source;
    if (s && style.valueFrom) {
      const lines = [];
      s.values.forEach(v => addOnce_(lines, valueFrom_(v, gtm.dataLayerKeys)));
      source = lines.join('\n');
    } else if (s) {
      source = describeSource_(s.values);
    }
    const ownWords = [NOT_CONFIGURED, NOT_REPORTABLE, NOT_SENT, ITEM_ONLY, DUPLICATE, ''];
    const isOurs = text => text.split('\n').every(line => ownWords.indexOf(line) !== -1);
    return {
      key: name,
      values: {
        2: name,
        3: s ? current => current.trim() ? current : SENT_FROM_GTM : undefined,
        // Replaced only when blank, our own wording, or what the script wrote last time.
        4: current => {
          if (isOurs(current) || written[name] === fingerprint_(current)) return example;
          if (current === example) nextWritten[name] = fingerprint_(example);
          return current;
        },
        5: source,
        6: type,
        7: scope,
        8: s ? current => isEventList(current) ? eventList(s) : current : undefined,
        9: s ? current => isTagList(current) ? tagList(s) : current : undefined,
        10: current => isOurs(current) ? notes : current
      }
    };
  });

  // Calculated metrics: no parameter is sent, so Sent From and Sent With stay
  // blank. The formula goes in Value From (Data Source in older copies).
  calculated.list.forEach(m => {
    items.push({
      key: m.id,
      values: {
        2: m.id,
        5: m.formula,
        6: TYPE_WORDS.calculated,
        7: '-',
        10: current => current.trim() ? current : m.note
      }
    });
  });

  const note = mergeRows_(sheet, {
    first: header + 1, last: sheet.getLastRow(), width: 10,
    layout: {row: header, names: PARAMS_LAYOUT},
    keyColumn: 2, items: items, renumber: true
  });
  store.setProperty(storeKey, JSON.stringify(nextWritten));
  const exampleColumn = columnsByHeading_(sheet, header, PARAMS_LAYOUT)[4];
  if (period && definitions && exampleColumn) {
    sheet.getRange(header, exampleColumn).setNote('Most common values in GA4, ' + period.text +
      ', up to ' + MAX_EXAMPLES + ', without (not set). Email addresses and phone numbers ' +
      'are hidden. Registered custom dimensions only. Filled ' +
      formatDate_(new Date(), 'yyyy-MM-dd') + '.');
  }
  return note +
    (period && definitions ? '; example values for ' + Object.keys(found.values).length +
      ' of the registered dimensions, ' + period.text : '') +
    (found.failed.length ? '; no example values for ' + shortList_(found.failed) : '') +
    (found.skipped ? '; ' + found.skipped + ' not looked up (limit ' + MAX_EXAMPLE_LOOKUPS + ')' : '') +
    (missing ? '; ' + missing + ' sent by GTM but not registered in GA4' : '') +
    (duplicates ? '; ' + duplicates + ' registered but already a GA4 default' : '') +
    (calculated.list.length ? '; ' + calculated.list.length + ' calculated metrics' : '') +
    (calculated.failed ? '; calculated metrics could not be read' : '');
}

/**
 * The property's calculated metrics, e.g.
 *   {id: 'revenue_per_user', formula: '{{totalRevenue}} / {{activeUsers}}',
 *    note: 'Revenue per user. Use calcMetric:revenue_per_user in the Data API.'}
 * A refusal (no access, or the API not offering it) leaves an empty list, so the
 * rest of the tab still fills.
 * @return {{list: !Array<{id: string, formula: string, note: string}>, failed: boolean}}
 */
function readCalculatedMetrics_(propertyId) {
  try {
    const list = listAllPages_(
      o => AnalyticsAdmin.Properties.CalculatedMetrics.list('properties/' + propertyId, o),
      'calculatedMetrics');
    return {
      failed: false,
      list: list.map(m => ({
        id: m.calculatedMetricId || String(m.name || '').split('/').pop(),
        formula: m.formula || '',
        note: [m.displayName, m.description,
          'Use calcMetric:' + (m.calculatedMetricId || '') + ' in the Data API.']
          .filter(Boolean).map(x => String(x).replace(/\.\s*$/, '')).join('. ') + '.'
      })).filter(m => m.id)
    };
  } catch (e) {
    console.warn('Calculated metrics: ' + e.message);
    return {list: [], failed: true};
  }
}

/**
 * The most common values of each registered custom dimension, without (not set).
 * Example: active_filter_count -> "0, 1, 2, 3". One GA4 report per dimension.
 * Custom metrics are skipped: a total says little about single values.
 *
 * Values that look like an email address or a phone number are shown as
 * "(email hidden)" or "(phone hidden)", so personal data isn't copied into the sheet.
 *
 * @return {{values: !Object<string, string>, failed: !Array<string>, skipped: number}}
 */
function readExamples_(propertyId, definitions, period) {
  const out = {values: {}, failed: [], skipped: 0};
  // Each scope needs a metric GA4 allows with it.
  const prefix = {EVENT: 'customEvent:', USER: 'customUser:', ITEM: 'customItem:'};
  const metric = {EVENT: 'eventCount', USER: 'activeUsers', ITEM: 'itemsViewed'};
  const notSet = {
    notExpression: {filter: {fieldName: '', inListFilter: {values: ['(not set)']}}}
  };
  let lookups = 0;
  Object.keys(definitions).sort().forEach(name => {
    const d = definitions[name].filter(x => x.kind === 'CD')[0];
    if (!d) return;
    if (lookups >= MAX_EXAMPLE_LOOKUPS) {
      out.skipped++;
      return;
    }
    lookups++;
    const dimension = prefix[d.scope] + name;
    notSet.notExpression.filter.fieldName = dimension;
    try {
      const rows = runReport_(propertyId, [dimension], metric[d.scope], period, MAX_EXAMPLES,
        JSON.parse(JSON.stringify(notSet)));
      const values = [];
      rows.filter(row => String(row[0]).trim() !== '')
        .forEach(row => addOnce_(values, hidePersonal_(String(row[0])).slice(0, 80)));
      if (values.length) {
        // Commas inside a value would blur the list, so use one value per line then.
        out.values[name] = values.join(values.some(v => v.indexOf(',') !== -1) ? '\n' : ', ');
      }
    } catch (e) {
      console.warn('Example values for ' + name + ': ' + e.message);
      out.failed.push(name);
    }
  });
  return out;
}

/** "jo@example.com" or "jo%40example.com" -> "(email hidden)"; "(206) 555-0100" -> "(phone hidden)". */
function hidePersonal_(value) {
  // Also catches the encoded form in URLs, e.g. ?email=jo%40example.com
  if (/[^\s@]+(@|%40)[^\s@&]+\.[a-z]{2,}/i.test(value)) return '(email hidden)';
  if (/(^|[^\d])(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}([^\d]|$)/.test(value)) {
    return '(phone hidden)';
  }
  return value;
}

/** A short code that changes when the text changes. Used to spot our own writing. */
function fingerprint_(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = (hash * 33 + text.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

/** "{{Click Text}}" stays as it is; typed-in text becomes "static GTM value". */
function describeSource_(values) {
  const out = [];
  values.forEach(v => addOnce_(out, v.indexOf('{{') === -1 ? 'static GTM value' : v));
  return out.join('\n');
}

/**
 * What the default rows (numbered 0) on the Custom Parameters tab say, plus the
 * lists in section 1. Columns are found by heading, so both layouts work.
 *
 *   standard  names that need no custom definition when sent with an event.
 *             Rows typed "collected, needs CD" or "Collected, needs custom
 *             dimension" are left out, and so are rows with the scope Item.
 *   types     each default row's Type in the spelled-out words, e.g.
 *             {form_name: 'Collected, needs custom dimension'}, for the Events tab.
 *
 * @return {{standard: !Object<string, boolean>, types: !Object<string, string>}}
 */
function standardParams_() {
  const standard = Object.create(null);
  const types = Object.create(null);
  EVENT_DEFAULTS.concat(TAG_SETTINGS).forEach(name => { standard[name] = true; });
  const sheet = getTab_(TABS.params);
  const header = findRow_(sheet, 1, 'S.No');
  const column = columnsByHeading_(sheet, header, PARAMS_LAYOUT);
  const keyColumn = column[2];
  const typeColumn = column[6];
  const scopeColumn = column[7];
  if (!keyColumn || !typeColumn) return {standard: standard, types: types};
  const rows = Math.max(sheet.getLastRow() - header, 1);
  const width = Math.max(keyColumn, typeColumn, scopeColumn || 1);
  sheet.getRange(header + 1, 1, rows, width).getValues().forEach(row => {
    // The default rows are numbered 0. The number may be stored as text.
    if (String(row[0]).trim() !== '0' || !row[keyColumn - 1]) return;
    const name = String(row[keyColumn - 1]).split(' ')[0]; // "visible (boolean)" -> "visible"
    const type = String(row[typeColumn - 1]).trim();
    if (scopeColumn && String(row[scopeColumn - 1]).trim() === 'Item') return;
    types[name] = OLD_TYPES[type] || type;
    if (/^default/i.test(type)) standard[name] = true;
  });
  return {standard: standard, types: types};
}

/**
 * Audiences. Matched on the audience ID (column D). New ones go in at the top,
 * above the recommended audiences, which are left alone.
 */
function fillAudiences_(config, counts) {
  const sheet = getTab_(TABS.audiences);
  const audiences = listAllPages_(
    o => AnalyticsAdmin.Properties.Audiences.list('properties/' + config.propertyId, o),
    'audiences');
  counts.audiences = audiences.length;
  const items = audiences.map(a => ({
    key: a.name,
    values: {
      1: config.propertyName, 2: config.propertyId, 3: a.displayName, 4: a.name,
      5: a.description || '', 6: a.membershipDurationDays || '',
      7: a.adsPersonalizationEnabled === true ? 'TRUE' : 'FALSE',
      8: (a.eventTrigger && a.eventTrigger.eventName) || '',
      9: (a.eventTrigger && a.eventTrigger.logCondition) || '',
      10: a.exclusionDurationMode || '',
      11: a.filterClauses ? JSON.stringify(a.filterClauses).slice(0, MAX_CELL_CHARS) : ''
    }
  }));
  const header = findRow_(sheet, 1, 'Property Name');
  return mergeRows_(sheet, {
    first: header + 1, last: Math.max(sheet.getLastRow(), header + 1), width: 11,
    keyColumn: 4, items: items, insertAtTop: true, goneLabel: 'no longer in GA4'
  });
}

/**
 * Channel Groupings: traffic GA4 calls Unassigned, by source / medium.
 * Writes: channel, source / medium, sessions and % of all sessions.
 * Keeps:  Recommended Channel, always. It is only written when it is blank.
 *
 * The template's example rows have ### for sessions. They used to be cleared on the
 * first fill, along with their advice. Now they stay below the real rows, with their
 * notes. If an example turns up in the real data, its note moves to the real row.
 */
function fillChannels_(propertyId, period) {
  const sheet = getTab_(TABS.channels);
  const rows = runReport_(propertyId, ['sessionPrimaryChannelGroup', 'sessionSourceMedium'],
    'sessions', period, MAX_UNASSIGNED, {
      filter: {
        fieldName: 'sessionPrimaryChannelGroup',
        stringFilter: {matchType: 'EXACT', value: 'Unassigned'}
      }
    });
  // Every session in the property, not just the Unassigned ones.
  const allSessions = (runReport_(propertyId, [], 'sessions', period, 1)[0] || [0])[0];
  const share = sessions => allSessions ? sessions / allSessions : 0;

  const header = findRow_(sheet, 2, 'Session source / medium');
  const hasShare = addShareColumn_(sheet, header);

  // Examples that match real data: remember the note, then remove the example.
  const advice = Object.create(null);
  const real = Object.create(null);
  rows.forEach(row => { real[row[1]] = true; });
  let examples = 0;
  const below = sheet.getLastRow() - header;
  const width = Math.max(sheet.getLastColumn(), 5);
  const existing = below > 0 ? sheet.getRange(header + 1, 1, below, width).getValues() : [];
  for (let i = existing.length - 1; i >= 0; i--) { // from the bottom, so row numbers hold
    if (!isPlaceholder_(existing[i][3])) continue;
    if (real[existing[i][1]]) {
      // You added something in column F or later: leave the row, it is filled in place.
      if (existing[i].slice(5).some(v => v !== '')) continue;
      advice[existing[i][1]] = existing[i][2];
      sheet.deleteRow(header + 1 + i);
    } else {
      examples++;
    }
  }

  const items = rows.map(row => {
    const values = {
      1: row[0], 2: row[1],
      3: current => current.trim() ? current : advice[row[1]] || '',
      4: row[2]
    };
    if (hasShare) values[5] = share(row[2]);
    return {key: row[1], values: values};
  });
  // Rows with no sessions in this period show 0. Examples keep their ###. When the
  // list is cut off at the limit, a missing row may still have sessions, so leave it.
  const toZero = current => isPlaceholder_(current) ? current : 0;
  const gone = hasShare ? {4: toZero, 5: current => current === '' ? current : 0} : {4: toZero};
  const note = mergeRows_(sheet, {
    first: header + 1, last: Math.max(sheet.getLastRow(), header + 1),
    width: hasShare ? 5 : 4, keyColumn: 2, items: items,
    insertAtTop: examples > 0, // keeps the examples at the bottom
    goneValues: rows.length < MAX_UNASSIGNED ? gone : undefined
  });

  const count = Math.max(sheet.getLastRow() - header, 1);
  sheet.getRange(header + 1, 4, count, 1).setNumberFormat('#,##0');
  if (hasShare) sheet.getRange(header + 1, 5, count, 1).setNumberFormat('0.00%');
  sheet.getRange(header, 4).setNote('Sessions, ' + period.text + '. Filled ' +
    formatDate_(new Date(), 'yyyy-MM-dd') + '. 0 means no sessions in this period.');
  if (hasShare) {
    sheet.getRange(header, 5).setNote('Share of all ' + allSessions +
      ' sessions in the property, ' + period.text + ', not just the Unassigned ones.');
  }

  const total = rows.reduce((sum, row) => sum + row[2], 0);
  return note + '; Unassigned is ' + (share(total) * 100).toFixed(1) + '% of all sessions' +
    (rows.length < MAX_UNASSIGNED ? '' : ' (top ' + MAX_UNASSIGNED + ' only)') +
    ', ' + period.text +
    (examples ? '; ' + examples + ' example rows kept at the bottom, delete them when you like' : '');
}

/**
 * Adds the "% of all sessions" column to copies made before it existed. Returns
 * false if column E is already used for something else.
 */
function addShareColumn_(sheet, header) {
  const title = '% of all sessions';
  const cell = sheet.getRange(header, 5);
  const current = String(cell.getValues()[0][0]).trim();
  if (current !== '' && current !== title) return false;
  if (current === '') {
    sheet.getRange(header, 4).copyTo(cell, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    cell.setValue(title);
    sheet.setColumnWidth(5, 160);
  }
  // The filter has to include the new column, or sorting would leave it behind.
  const filter = sheet.getFilter();
  if (filter && filter.getRange().getLastColumn() < 5) {
    const range = filter.getRange();
    const row = range.getRow();
    const count = range.getNumRows();
    const firstColumn = range.getColumn();
    const criteria = []; // what you had filtered, put back below
    for (let c = firstColumn; c <= range.getLastColumn(); c++) {
      criteria.push([c, filter.getColumnFilterCriteria(c)]);
    }
    filter.remove();
    const wider = sheet.getRange(row, firstColumn, count, 6 - firstColumn).createFilter();
    criteria.forEach(x => { if (x[1]) wider.setColumnFilterCriteria(x[0], x[1]); });
  }
  return true;
}

/**
 * GTM: one row per tag, replaced on each run, with the two count tables on the
 * right. Returns what changed since the last run, if the columns are the same.
 */
function fillGtm_(gtm) {
  const sheet = getTab_(TABS.gtm);
  const header = findRow_(sheet, 1, 'tagName');
  const width = GTM_COLUMNS.length;
  const lastRow = Math.max(sheet.getLastRow(), header);

  // Remember the old rows before replacing them.
  const old = sheet.getRange(header, 1, lastRow - header + 1, width).getDisplayValues();
  const sameColumns = old[0].join('|') === GTM_COLUMNS.join('|');
  const oldRows = old.slice(1).filter(row => row[0]);

  archive_(sheet, header + 1, 1);

  const filter = sheet.getFilter();
  if (filter) filter.remove(); // it is put back below, sized to the new rows
  if (lastRow > header) {
    const body = sheet.getRange(header + 1, 1, lastRow - header, 22);
    body.breakApart(); // a merged cell would swallow the values next to it
    body.clearContent();
    body.clearNote();
  }
  sheet.getRange(header, 1, 1, width).setValues([GTM_COLUMNS]);
  sheet.getRange(1, 2).setValue(safe_(formatDate_(new Date(), 'MMMM yyyy')));
  sheet.getRange(2, 1).setValue(gtm.publicId);
  sheet.getRange(2, 2).setValue(gtm.versionId ? 'Version ' + gtm.versionId : 'Version not stated');

  const block = writeBlock_(sheet, header + 1, 1, gtm.rows);
  if (block) {
    block.setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP).setVerticalAlignment('top');
    sheet.getRange(header, 1, gtm.rows.length + 1, width).createFilter();
  }
  writeGtmCounts_(sheet, header, gtm);

  const summary = gtm.rows.length + ' tags';
  if (!oldRows.length) return summary;
  if (!sameColumns) return summary + ' (last run used different columns, so changes are not listed)';
  return summary + compareTags_(oldRows, gtm.rows);
}

/** Lists tags that are new, gone or different since the last run. */
function compareTags_(oldRows, newRows) {
  const clean = row => row.map(v => String(v).trim()).join('|');
  const before = Object.create(null);
  const after = Object.create(null);
  oldRows.forEach(row => { before[row[0]] = clean(row); });
  newRows.forEach(row => { after[row[0]] = clean(row.map(fitCell_)); });
  const parts = [
    ['new', Object.keys(after).filter(n => !(n in before))],
    ['removed', Object.keys(before).filter(n => !(n in after))],
    ['changed', Object.keys(after).filter(n => n in before && before[n] !== after[n])]
  ].filter(x => x[1].length).map(x => x[1].length + ' ' + x[0] + ' (' + shortList_(x[1]) + ')');
  return parts.length ? '; since last run: ' + parts.join('; ') : '; no changes since last run';
}

/** The "Tag Types" (R:S) and "Trigger Type" (U:V) count tables. */
function writeGtmCounts_(sheet, header, gtm) {
  const types = {};
  const conditions = {};
  gtm.rows.forEach(row => {
    types[row[1]] = (types[row[1]] || 0) + 1;
    // Every variable used in a firing trigger, and every no-condition type.
    // Each is counted once per tag, which is what the COUNTIF formula counts.
    const names = [];
    (row[10].match(/\{\{[^}]+\}\} \[/g) || []).forEach(m => addOnce_(names, m.slice(0, -2)));
    (row[10].match(/na~ [^\n]+/g) || []).forEach(m => addOnce_(names, m.slice(4)));
    names.forEach(n => { conditions[n] = (conditions[n] || 0) + 1; });
  });
  const byCount = object => Object.keys(object).sort((a, b) => object[b] - object[a]);
  const table = (column, title, names, formula) => {
    sheet.getRange(header, column, 1, 2).setValues([[title, 'Count']]);
    if (!names.length) return;
    writeBlock_(sheet, header + 1, column, names.map(n => [n]));
    sheet.getRange(header + 1, column + 1, names.length, 1)
      .setFormulas(names.map((n, i) => [formula(header + 1 + i)]));
  };
  const typeNames = byCount(types);
  table(18, 'Tag Types', typeNames, r => '=COUNTIF(B:B,R' + r + ')');
  table(21, 'Trigger Type', byCount(conditions), r => '=COUNTIF(K:K,"*"&U' + r + '&"*")');

  // cvt_280148_700 means nothing to a reader, so hovering shows its real name.
  typeNames.forEach((type, i) => {
    if (gtm.templates[type]) sheet.getRange(header + 1 + i, 18).setNote(gtm.templates[type]);
  });
}

/** Adds one row to the Fill Log tab, newest at the top. */
function writeLog_(messages) {
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName(TABS.log);
  if (!sheet) {
    sheet = ss.insertSheet(TABS.log, ss.getSheets().length);
    sheet.getRange(1, 1, 1, 2).setValues([['Date', 'What happened']]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 140);
    sheet.setColumnWidth(2, 900);
  }
  sheet.insertRowAfter(1);
  sheet.getRange(2, 1, 1, 2).setFontWeight('normal').setVerticalAlignment('top')
    .setValues([[safe_(formatDate_(new Date(), 'yyyy-MM-dd HH:mm')),
      safe_(messages.join('\n').slice(0, MAX_CELL_CHARS))]]);
  sheet.getRange(2, 2).setWrap(true);
}


/* ==========================================================================
 * 7. SHEET HELPERS
 * ======================================================================== */

/**
 * Updates rows that are already there and adds the ones that are not.
 *
 * Options:
 *   first, last     the rows this function may use
 *   width           how many columns to read
 *   keyColumn       the column that identifies a row
 *   items           [{key, values: {column number: value}}]. A value can be
 *                   undefined (leave the cell alone) or a function that gets
 *                   the cell's current text and returns the new one.
 *   isSample        true for the template's example rows, which get cleared
 *   sampleColumns   columns to clear on those rows
 *   insertAtTop     put new rows above existing ones, not in the blanks below
 *   renumber        true to keep column A counting 1, 2, 3...
 *   goneLabel       wording for rows whose item no longer exists
 *   goneValues      values to write on those rows, e.g. {4: 0}
 *   layout          {row, names}: find the columns by their headings. Column
 *                   numbers in the other options are then the template's, and
 *                   columns you added (e.g. Event Categorization) are skipped.
 *
 * If one cell lists several tags (rows combined by hand), that row is treated
 * as yours: its tags count as present and nothing in it is changed.
 */
function mergeRows_(sheet, o) {
  let first = o.first;
  let last = Math.max(o.last, o.first);
  // where(c): the sheet column for the template's column c, or 0 if it isn't there.
  const map = o.layout ? columnsByHeading_(sheet, o.layout.row, o.layout.names) : null;
  const where = c => map ? map[c] || 0 : c;
  if (!where(o.keyColumn)) {
    throw new Error('Could not find the "' + [].concat(o.layout.names[o.keyColumn - 1]).join('" or "') +
      '" heading in row ' + o.layout.row + '. Was it renamed?');
  }
  const width = map ? Math.max.apply(null, map.concat(o.width)) : o.width;
  // actual: the cells as they are. rows: the same, in the template's column order.
  const read = () => sheet.getRange(first, 1, last - first + 1, width).getValues();
  const inOrder = row => map ? map.slice(1).map(c => c ? row[c - 1] : '') : row;
  let actual = read();
  let rows = actual.map(inOrder);

  // 1. Clear the template's example rows.
  if (o.isSample) {
    rows.forEach((row, i) => {
      if (!o.isSample(row)) return;
      o.sampleColumns.forEach(c => {
        if (where(c)) sheet.getRange(first + i, where(c)).clearContent();
        row[c - 1] = '';
        if (where(c)) actual[i][where(c) - 1] = '';
      });
    });
  }

  // 2. Find where each key already is.
  const index = () => {
    const at = Object.create(null);
    rows.forEach((row, i) => {
      const keys = String(row[o.keyColumn - 1]).split('\n').map(k => k.trim()).filter(Boolean);
      keys.forEach(k => { if (!(k in at)) at[k] = {row: i, combined: keys.length > 1}; });
    });
    return at;
  };
  let at = index();
  const isNew = o.items.filter(item => !(item.key in at));

  // 3. Make room. Column A numbers and check boxes don't make a row "used".
  // Checked on every column, so a row with only your own column filled is used.
  const blank = row => row.every((v, c) => c === where(1) - 1 && typeof v === 'number' ||
    v === '' || v === false);
  let open = [];
  if (o.insertAtTop) {
    if (isNew.length) {
      sheet.insertRowsBefore(first, isNew.length);
      copyLook_(sheet, first + isNew.length, first, isNew.length, width);
      last += isNew.length;
      open = isNew.map((item, i) => i);
    }
  } else {
    actual.forEach((row, i) => { if (blank(row)) open.push(i); });
    const short = isNew.length - open.length;
    if (short > 0) {
      sheet.insertRowsAfter(last, short);
      copyLook_(sheet, first, last + 1, short, width);
      for (let i = 0; i < short; i++) open.push(last - first + 1 + i);
      last += short;
    }
  }
  if (isNew.length) {
    actual = read();
    rows = actual.map(inOrder);
    at = index();
  }

  // 4. Work out the new contents, row by row.
  const writes = [];
  const place = (i, values) => {
    const out = {};
    Object.keys(values).forEach(c => {
      const current = rows[i][c - 1];
      const value = typeof values[c] === 'function' ? values[c](String(current)) : values[c];
      if (value !== undefined && String(value) !== String(current) && where(c)) {
        out[where(c)] = value;
      }
    });
    writes.push({row: first + i, values: out});
  };
  let updated = 0;
  const seen = Object.create(null);
  o.items.forEach(item => {
    seen[item.key] = true;
    if (item.key in at) {
      if (at[item.key].combined) return;
      place(at[item.key].row, item.values);
      updated++;
    }
  });
  isNew.forEach((item, n) => place(open[n], item.values));

  // 5. Rows that are still in the tab but no longer in the source.
  const gone = Object.keys(at).filter(k => !seen[k]);
  if (o.goneValues) {
    gone.forEach(k => { if (!at[k].combined) place(at[k].row, o.goneValues); });
  }
  writeCells_(sheet, writes);

  // 6. Number the rows. Rows added in step 3 start out without a number.
  if (o.renumber) {
    sheet.getRange(first, where(1), rows.length, 1).setValues(rows.map((row, i) => [i + 1]));
  }

  return isNew.length + ' added, ' + updated + ' already there' +
    (o.goneLabel && gone.length
      ? '; ' + gone.length + ' ' + o.goneLabel + ', rows kept (' + shortList_(gone) + ')' : '');
}

/**
 * Where the template's columns are in this copy, found by their headings.
 * names: the template's headings in order; '' for a column without one (the
 * check box), which is taken to sit right after the column before it. A list
 * means any of those headings, e.g. ['Type', 'Parameter Type (CD/CM)'].
 * Example: a copy with "Event Categorization" added as column C gives
 *   ['S.No', '', 'Event Name'] -> [0, 1, 2, 4]   (index 0 is not used)
 */
function columnsByHeading_(sheet, row, names) {
  const headings = headingsIn_(sheet, row);
  const map = [0];
  names.forEach((name, i) => {
    if (name === '') {
      map.push(map[i] ? map[i] + 1 : 0);
      return;
    }
    const found = [].concat(name).map(n => headings.indexOf(n.toLowerCase())).filter(x => x !== -1);
    map.push(found.length ? found[0] + 1 : 0);
  });
  return map;
}

/** The headings in one row, trimmed and in lower case. */
function headingsIn_(sheet, row) {
  return sheet.getRange(row, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0]
    .map(h => String(h).trim().toLowerCase());
}

/**
 * Which version of a header row a copy has, so each fill writes the right way:
 *   words      the heading says "Type": spell types out (Custom dimension)
 *   valueFrom  there is a Value From column: variables go there
 *   scope      there is a Scope column: scope is not added to the type
 *   sentWith   there is a Sent With (events) column
 */
function headerStyle_(sheet, row) {
  const headings = headingsIn_(sheet, row);
  return {
    words: headings.indexOf('type') !== -1,
    valueFrom: headings.indexOf('value from') !== -1,
    scope: headings.indexOf('scope') !== -1,
    sentWith: headings.indexOf('sent with (events)') !== -1
  };
}

/**
 * Writes scattered cells with as few calls as possible, by joining cells that
 * sit under each other in one column. Cells not listed are never touched.
 */
function writeCells_(sheet, writes) {
  const columns = {};
  writes.forEach(w => Object.keys(w.values).forEach(c => {
    (columns[c] = columns[c] || []).push([w.row, w.values[c]]);
  }));
  Object.keys(columns).forEach(c => {
    const cells = columns[c].sort((a, b) => a[0] - b[0]);
    let start = 0;
    for (let i = 1; i <= cells.length; i++) {
      if (i < cells.length && cells[i][0] === cells[i - 1][0] + 1) continue;
      writeBlock_(sheet, cells[start][0], Number(c), cells.slice(start, i).map(x => [x[1]]));
      start = i;
    }
  });
}

/** Writes a block of values, adding rows to the sheet if it is too short. */
function writeBlock_(sheet, row, column, values) {
  if (!values.length) return null;
  const needed = row + values.length - 1 - sheet.getMaxRows();
  if (needed > 0) sheet.insertRowsAfter(sheet.getMaxRows(), needed);
  const range = sheet.getRange(row, column, values.length, values[0].length);
  // Old dropdown rules would reject some API values and stop the run. Only clear
  // them where there are some: columns with a type set, in a Google Sheets table,
  // can refuse this request.
  if (range.getDataValidations().some(r => r.some(Boolean))) range.clearDataValidations();
  return range.setValues(values.map(r => r.map(safe_)));
}

/** Cuts text that would not fit in one cell. */
function fitCell_(text) {
  return text.length > MAX_CELL_CHARS
    ? text.slice(0, MAX_CELL_CHARS) + ' [cut: too long for one cell]' : text;
}

/**
 * Makes text safe to write. Sheets would otherwise run "=..." as a formula and
 * turn "false", "00123" or "1/2" into something else. A leading apostrophe
 * tells Sheets "this is text" and is not shown in the cell.
 */
function safe_(value) {
  if (typeof value !== 'string') return value;
  if (value.trim() === '') return ''; // e.g. three parameters, all empty
  const text = fitCell_(value);
  const risky = /^[=+\-@'\t\r]/.test(text) || /^(true|false)$/i.test(text) ||
    (/\d/.test(text) && text.length < 40);
  return risky ? "'" + text : text;
}

/** Copies formatting and check boxes from one row to new rows. */
function copyLook_(sheet, fromRow, toRow, count, width) {
  const from = sheet.getRange(fromRow, 1, 1, width);
  const to = sheet.getRange(toRow, 1, count, width);
  from.copyTo(to, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  from.copyTo(to, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
}

/**
 * Copies a tab to "<name>-<date it was filled>" before it is overwritten.
 * Skipped when the tab is empty, still holds only samples, or was already
 * filled today (so several runs in a day do not leave several copies).
 */
function archive_(sheet, firstRow, keyColumn, isSample) {
  const store = PropertiesService.getDocumentProperties();
  const name = sheet.getName();
  const key = 'filled:' + SpreadsheetApp.getActive().getId() + ':' + name;
  const today = formatDate_(new Date(), 'yyyy-MM-dd');
  const filled = store.getProperty(key);
  store.setProperty(key, today);

  const count = sheet.getLastRow() - firstRow + 1;
  if (count < 1 || filled === today) return;
  const hasData = sheet.getRange(firstRow, 1, count, Math.max(keyColumn, 4)).getValues()
    .some(row => row[keyColumn - 1] !== '' && !(isSample && isSample(row)));
  if (!hasData) return;

  const ss = SpreadsheetApp.getActive();
  const copyName = name + '-' + (filled || 'before-' + today);
  if (ss.getSheetByName(copyName)) return;
  const copy = sheet.copyTo(ss).setName(copyName);
  // Put the copy right after the live tab, then go back to the live tab.
  ss.setActiveSheet(copy);
  ss.moveActiveSheet(sheet.getIndex() + 1);
  ss.setActiveSheet(sheet);
}

/** Gets a tab, with a clear message if it was renamed. */
function getTab_(name) {
  const sheet = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sheet) throw new Error('There is no tab called "' + name + '".');
  return sheet;
}

/** Finds the row where a column holds the given text. */
function findRow_(sheet, column, text, from) {
  const start = from || 1;
  const values = sheet.getRange(start, column, Math.max(sheet.getLastRow() - start + 1, 1), 1)
    .getValues();
  const i = values.findIndex(row => String(row[0]).trim() === text);
  if (i === -1) {
    throw new Error('Could not find "' + text + '" in column ' +
      String.fromCharCode(64 + column) + '. Was a heading renamed?');
  }
  return start + i;
}

/** True for the template's "###" and "###,###" example numbers. */
function isPlaceholder_(value) {
  return /^#[#,]*$/.test(String(value));
}

/** BLENDED -> Blended; FOURTEEN_MONTHS -> 14 months. */
function readable_(text) {
  const numbers = {
    'TWO': '2', 'FOURTEEN': '14', 'TWENTY_SIX': '26', 'THIRTY_EIGHT': '38', 'FIFTY': '50'
  };
  const words = String(text || 'not stated')
    .replace(/^([A-Z_]+)_MONTHS$/, (all, n) => (numbers[n] || n) + ' MONTHS')
    .replace(/_/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function formatDate_(date, pattern) {
  return Utilities.formatDate(date, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), pattern);
}

function addOnce_(list, value) {
  if (list.indexOf(value) === -1) list.push(value);
}

/** First ten names, then "and N more". */
function shortList_(names) {
  return names.slice(0, 10).join(', ') + (names.length > 10 ? ', and ' + (names.length - 10) + ' more' : '');
}