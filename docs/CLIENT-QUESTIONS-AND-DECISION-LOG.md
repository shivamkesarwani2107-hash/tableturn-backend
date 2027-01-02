# Sunset Shacks — Client Questions and Decision Log

**Source:** Sunset Shacks LLP BRD v1.0, LV/DEL/BRD/2026-243  
**Client contact:** Marissa Fernandes, via LogicVeda Team Workspace  
**Rule:** Do not silently resolve an open point. Record the client's written answer and date here before implementing the affected business rule.

## Consolidated questions for the client

| ID | BRD reference | Question | Owner in BRD | Blocks |
|---|---|---|---|---|
| Q-01 | §15 Open point 1 | For menu rows where HAPPY_HOUR_PRICE is exactly `HH` but has no numeric price, should the item be excluded from Happy Hour, use a specified fixed discount, or follow another rule? Please provide the exact price/discount per affected item. | Steve D'Souza | Menu import and Happy Hour pricing |
| Q-02 | §15 Open point 2 | When a guest makes a part payment, should the tab remain open with the unpaid balance? Please confirm settlement and receipt behaviour. | Marissa Fernandes | Payment and tab state |
| Q-03 | §15 Open point 3 | Confirm GST rates and tax treatment for Food, Bar and Beach rentals. BRD says menu prices exclude GST, but does not provide confirmed rates. | Joaquim Fernandes | Server totals, bill and day close |
| Q-04 | §15 Open point 4 | Can foreign guests pay in a currency other than INR? If yes, which currencies, conversion source/time and rounding rule should apply? | Marissa Fernandes | Payment model and receipt |
| Q-05 | §8 existing data | The final workbook has now been supplied and inspected. Please approve the row-level correction policy for six blank base prices, 28 `HH` markers without numeric prices, unresolved GST cells, and the five exact duplicate code pairs. | Marissa / client | Menu/staff import and acceptance |
| Q-06 | §9 printed documents | Please provide the complete kitchen/cashier slip formats if separate from the supplied tab-bill sample. | Marissa Fernandes | Print templates |
| Q-07 | Annexure A.4 | The team currently has two GitHub repositories (frontend and backend), while the BRD requires one repository and reviewed PRs. Please confirm the team-approved monorepo location/migration plan. | Team Lead / LogicVeda | Repository/review workflow |

## Decision log

No written client answers have been supplied to this repository yet. The source workbook is now available to the team; the unresolved workbook corrections are listed in Q-05 and must be approved before affected rows are activated.

| Date | ID | Client answer (verbatim or faithful summary) | Implemented in | Approved by |
|---|---|---|---|---|
| — | — | Pending | — | — |

## Confirmed rules from BRD v1.0

- Four shacks: Calangute, Baga, Anjuna, Morjim.
- Each shack has approximately 25 tables and 40 sunbeds; each has bar, kitchen and tandoor. Baga and Calangute also have pizza ovens.
- One open tab per table or sunbed.
- Prices exclude GST.
- Happy Hour: 4:00 pm through 6:59 pm, bar items with a numeric Happy Hour price, based on the time each item is added to the tab. 7:00 pm is not eligible.
- Full-day sunbed rental remains charged once when its tab moves to a table.
- Tabs carried past closing remain open on the next business day.
- Nothing is deleted; voids use reasons: guest changed mind, wrong entry, item not available, spilled, other (note required).
- Voiding an item after it reached a station requires manager approval and a reason.
- A tab open over six hours is flagged to manager (Should Have).
- Payment methods in BRD: cash, card, UPI.
- Captain should be able to add a beer in no more than three taps.
- Target load: Baga sunset rush about four orders/minute; no more than 60 staff signed in simultaneously.
- Menu import acceptance: repeat import yields same result and row report accounts for exactly 128 menu rows and 74 staff rows.

## Workbook audit (source supplied 2 January 2027)\n\n- MENU: 128 data rows, 8 columns. Five repeated codes (SS033, SS079, SS097, SS109, SS122); each repeated pair is an exact duplicate. Six base prices are blank. 28 Happy Hour cells contain `HH` without a numeric value. GST cells include 5%, 18%, 18, GST and blank.\n- STAFF: 74 data rows, 5 columns. 21 TYPE cells are blank. Staff records contain no names, email addresses or passwords, so login accounts cannot be provisioned from this sheet alone.\n- Read me: Baga and Calangute food/bar prices are ₹40 higher; workbook rows already contain outlet-specific prices, so do not add ₹40 again. Beach GST note says to check with Marissa and is not approval.\n\n## Acceptance checklist

- [ ] Cross-company record access returns not found.
- [ ] 6:59 pm eligible bar item receives its stored HH price; 7:00 pm does not.
- [ ] Tab transfer sunbed 12 → table 4 preserves every item and original order time.
- [ ] Three-way split reconciles to the original amount and GST.
- [ ] Sold-out kingfish at Anjuna blocks new orders there.
- [ ] Station reconnect after two minutes returns every ticket.
- [ ] Day close reconciles tabs and payments.
- [ ] Actual menu/staff workbook imported twice with 128/74 row accounting.
- [ ] Client walkthrough passes.
