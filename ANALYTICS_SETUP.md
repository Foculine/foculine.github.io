# Foculine analytics setup

Status: **built and tested locally with test IDs and a stubbed Google script. Not yet tested against your real Tag Manager container or GA4 property.** Your Tag Manager container ID is already in `analytics.js`, but **no data reaches GA4 until you build the tags in step 3.**

## 1. Files

| File | Change |
|---|---|
| `analytics.js` | **New.** Consent banner, Tag Manager / GA4 loader, all event tracking, UTM forwarding. The only place the container or Measurement ID goes. |
| `index.html` | Edited: extra metadata (robots, social tags), a comment marking where the Search Console tag goes, updated footer wording, Privacy and Cookie settings links, one `<script src="analytics.js" defer>` line. No visual redesign. |
| `style.css` | Appended: styles for the consent banner and the privacy page. Existing rules untouched. |
| `privacy.html` | **New.** Plain-language privacy notice (the banner links to it). |
| `sitemap.xml` | **New.** Lists the home page and privacy page. |
| `robots.txt` | **New.** Allows crawling and points to the sitemap. |
| `ANALYTICS_SETUP.md` | **New.** This file. |

Not touched: the kit, the free ZIP and PDF, `404.html`, fonts and images. `index.html` already had a canonical URL (`https://foculine.github.io/`), which is kept.

Upload all 7 files to the repository root (the site uses a flat layout).

## 2. Tag Manager (default) or direct GA4

`analytics.js` runs **exactly one** of two modes, set at the top of the file:

| Mode | When | What it does |
|---|---|---|
| **Google Tag Manager** (shipped) | `gtmId: 'GTM-5CF2S6RF'` | After consent, loads your container and pushes each event to `dataLayer`. You build the GA4 tags in GTM (section 3). |
| Direct GA4 | `gtmId: ''` and `measurementId: 'G-...'` | After consent, loads `gtag.js` and sends events straight to GA4. No GTM needed. |

If both IDs are set, Tag Manager wins and `gtag.js` is not loaded, so GA4 can never be installed twice. If both are empty, the script does nothing: no banner, no Google request, no storage.

**Do not paste the Google tag snippet from Tag Manager into `<head>`.** That would load Google before the visitor consents and would load it twice. `analytics.js` already loads your container (`GTM-5CF2S6RF`) correctly, only after Accept.

Also: fill in the contact line in `privacy.html` (the highlighted placeholder) before going live. If you ever add another Google install to the site, keep only one; the script skips loading its own copy if it finds one already on the page.

## 3. Build the GA4 tags in Tag Manager (required)

Open container `GTM-5CF2S6RF` at tagmanager.google.com. The site only sends events to the container; the container decides what goes to GA4.

1. **Google tag / GA4 Configuration:** create a tag with your GA4 **Measurement ID** (`G-...`, from GA4 → Admin → Data streams). Trigger: **Initialization - All Pages**. This sends `page_view`. Under its settings, turn off Google signals and ad personalisation.
2. **Data Layer Variables** (type *Data Layer Variable*, same name as the key): `button_location`, `destination`, `product_id`, `product_name`, `file_type`, `faq_question`, `faq_position`, `section_name`, `section_id`, `social_network`, `view_location`.
3. **One trigger:** type *Custom Event*, event name `^(click_buy|click_free_challenge|click_faq|scroll_depth|view_product|click_social)$`, with **Use regex matching** ticked.
4. **One GA4 Event tag:** configuration tag from step 1, **event name `{{Event}}`**, trigger from step 3, and the variables from step 2 as event parameters (parameter name = variable name).
5. **Preview** the container (Tag Assistant) and test as in section 7, then click **Submit** to publish. Nothing is live until the container is published.
6. If the container already holds other tags (ads, remarketing, pixels), review them. They would run for consenting visitors too.

## 4. Events

`page_view` comes from the Google tag in your container (step 3.1). The site sends no custom `page_view`, so it is counted once. In Tag Manager mode each event below is pushed as `dataLayer.push({event: '<name>', ...parameters})`. Nothing is sent before the visitor accepts.

| Event | Fires when | Parameters |
|---|---|---|
| `page_view` | Page loads after consent (Google tag, automatic) | Google defaults, including campaign UTMs from the URL |
| `view_product` | Pricing panel is at least 50% visible. Once per page view | `product_id`, `product_name`, `view_location` |
| `click_buy` | Any link to Gumroad is clicked | `button_location`, `destination` (`gumroad_checkout`), `product_id` |
| `click_free_challenge` | Free ZIP or PDF link is clicked (not the `#free` scroll link) | `button_location`, `destination` (file name), `file_type` |
| `click_faq` | An FAQ item is opened. Once per item per page view | `faq_question`, `faq_position` |
| `scroll_depth` | A section is reached: `kit`, `compare`, `pricing`, `faq`. Once each per page view | `section_name`, `section_id` |
| `click_social` | A link to Facebook, Instagram, LinkedIn, X, YouTube, TikTok or Pinterest is clicked. **No social links exist on the site yet**, so it is ready but dormant | `social_network`, `button_location`, `destination` (no query string) |

