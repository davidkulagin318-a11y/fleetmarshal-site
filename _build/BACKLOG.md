# Fleet Marshal site: page backlog

Written 2026-12-10 from a research session. The weekly page task reads this file, builds the next
unticked item whose facts it can verify, and ticks it off.

## Rules
- One page a week at most. If the facts cannot be confirmed from the vendor's own pages or a statute,
  write nothing that week and say why.
- Every competitor fact needs a source link and an "as of" date. Neutral wording. No "scam" or "trap".
- "We make Fleet Marshal, so weigh that." near the top of every comparison.
- Legal pages cite the statute from the legislature's own site and carry the not-legal-advice line.
- Never invent customers, reviews or statistics. Fleet Marshal is not the cheapest; never claim it.
- Pages that name a competitor or state the law go on a branch with a pull request, not straight to main.
- Page format and classes: see the comment at the top of _build/build.py and the pages in _build/pages/.

## Done (2026-12-10)
See _build/pages/ for everything already written (trade pages, guides, tools, comparisons, two cancel guides).

## Next, in order
- [ ] guides/cancel-azuga-contract (only if Azuga's own terms can be opened; its pricing page says "No contracts required" while third parties report 36 months)
- [ ] guides/cancel-motive-contract (needs Motive's published cancellation policy)
- [ ] guides/cancel-gps-trackit-contract (GPS Trackit merged into Zonar in Dec 2024; check current terms)
- [ ] guides/cancel-teletrac-navman-contract
- [ ] laws/ hub + first 10 states: FL, NJ, TX, CA, IA, NY, CT, GA, NC, IL (statute text from each legislature's site)
- [ ] for/electrical (DONE 2026-12-23), for/roofing (DONE 2026-12-30), for/pressure-washing, for/mobile-mechanic, for/remodeling
- [ ] compare/ pages for vendors not yet covered (Azuga, Motive, GPS Trackit, ClearPathGPS, Spytec/Hapn, Momentum IoT)
- [ ] tools/truck-maintenance-schedule (intervals from manufacturer schedules; David reviews as a mechanic)
- [ ] /es/ Spanish versions of the four most-visited pages (needs a native read)

## The 40 page targets


Ranking logic: weak SERP x buying intent x uses something Fleet Marshal uniquely has. URL slugs are suggestions (folders with `index.html` work on GitHub Pages).

| # | Page | Target query | Why it can win |
|---|---|---|---|
| 1 | `/cancel/verizon-connect/` | cancel / get out of Verizon Connect contract | Mismatched SERP; official steps exist to cite; prefilled link into `switch.html` |
| 2 | `/cancel/samsara/` | cancel Samsara contract, Samsara auto renewal | Weak SERP |
| 3 | `/cancel/azuga/` | cancel Azuga | Only a wrong template ranks |
| 4 | `/cancel/motive/` | cancel Motive fleet contract | Motive publishes a cancellation policy to cite |
| 5 | `/cancel/gps-trackit/` | GPS Trackit cancel contract | BBB page is the main result |
| 6 | `/cancel/teletrac-navman/` | Teletrac Navman early termination | Niche, uncontested |
| 7 | `/tools/contract-buyout-calculator/` | fleet tracking early termination fee calculator | One Step's estimator is buried in a blog post |
| 8 | `/guides/fleet-tracking-auto-renewal/` | fleet tracking contract auto renewal notice | Notice-window table by provider, each row sourced |
| 9 | `/tools/gps-tracking-policy/` | employee GPS tracking policy template | State-aware + English/Spanish beats all three incumbents |
| 10 | `/guides/proof-of-service-lawn-care/` | customer says we didn't show up lawn care | Weak SERP; product screenshot is the answer |
| 11 | `/laws/` hub | GPS tracking laws company vehicles by state | Clean table + per-state links |
| 12 | `/laws/florida/` | legal to track company vehicles Florida | Home state; felony change in 2024 is a hook |
| 13 | `/laws/new-jersey/` | NJ GPS tracking employee notice | Only state with a vehicle-specific written-notice law |
| 14 | `/laws/texas/` | Texas | SERP is law-firm PDFs |
| 15 | `/laws/california/` | California | High population |
| 16 | `/laws/iowa/` | Iowa | Second home state (rule not yet researched) |
| 17 | `/laws/new-york/` | New York | Notice statute confusion to clear up |
| 18 | `/laws/connecticut/` | Connecticut | Law changed Oct 1, 2026 |
| 19 | `/guides/can-my-boss-track-my-work-truck/` | can employer track company truck after hours | Employee-side query; "off the clock is off the map" is the natural answer |
| 20 | `/guides/telling-your-crew-about-gps/` | how to tell employees about GPS tracking | Crew pushback was a top complaint in the earlier pain-point research |
| 21 | `/alternatives/verizon-connect/` | Verizon Connect alternative small business | Pairs with #1 |
| 22 | `/alternatives/samsara/` | Samsara alternative for contractors | Needs the 1–15 truck framing |
| 23 | `/alternatives/linxup/` | Linxup alternative | Linxup dispatch is a paid add-on |
| 24 | `/alternatives/one-step-gps/` | One Step GPS alternative with crew app | Be honest: they are cheaper for dots |
| 25 | `/alternatives/bouncie/` | Bouncie for business | Consumer tracker vs job tool |
| 26 | `/alternatives/force-fleet-tracking/` | Force fleet tracking alternative | Named by US Chamber as the low-cost pick |
| 27 | `/prices/` | fleet tracking prices 2026 | Every published price in one dated table; refreshed monthly |
| 28 | `/lawn-care/` | GPS tracking for lawn care trucks | First outbound target; seasonal pause |
| 29 | `/tree-service/` | tree service fleet tracking | No dedicated competitor page found |
| 30 | `/septic/` | septic truck GPS tracking | Same |
| 31 | `/garage-door/` | garage door company GPS | Same |
| 32 | `/pest-control/` | pest control truck tracking | Proof of service angle |
| 33 | `/landscaping/` | landscaping crew tracking app | Crew-app intent |
| 34 | `/plumbing/` | fleet tracking for plumbers (no ServiceTitan) | "For shops that don't run a field-service platform" |
| 35 | `/hvac/` | HVAC fleet tracking small | Same angle |
| 36 | `/tools/idle-cost-calculator/` | truck idle cost calculator | No interactive light-truck tool ranks |
| 37 | `/tools/maintenance-schedule/` | F-150 / Silverado / Transit work truck maintenance schedule | Founder is a diesel mechanic; Fleetio gates theirs |
| 38 | `/guides/seasonal-fleet-tracking/` | pause GPS tracking off season | Unique feature; snow/lawn |
| 39 | `/es/` (Spanish home + 3 pages) | rastreo GPS para camionetas de trabajo | UNVERIFIED demand; no Spanish competitor pages seen |
| 40 | `/guides/fleet-tracking-for-3-trucks/` | fleet tracking for 2–5 vehicles | Small-count modifier; real cost math |

Deliberately left out: IRS mileage log template, generic ROI calculator, "best fleet tracking" listicle on own site, "[brand] reviews" pages.



## Which templates are safe to repeat


| Template | Pages | Verdict | Unique data each page must carry |
|---|---|---|---|
| **Competitor x cancel guide** | 8–10 | **Build first.** | Provider's own cancellation steps with link; notice window; auto-renew behaviour; ETF wording; support phone; BBB complaint count with date; prefilled `switch.html?provider=…&notice=…` button; "last checked" date |
| **Competitor x alternative** | 10–12 | Build, but each must be hand-shaped | Dated price with link to the vendor page; contract term; hardware ownership; crew app yes/no; 5-truck three-year cost; an honest "stay with them if…" paragraph |
| **State law** | 50 + hub | Build in waves (10, then 40) | Statute cite + link to the legislature's text; who may consent; employer notice rule; penalty; personal-vehicle warning; sample notice in English and Spanish; "last verified" date; plain not-legal-advice line |
| **Trade** | 12–13 | Build; one page per trade | Trade-specific day (stops per day, seasonality, take-home trucks), one real screenshot per trade, trade association link, the one problem that trade searches for |
| **Trade x problem** | ~10 only | Only where a real query exists | Lawn + proof of service, snow + storm timestamps, pest + license/proof, septic + route history. Skip the rest |
| **Trade x state law** | 0 | **Do not build.** The law does not vary by trade; 650 near-duplicates is exactly what Google's scaled-content policy targets (policy recalled from prior knowledge, not re-read today) |
| **City pages** | 0 | Do not build. Doorway pages for a product shipped by mail |

Cancel-guide source facts already verified today (reuse these):

| Provider | Verified facts | Source |
|---|---|---|
| Verizon Connect | Cancel by phone, via account manager, or the Customer Portal "Contracts and subscriptions" tab; auto-renews 60–90 days before end date; early exit billed as a "buyout", typically the remaining total contract value; unplugging a device does not stop billing. Support 800-906-9545 / 844-617-1100 | https://reveal-help.verizonconnect.com/hc/en-us/articles/17190169888787 |
| Verizon Connect | 228 BBB complaints in 3 years, not accredited; themes: auto-renewal, failed cancellations, buyout fees | BBB profile page (Rolling Meadows, IL), fetched today |
| Samsara | Renewal questions go to renewals@samsara.com; 15 days' written notice to cancel payment authorization; 1.5%/month late fee (terms last updated March 2024) | https://samsara.com/legal/express-order-terms |
| Samsara, Motive, Azuga, Teletrac Navman | Terms, ETF and notice windows as compiled by One Step GPS (competitor source — re-verify each against the provider's own terms before publishing) | https://www.onestepgps.com/blog/early-termination-fees-fleet-gps-contracts |

State facts verified today (secondary sources; confirm against statute text before publishing):

| State | Rule as reported | Source |
|---|---|---|
| Florida | Fla. Stat. 934.425; tracking another person's property without consent became a third-degree felony Oct 1, 2024; vehicle owners/lessees exempt; no driver-notice requirement for company-owned vehicles | https://www.recordinglaw.com/us-laws/gps-tracking-laws/florida-gps-tracking-laws/ (reviewed Sept 28, 2026) |
| New Jersey | N.J.S.A. 34:6B-22: written notice before using a tracker in any vehicle an employee drives, company-owned included | https://spytec.com/blogs/news/employee-gps-tracking-laws-by-state (updated Dec 8, 2026) |
| Connecticut, Maine, New York, Delaware | Monitoring-notice laws; Maine exempts employer-owned vehicles; NY and DE statutes do not name vehicle GPS | Same Spytec page |
| Texas, California, Tennessee, Michigan | Owner/lessee consent is the test, which the employer satisfies for its own trucks | https://www.freightwaves.com/checkpoint/gps-tracking-laws (updated Feb 27, 2026) |
| Rhode Island | Consent of driver and passengers, with a business-fleet exception | Spytec page |

