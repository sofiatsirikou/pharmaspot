# PharmScreen

**Live demo: https://sofiatsirikou.github.io/pharmaspot/**

*Κάθε φαρμακείο, μια οθόνη. Κάθε οθόνη, μια ευκαιρία. / Every pharmacy, a screen. Every screen, an opportunity.*

PharmScreen is a marketplace for advertising on the digital screens inside Greek pharmacies.
Pharmaceutical and health-product companies build their own spots from templates, choose
which pharmacy screens will show them and pay for airtime. Pharmacies approve what plays on
their screens and earn a fee. Before a spot can air, the platform checks it against the Greek
and EU advertising rules for products sold in pharmacies.

It is a university project. Everything runs in the browser: there is no backend, no
database and no account to create. You sign in with one of the ready-made demo accounts.

> All companies, pharmacies, products and figures in the demo are fictional.
> The compliance check is a screening aid, not legal advice.

## A five-minute tour

The site opens on the **sign-in page**. Each side of the marketplace has its own account and
sees only its own pages:

| Account | E-mail | What it is |
| --- | --- | --- |
| Network administrator | `admin@pharmscreen.example` | owns the platform and sells the airtime: reviews every spot, sets the prices |
| Advertiser (5 companies) | `marketing@<company>.example`, for example `marketing@kyklos.example` | buys airtime: makes spots, books screens, pays |
| Pharmacy (28 pharmacies) | `<pharmacy>@farmakeia.example`, for example `volos@farmakeia.example` | approves what plays on its screens and earns a space fee |

The password of every demo account is **`demo2026`**. You do not have to type any of this: the
sign-in page lists the accounts, and "Fill in" writes the one you pick into the form. To
change side, sign out (button next to the account name in the header) and sign in with another
account. The interface is in Greek; the **English** button in the header switches everything.

1. **Advertiser** (sign in as *Kyklos Labs*): the overview shows a live screen playing your
   spot. Open **Studio** and any spot, then type a banned claim into the headline, for example
   «θεραπεύει» ("cures"): the rule check flags it with its legal reference and the spot can no
   longer be booked. "Remove the phrase" fixes it; the ad coach has one-click fixes too.
2. **Studio > New spot**: try *Prescription-only medicine*. It is blocked, with the legal
   reference. Pick another category and a template; upload a picture or a video.
3. **Book screens**: filter the network, select screens, change the frequency and the dates
   and watch the price move. Tick the attestations and submit.
4. **Administrator** (sign out, sign in as the administrator): open the review queue, look at
   the spot and the findings, approve.
5. **Pharmacy** (sign in as one the campaign asked for): accept or decline the request.
6. **Advertiser** again: pay (a demo payment), then open the player of a screen. Speed it up
   to 20× and see the plays being counted on the campaign page.

Pages that wait for another side have a "sign in as …" shortcut that opens the sign-in form
with that account filled in. "Reset demo data" (menu at the top right, and in the footer)
brings everything back.

**About the sign-in.** It is a demo. A static site has no server that could keep a password
secret, so the accounts and their shared password are printed on the sign-in page. Signing in
separates the three sides of the marketplace; it does not protect data. Nothing you type is
sent anywhere, and the password is never written to storage.

## The idea and the business model

Pharmacies have attentive visitors and, more and more, a screen behind the counter. Today that
screen mostly shows whatever the pharmacist loaded on a USB stick. Companies that sell through
pharmacies want to be on it, but pharmacy advertising is heavily regulated and no one wants to
be the one who aired an illegal claim.

PharmScreen sells **airtime with the rules built in**:

- **Advertisers** pay per screen, per week. The price depends on how many screens they book,
  how good each screen is, and how often the spot plays.
- **Pharmacies** receive 45% of the net price of their own screens. It is a fixed fee for the
  display space: it is set by the airtime booked and never depends on product sales.