`button_location` values: `header`, `hero`, `free_band`, `comparison_table`, `pricing_panel`, `mobile_bar`, `footer`.

Rules built in: repeat clicks on the same button within 1 second count once; FAQ and section events fire once per page load; no parameter contains personal data.

**The site never sends `purchase`, `refund`, `begin_checkout`, `add_to_cart` or `view_item`.** A button click is not a sale, and this static site cannot confirm payment.

## 5. Consent

- A banner asks the first time. Accept and Decline are equal in size and prominence.
- Google's script (your Tag Manager container, or `gtag.js` in direct mode) is only requested after **Accept**. If the visitor declines (or ignores the banner), nothing is loaded or recorded, and clicks are not queued for later.
- The choice is saved in the browser (`localStorage`, key `foculine_consent_v1`). A **Cookie settings** link in the footer reopens the choice. Declining later removes the `_ga` cookies this site set and stops recording. In Tag Manager mode, withdrawing consent reloads the page so the container is no longer loaded.
- Google signals and ad personalisation are turned off, and ad storage is denied.
- The consent mechanism is a simple, honest implementation, not a certified consent platform. See limitations.

## 6. Marketing attribution (UTMs)

GA4 reads `utm_source`, `utm_medium`, `utm_campaign` and `utm_content` from the landing URL automatically, so campaign traffic is attributed in **Reports → Acquisition → Traffic acquisition** (Session source / medium). Use consistent lowercase tags:

| Traffic | Example link |
|---|---|
| Facebook | `https://foculine.github.io/?utm_source=facebook&utm_medium=social&utm_campaign=launch&utm_content=post1` |
| Instagram | `...?utm_source=instagram&utm_medium=social&utm_campaign=launch&utm_content=story1` |
| LinkedIn | `...?utm_source=linkedin&utm_medium=social&utm_campaign=launch&utm_content=post1` |
| Google ads | `...?utm_source=google&utm_medium=cpc&utm_campaign=launch&utm_content=ad1` |
| Direct | No tags needed; GA4 labels it `(direct) / (none)` |

If the visitor has accepted analytics, these four tags are also added to the Gumroad buy links, so the Gumroad visit can be matched to the campaign. The base checkout URL and `?wanted=true` are unchanged. Links are restored if consent is withdrawn.

## 7. Verify in GA4 (Realtime and DebugView)

1. Add your real ID and publish.
2. **Tag Manager mode:** in Tag Manager click **Preview**, enter `https://foculine.github.io/`, and click **Accept analytics** on the site. The container only loads after Accept, so Preview connects after that. In the Preview pane you should see your events arrive and your GA4 tags fire. **Direct mode:** open `https://foculine.github.io/?ga_debug=1` and Accept (`ga_debug=1` turns on GA4 debug mode). If Preview does not connect, rely on DebugView.
3. **Realtime** (GA4 only receives data once the tags in step 3 are published): GA4 → Reports → Realtime. You should appear within about a minute, with `page_view`.
4. **DebugView:** GA4 → Admin → DebugView (under Data display). Select your device and click the buy button, a free download, an FAQ item, and scroll down. You should see `click_buy`, `click_free_challenge`, `click_faq`, `scroll_depth` and `view_product`, each once.
5. Optional: in Admin → Custom definitions, register `button_location`, `destination`, `section_name` and `file_type` as **event-scoped custom dimensions** so they appear in reports. Standard reports take up to about 24 hours.
6. In Admin → Events you can mark `click_buy` as a key event. Mark `purchase` as a key event once Gumroad's purchases arrive.

## 8. Gumroad checkout tracking

Source: Gumroad's own article, [Third-party analytics](https://gumroad.com/help/article/174-third-party-analytics).

Per that article, Gumroad supports GA4 and sends **`view_item`, `add_to_cart` and `purchase`** from its own pages to the property whose Measurement ID you enter. The site cannot do this for you.

1. **Gumroad:** open the Third-party analytics settings and enter the **same** GA4 Measurement ID in the Google Analytics Property ID field. Follow the exact menu path in Gumroad's article.
2. **GA4 cross-domain:** Admin → Data streams → your web stream → **Configure tag settings → Configure your domains**. Add `foculine.github.io` and `gumroad.com` (match type *contains*). `analytics.js` also passes `gumroad.com` to the Google tag's linker, so links to Gumroad carry a `_gl` parameter.
3. Optional: Admin → Data streams → Configure tag settings → **List unwanted referrals**, add `gumroad.com` so returning buyers are not counted as a new referral.

How the funnel maps to events:

| Journey step | Event | Sent by |
|---|---|---|
| Website visit | `page_view` | This site |
| Product button click | `click_buy` | This site |
| Gumroad checkout visit | `view_item` (page view on Gumroad) | Gumroad |
| Started checkout | `add_to_cart` ("I want this!" click) | Gumroad |
| Successful purchase | `purchase` | Gumroad, after the sale |
| Refund | Not supported | See limitations |

