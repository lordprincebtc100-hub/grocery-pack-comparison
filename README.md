# Grocery Pack Comparison

[Open calculator](https://grocery-pack-comparison.humaneadage4096.chatgpt.site)

**Scenario** · You need 10% more food (rounded up to grams). The comparison keeps all other inputs fixed. Save plan downloads the current inputs and labels as unencrypted JSON. Open saved plan validates the file and recalculates results. Pinned comparisons are temporary.

Compare pack sizes to find the lowest checkout cost for the amount of food you need.

Enter the weight you need in grams, then add each pack’s weight and price. The calculator rounds up to whole packs of each size and shows the total price, cost per kilogram and leftover quantity. A larger bag can be cheaper per kilogram and still cost more today.

## Whole-pack rounding

At 400 g one pack costs 3.00. At 401 g the same option requires two packs, so a 500 g pack at 4.00 becomes cheaper.

[Calculation](site/engine.js) · [Regression test](tests/engine.test.js) · [Portfolio](https://github.com/lordprincebtc100-hub/data-analysis-portfolio)

## What you can do

Choose the cheaper whole-pack purchase. Includes an exact mixed-pack checkout optimiser, an itemised shopping list and savings versus the cheapest single-size purchase. Equal costs prefer less leftover weight, then fewer packs, then row order. Show every tied single-size winner, excess weight and cost per kilogram. Users can add, remove and edit rows, calculate, clear, load a worked example and print the result.

**Outside v1** — Coupons, stock feeds and shopping cart integration. No account, cloud sync or third-party integration.

## Acceptance example

Open the app and select **Try example**. These are fictional inputs for checking the calculation. Two 400 g packs cost 6.00 and leave 50 g extra. The larger pack costs less per kilogram but requires 6.50 at checkout.

The example passes when the headline reads **6.00**, all rows appear in the breakdown and editing any input hides the previous result. No adoption or impact figures have been assumed.

### Compare two options

Select **Pin for comparison** after calculating. Edit an amount or time, then calculate again. The pinned copy includes the original inputs and results. Print both together or remove the pinned copy. Clear and Try example replace both plans after confirmation. Reloading may discard the session. Check your print preview for clipped fields before sharing.

## Architecture and actual data model

```mermaid
flowchart LR
    User --> Form
    Form --> Validation
    Validation --> Engine
    Engine --> Report
    Report --> Print[Browser print dialog]
    Validation --> Errors[Correct invalid fields]
```

The HTTPS host serves static files only. The DOM holds one editable plan plus an optional read-only comparison with the fields below and 1–50 rows. Each row has an optional 45-character label and the numeric fields listed below. Position determines display order. These are the implemented local form fields. There are no database tables, persistent collections or external schemas.

| Plan field | Input |
|---|---|
| Target weight (g) | 1 to 1000000, up to 0 decimal places |

| Row field | Input |
|---|---|
| Pack weight (g) | 1 to 1000000, up to 0 decimal places |
| Price per pack | 0 to 1000000, up to 2 decimal places |

`site/engine.js` parses decimal text to scaled integers, validates ranges and calculates the report. `site/app.js` reads the form and renders text safely. Single-size comparison is linear in row count. The mixed-pack comparison uses dynamic programming over remaining target units, reduced by the greatest common divisor of listed pack weights. Runtime is O(target units × row count) and working space O(target units), bounded by the validated one-million-gram target and 50 options. All cost comparisons use integer cents; ties prefer least extra weight and then fewest packs.

**Trust boundary** — No login or backend. Anyone with access to the tab can read the plan. No app storage, analytics or submission endpoints. The host may log page requests. Browser history restoration and print files are outside the app’s control. Use a private device, avoid identifiers and protect printouts.

## Failure handling

Zero-price packs are valid. A partial pack always rounds up. Compare net weights in grams only. Missing fields, negatives, unsupported precision and out-of-range inputs block calculation. Use a decimal point without grouping separators. Row labels may repeat and each entry counts separately. Removing the last row leaves a blank row. Replacing an edited plan asks for confirmation.

No runtime API calls means no API quota or retry loop. If a static asset fails, restore connectivity and reload before entering data. For host HTTP 429 responses, respect Retry-After and avoid repeated refreshes. A failed print can be retried while the plan is open. Unsaved work can be lost on navigation.

## Phased build and verification

| Phase | Acceptance check |
|---|---|
| Setup | Serve site locally. The form opens on a phone and desktop without credentials. |
| Vertical slice | Run the worked example above, check every row and print preview. |
| Edge cases | Run npm test, clear a required field and check for an error. Cancel a reset and verify the entries remain. |
| Deployment | Publish only site over HTTPS. Repeat the example from the public URL, check the console and confirm the report prints. Roll back by redeploying the previous known good site folder. |

## Run and deploy

Use Node 22+ for tests and Python 3 for local hosting. There are no runtime dependencies.

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8080. For GitHub Pages select GitHub Actions under Settings → Pages, then run **Test and publish** manually from main. Pushes run tests only.

## Release and privacy

Check weights and checkout prices. Promotions, stock restrictions and delivery charges are excluded. Mixed packs assume all options are available in unlimited whole-pack quantities. See the [deployment, data handling and recovery checklist](RELEASE.md).

## Mix-and-match acceptance check

Enter a 1,000 g target, a 600 g pack at 3.00 and a 400 g pack at 2.50.
The cheapest single-size option costs 6.00, but one of each covers exactly
1,000 g for 5.50 — a 0.50 checkout saving. The new shopping list visibly identifies
both selections. Equal-cost solutions prefer less surplus, then fewer packs;
free packs are valid. Compare identical foods only and confirm shop availability.
This is a reproducible fictional comparison, not observed customer savings.