- **The platform** keeps the rest, and earns it by doing the compliance work: banned categories
  cannot be created, mandatory notices are added automatically, risky wording is flagged with
  its legal reference, and a person reviews every spot before any pharmacy sees it.

## Features by role

### Everyone
- **Sign-in page** with an e-mail and password form, the demo accounts, and a live pharmacy
  screen. Each account opens only its own side; other pages redirect to its overview, and
  without an account only the sign-in page and the screen player are open.

### Advertiser
- **Overview**: a live screen playing your spot, key figures, and a to-do list (pay, fix a
  spot, finish a draft, read a rejection note).
- **Creative studio**: 8 templates.
  - Text: big statement; three points; question and answer.
  - Image: text and product; full-screen image with band; product card.
  - Video: three-scene motion spot generated from your text with CSS animation (no file
    needed); your own uploaded video with a title band.
  - Editing: all texts, 8 colour palettes plus custom colours, alignment; picture upload with
    fit, zoom, position, brightness, contrast and saturation; 8 built-in pack-shot drawings;
    video upload with a shortcut from the studio, ready video ideas, checks on the file, trim and mute; spot length 10, 15, 20 or 30 seconds; preview in landscape
    and portrait inside a screen bezel, with a play button.
  - **Rule check** that runs as you type, with the legal reference of every finding and a
    one-click "remove the phrase".
  - **Ad coach**: a 0–100 readability score from fixed rules with one-click fixes (headline up
    to 7 words, about 2 words per second, text contrast of at least 4.5:1, a call to action, the
    product named, a calm tone, a visual present). It is a set of rules, not an AI model.
- **Campaign wizard**: pick a compliant spot; pick screens (filters by region, tier and
  position; tier, score breakdown, weekly views and weekly price for every screen; "select all
  shown"; screens that are full or whose pharmacy does not accept the category are disabled
  with the reason); frequency, dates and name with a live price panel; automatic check,
  attestations, submit. Drafts can be saved and resumed.
- **Exclusivity**: one company per product type in each pharmacy on the same dates. Screens of a
  taken pharmacy show as sold out in the wizard until that campaign ends.
- **Campaign page**: a 5-step progress bar, the price breakdown, each pharmacy's answer, the
  scheduled plays to date and the plays recorded in this browser.
- **Network** (map and table of every screen), **Pricing**, **Legal framework**.

### Pharmacy
- **My screens**: what plays now on each screen, its quality score, today's occupancy, and a
  link to the full-window player.
- **Requests**: accept or decline (with a reason) each approved campaign that asks for your
  screens, with the spot, the plan and your fee in front of you.
- **Earnings**: the fixed space fee per campaign and what has been earned to date.
- **Screen rental**: a screen can be rented from the platform (15 EUR a month, set by the
  administrator); the rent comes out of the pharmacy fee and never exceeds it.
- **Category preferences**: which product categories you accept, and which you accept
  automatically.

### Network administrator
- **Network figures**: screens by tier, occupancy, campaigns, revenue split.
- **Review queue**: the spot, the automatic findings and the advertiser's attestations;
  approve, or reject with a note.
- **Pricing parameters**: every number of the formula can be edited, and prices update
  everywhere (paid campaigns keep the price they were paid at).

### Screen player
`#/player/<screenId>` shows what that screen plays now, full window, in the screen's
orientation: the live spots interleaved by frequency with a few neutral health tips, a
progress bar, pause, and speed 1×, 5×, 20×. Every play that runs to the end is counted.

## How a screen is scored

Each pharmacy has one or two screens. A screen gets a quality score from 0 to 100:

| Part | Up to | How it counts |
| --- | --- | --- |
| Footfall | 45 | visitors a day; full points from 400 |
| Position | 20 | counter 20, waiting area 16, window 12 |
| Size | 10 | from 3 points (under 24″) to 10 (55″ and above) |
| Area type | 15 | near a hospital 15, city centre 13, shopping street 12, tourist 10, residential 8 |
| Opening hours | 10 | hours a week; full points from 84 |