Debugging note (from Gumroad's article): Gumroad's snippets run from `gumroad-analytics.com`, so the newer web Tag Assistant may miss them. Use GA4 Realtime and DebugView instead, and trust Gumroad's own sales numbers over Google's when they differ.

## 9. Google Search Console

**The DNS record Google offered (`google-site-verification=...`) cannot be used here.** It must be added as a TXT record in the DNS settings of a domain you own, and `foculine.github.io` belongs to GitHub, so you have no DNS to edit. (If you later buy a custom domain, you can use that DNS value then. It is not needed on the site and is not stored in the repo.)

Use a **URL prefix** property instead:

1. Go to [Search Console](https://search.google.com/search-console) → Add property → **URL prefix** → `https://foculine.github.io/`.
2. Choose **HTML tag** verification. Google gives you a tag like `<meta name="google-site-verification" content="...">`. This token is *different* from the DNS one. Paste it into `index.html` on the line marked in the comment near the top of `<head>`, publish, then click Verify. Alternative: the **HTML file** method, uploading the file Google gives you to the repo root.
3. Go to **Sitemaps** and submit `sitemap.xml`.
4. Use **URL inspection** on the home page to request indexing. Indexing can take days.
5. Optional: link Search Console to GA4 in GA4 Admin → Product links.

Already in place: canonical URL, `robots.txt`, `sitemap.xml`, robots meta tag, description, Open Graph and Twitter tags.

## 10. Known limitations

- **Consent means undercounting.** Visitors who decline or ignore the banner are not measured. Ad blockers also block Google. Treat numbers as a sample.
- **Nothing is recorded before consent, and not retroactively.** Sections already in view at the moment of acceptance are reported once; earlier scrolling is not.
- **Purchases and refunds come only from Gumroad.** This is a static site with no server, so it cannot verify payment. Gumroad's article does not mention refund tracking for GA. Refund reporting would need Gumroad's webhook ("Ping") sent to a backend you control, plus the GA Measurement Protocol with an API secret that must stay server-side. That is not possible on GitHub Pages alone.
- **Gumroad runs its own analytics** on its pages. Our banner cannot control that, and the privacy notice says so.
- **Cross-domain linking is configured but unverified.** It depends on the GA4 domain settings and on Gumroad accepting the linker parameter. If sessions split at checkout, Gumroad's own `purchase` events may show a different source. Test with a real visit.
- **Click to Gumroad can occasionally be lost** because the page navigates away. `transport_type: beacon` reduces this.
- **`view_product` is a custom event.** It is not the same as GA4's `view_item`, which Gumroad sends from its pages.
- **Storage:** the consent choice is per browser and device. If browser storage is blocked, the choice lasts for the page only and the banner will return.
- **Privacy page:** the contact line is a placeholder, and the text is a good-faith draft, not legal advice. Check what applies to you. Consider GA4's data retention (Admin → Data settings → Data retention) set to 14 months.
- **Your Tag Manager container is unverified.** I could not see its contents. Until the tags in step 3 are built and published, the site's events reach the container but nothing is forwarded to GA4. A container that already contains other tags will run them for consenting visitors.
- **Tag Manager mode needs a reload to withdraw consent**, because a loaded container cannot be unloaded.
- **Local tests used a stubbed Google script** (both modes). They prove what this site sends, not that your container or GA4 property receives or forwards it.

## 11. Testing checklist

Run after publishing with your real ID. Use a normal browser window with no ad blocker.

- [ ] Tag Manager container tags built and **published** (section 3)
- [ ] Site loads, styled, no console errors; before clicking anything, DevTools → Network shows **no** request to `googletagmanager.com` or `google-analytics.com`
- [ ] Banner appears on a fresh visit (try a private window); Accept and Decline look equally prominent
- [ ] **Decline**: reload shows no banner and no Google requests; the buy button still opens Gumroad
- [ ] **Accept**: exactly one `gtm.js?id=GTM-5CF2S6RF` request (direct mode: one `gtag/js?id=G-...`); DevTools → Application → Cookies shows `_ga` and `_ga_...`
- [ ] Realtime shows you; DebugView shows `page_view` once per load
- [ ] `click_buy` fires once per click from the header, hero, comparison table, pricing panel, footer and mobile bar
- [ ] `click_free_challenge` fires for the ZIP and the PDF, and not for the "Try the free challenge first" scroll link
- [ ] `click_faq` fires once per opened question; closing and reopening does not repeat it
- [ ] `scroll_depth` shows `kit`, `compare`, `pricing`, `faq` once each; `view_product` once
- [ ] Visit with `?utm_source=facebook&utm_medium=social&utm_campaign=test` and accept: GA4 shows `facebook / social`; the Gumroad button link now contains the four tags and still opens the correct product
- [ ] Footer **Cookie settings** → Decline removes the `_ga` cookies and stops new events
- [ ] No `purchase` event appears from the website. It appears only after a real (or Gumroad test) purchase, from Gumroad
- [ ] Make one low-value real or test purchase and check Gumroad's `purchase` event and its source in GA4
- [ ] `https://foculine.github.io/robots.txt` and `/sitemap.xml` open correctly; sitemap submitted in Search Console
- [ ] `privacy.html` contact line completed
- [ ] No secrets in the repo: the Measurement ID is public by design; never commit a GA API secret