**Tier A** from 72 points, **tier B** from 52, otherwise **tier C**. The breakdown is shown
wherever a screen is listed. Code: [`js/core/quality.js`](js/core/quality.js).

## How the pricing formula works

```
weekly price per screen = base (4.50 EUR)
                          × tier multiplier       (A 1.8, B 1.3, C 1.0)
                          × (plays per hour ÷ 4)  (2, 4, 6 or 12 plays per hour)
                          × duration multiplier   (10 s 1.0, 15 s 1.4, 20 s 1.8, 30 s 2.5)

total = sum over screens × number of weeks
        − volume discount (10+ screens 5%, 25+ 10%, 50+ 15%)
        + 24% VAT
```

- Every started week is billed in full.
- Each screen carries at most 1,200 ad-seconds per hour. A screen that is full on any day of
  the chosen dates cannot be booked.
- The pharmacy fee is 45% of the net price of that pharmacy's own screens.
- Estimated views = weekly screen audience × the share of visitors who see the spot at least
  once at that frequency, × weeks. It is an estimate, labelled as such; the cost per thousand
  views is derived from it.
- Prices are computed in integer cents, so half cents always round the same way.

Code: [`js/core/pricing.js`](js/core/pricing.js), tests: [`tests/pricing.test.js`](tests/pricing.test.js).
The **How pricing works** page explains the formula with the current parameters and has a live
calculator.

## How the compliance engine works

Every spot has a product category. The engine is a pure module
([`js/core/compliance.js`](js/core/compliance.js)) that takes a spot and returns a status
(`blocked`, `errors`, `warnings` or `pass`) and a list of findings. Each finding carries a
level, a message in both languages, the field and phrase that triggered it, and a short legal
reference. Text matching ignores Greek accents and letter case.

| Category | Result | What the engine does |
| --- | --- | --- |
| Prescription-only medicine | Blocked | A spot cannot be created. In every other category, text that seems to name a prescription medicine or active substance (semaglutide, insulin, antibiotics …) is an error, because indirect promotion is banned too. |
| Infant formula, first stage | Blocked | A spot cannot be created. |
| Non-prescription medicine (ΜΗΣΥΦΑ) | Allowed with conditions | Requires product name, active substance and information for correct use; minimum 10 s. Adds, with no way to remove them, the badge «Διαφήμιση φαρμάκου» and the notice of the Ministry of Health and EOF. Errors for: guaranteed effect or "100%", "no side effects", superiority over other treatments, "no need for a doctor", recommendations by doctors, pharmacists or celebrities, safety because it is "natural". Warnings for addressing children and for price offers. Three attestations at submission. |
| Food supplement | Allowed with conditions | Requires the EOF notification number. Adds the line «Συμπλήρωμα διατροφής. Δεν υποκαθιστά μια ισορροπημένη διατροφή. …». Errors for claims to prevent, treat or cure disease, or to replace a balanced diet. |
| Cosmetic | Allowed | Error for therapeutic claims; warning for absolute or "clinically proven" claims. |
| Medical device | Allowed | CE attestation; error for misleading claims. |
| Parapharmacy | Allowed | General rule: the message must not mislead. |
| Health awareness, no product | Allowed with conditions | Only if no product or substance is named; the company name appears as supporter. |
| Every category | | Error if the text promotes the pharmacy itself or its offers. |

Two more layers sit on top of the engine: the advertiser's attestations (things software cannot
see, such as a marketing authorisation) and the administrator's review. The seeded campaign
*Magnesium Night* shows why: it passes the automatic check and is still rejected by a person.
Every ready-made spot in the demo passes the check; to see an error, type a banned claim into
one of them (step 1 of the tour).

The **Legal framework** page summarises the rules with links to the sources (Directive
2001/83/EC, Joint Ministerial Decision 32221/2013, EOF guidance, Regulations 1924/2006,
1223/2009, 655/2013, 2017/745, 2016/127, Presidential Decree 340/1993).

Tests: [`tests/compliance.test.js`](tests/compliance.test.js).

## Run it locally

No build step and no dependencies to install.

```bash
# serve the folder (ES modules need http, not file://)
python3 -m http.server 8000
# then open http://localhost:8000/

# unit tests for the rule modules (Node 18 or newer)
node --test
```

## How it is built

- Plain HTML, CSS and JavaScript (ES modules). `index.html` sits at the repository root.
- Relative paths everywhere and hash routing (`#/home`, `#/studio` …), so the site works from
  `/<repo-name>/` on GitHub Pages and a refresh never returns a 404. `.nojekyll` is present.
- All data lives in the browser. Demo data is seeded on the first visit and saved in
  `localStorage` under the versioned key `pharmaspot:v2` (data saved by an earlier version is
  discarded). Uploaded pictures are scaled down and stored as data URLs; uploaded videos go to
  IndexedDB.
- Sign-in is checked by a pure module (`js/core/auth.js`) against the demo accounts, which are
  derived from the demo data: one for the owner, one per company, one per pharmacy.
- Campaign dates are seeded relative to today, and seeded campaigns you have not touched move
  with the calendar, so some campaigns are always live.
- One renderer draws a spot everywhere: thumbnails, the editor preview and the screen player.
  Every size inside a spot is a CSS container query unit, so the same markup is sharp at
  160 px and at full window.
- The rule modules (`js/core/`) are pure functions with no DOM access, tested with `node --test`.
- External resources: OpenStreetMap tiles for the map (requested with the referrer policy
  `strict-origin-when-cross-origin`, which the tile servers require). Leaflet 1.9.4 and the
  typeface Commissioner (SIL Open Font License) are vendored in `vendor/`.
- No `alert`, `confirm` or `prompt`: dialogs and toasts are part of the page. Responsive down to
  mobile widths, visible keyboard focus, reduced motion respected.

## File structure

```
index.html              entry point
favicon.svg
css/
  base.css              tokens, type, header and page frame
  components.css        buttons, forms, chips, tables, dialogs, toasts
  spot.css              the screen bezel and everything inside a spot
  views.css             page layouts
js/
  app.js                start-up, header, account and sign-out, language, rendering
  router.js             hash routing
  i18n.js               Greek / English and number, money and date formats
  store.js              application state, localStorage, all actions
  seed.js               fictional demo data
  media.js              picture scaling, videos in IndexedDB
  spot.js               the spot renderer and the pack-shot drawings
  player.js             the play loop of a screen
  ui.js                 icons, dialogs, toasts, shared fragments
  core/                 pure rule modules (no DOM)
    quality.js          screen quality score and tiers
    pricing.js          price formula, volume discount, VAT, pharmacy fee
    compliance.js       advertising rules per product category
    coach.js            readability rules and one-click fixes
    schedule.js         campaign phases, screen inventory, play loop
    auth.js             demo accounts and the sign-in check
    templates.js        the 8 spot templates
    dates.js, text.js   helpers
  views/                one module per group of pages
    login.js home.js advertiser.js wizard.js studio.js network.js
    pricing.js legal.js pharmacy.js admin.js playerview.js parts.js
tests/                  node --test
  pricing.test.js compliance.test.js coach.test.js quality.test.js schedule.test.js
  auth.test.js
vendor/
  leaflet/              Leaflet 1.9.4 (BSD-2-Clause)
  fonts/                Commissioner (SIL OFL 1.1)
```

## Disclaimer

Every company, pharmacy, product, person and number in this demo is fictional; any resemblance
to real ones is coincidental. The compliance check screens wording against rules that name it
explicitly. It does not judge context, pictures or documents, the rules change, and it is not
legal advice. Before real advertising airs anywhere, legal review is needed and, where the law
requires it, notification to the National Organisation for Medicines (EOF). The sign-in is a
demo as well: it is not a security feature.
