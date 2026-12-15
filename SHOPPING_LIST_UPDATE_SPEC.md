# New Year Shopping List update

Update the original shopping list so people can go from planning a dish or drink in Menu to buying it at a specific store. Use the 2027 redesign for visual direction. Its live URL requires Vercel sign-in, so the design details below come from the local reference code. [Original shopping list](https://shopping-list-silk-one.vercel.app/) · [2027 redesign](https://new-year-shopping-list-2027-git-main-sergheib5-3655s-projects.vercel.app/)

## What works today

- **Shopping** already lets people add ingredients, assign them to a salad or General, choose a store, and filter by store or salad. The quick-add form relies on Enter to submit.
- **Menu** is available from the bottom navigation. It has Daily Menu, Salads, Snacks, and Drinks. Menu drinks have no dedicated route into Shopping.
- The original live app showed 84 shopping rows and 35 menu entries when inspected on December 15, 2026. These are observations of a collaborative list. Use fresh counts at release time.

## Shopping

- Keep **Shopping** and **Menu** visible in the bottom navigation, with a clear active state and a page title below the shared header. Use the reference design’s progress summary and card layout.
- Show an **Add to shopping list** form with a visible **Add item** button. Label the fields **Item**, **Quantity**, **Store**, and **For**. Keep Enter submission. Quantity stays free text for values such as “2 bottles” and “0.5 lbs.”
- In **For**, offer **General**, salads from Menu, and **Drinks**. Show the current store before saving. A selected store filter preselects that store for new items and people can change it.
- Provide clearly labeled **Store** and **For** filters. **For** includes **All**, **General**, **Drinks**, and individual salads and existing groups. Keep **Drinks** visible as a top-level choice on mobile. Use a picker for the long list of dish names.
- Filters and search work together. Every grocery line stays in **All** and shows its quantity, store, and group. **Drinks** shows drink shopping lines across stores and narrows when a store is selected. Each item has one row in the list.

## Menu

- Keep **Daily Menu**, **Salads**, **Snacks**, and **Drinks**. Use explicit headings and persistent text labels so people can tell where they are.
- On each salad, show **Add ingredients**. Open Shopping with that salad selected in **For** and the item field ready to fill. The person chooses a store and saves each ingredient. Keep the salad selected for the next ingredient so they can add several in a row, including ingredients from different stores. The added items are visible under the salad, under their stores, and in **All**.
- On each drink, show **Add to shopping list**. Open Shopping with the drink name and **Drinks** prefilled. The person reviews the name, chooses a store, can enter a quantity, and saves. The drink stays in Menu and the shopping line appears under **Drinks**, its chosen store, and **All**.
- Opening either action prepares a form. Only submitting the form creates a shopping row. After a successful save, clear the item and quantity, retain the group and store for the next entry, and show confirmation with a way to view the row if active filters hide it. If the save fails, keep the entry available to retry.
- In the Drinks section, include **View shopping drinks** for people who just want to check what is on the list. Open Shopping with **Drinks** selected and clear any previous store filter or search.

## Shared festive header

- Preserve the header shown in the reference screenshot on both Shopping and Menu. Use the full-width dark navy banner, decorated trees and gifts, hopping goat, and centered purple gradient countdown. Keep the event title, date, and live days, hours, minutes, and seconds visible. Keep the existing countdown logic and use the reference project’s header artwork and animation where available.
- At mobile widths, compact the banner and fit the date and timer on two lines if needed. Scale the artwork so it stays outside the countdown text and leaves room for the page title and primary controls. Honor reduced-motion preferences by showing the goat without movement. Keep CSV export accessible.

## Data compatibility

- Keep the original Vercel project, Firebase project, and Firestore collections `shoppingList` and `menu`. Preserve document IDs, values, checked state, quantity text, saved store names, and existing CSV export. The rollout performs zero production Firestore writes. Existing edit, check-off, and export workflows remain available.
- Keep reading the existing `salad` string for salad membership. A missing value or `General` means General. Retain group names already present on shopping rows in the filters, including names that have no matching Menu entry.
- Add an optional `shoppingCategory: 'drink'` field for new or explicitly recategorized drink rows. Recognize existing exact drink group labels, including **Alcohol Drink** and **Non Alcoholic Drink**, in the Drinks filter using case-insensitive matching. Preserve their stored labels and make those labels available in the group picker. Explicit recategorization takes precedence over legacy group detection.
- When a person adds a drink from Menu, carry the menu document ID into the new shopping row as an optional `menuItemId`. The shopping row keeps the reviewed name and quantity as its own values. Menu edits and removals leave existing shopping rows intact. People can still add a drink directly in Shopping without a menu reference.
- Use configured store choices plus any store names already found on shopping rows, so older items remain visible and editable under their actual stores. A missing store displays under **Other**. Adding shared store management and bulk import is outside this update.
- The CSV export keeps its current columns and includes new drink lines. Put a readable group label in the exported group column for new drink rows while preserving existing exported group values.

## Implementation order

1. Consolidate the shopping page’s repeated menu subscriptions and derive available group and store choices from current data.
2. Update the Shopping filters, item rows, and add/edit controls, including drink classification and save feedback.
3. Add the Menu actions and route them to Shopping with the correct form defaults. Use the existing navigation routes and update the app’s cached shell so returning mobile users see the release.
4. Test with isolated data first. Capture fresh read-only counts for the original Shopping and Menu before publishing. Verify the same production URL, representative existing rows, and their checked states after publishing. Account for any concurrent user changes when comparing counts.

## Acceptance checks

- From a salad in Menu, add two ingredients for two stores. Both appear in **All**, the salad filter, and the appropriate store filter. Adding the second ingredient requires no return trip to Menu.
- From a drink in Menu, choose a store and save it. Verify the drink appears in Shopping under **Drinks** and under the chosen store, and that the Menu entry remains visible. Opening the form or navigating away before saving creates zero rows.
- Existing alcoholic and non-alcoholic shopping entries appear under **Drinks** with their original labels and quantities. Other legacy groups, including entries without a matching Menu item, remain visible and editable.
- The drink filter works with store and search filters. The **View shopping drinks** shortcut works after a previous store filter or search. A failed save retains the form values and a successful save creates exactly one row per submission.
- At a 390 px mobile viewport, both destinations are labeled, both tabs are reachable, and Shopping exposes **Drinks**, the store selector, and a visible submit button. On desktop and mobile, verify the shared festive header is visible on both pages, countdown values are readable, and the artwork stays clear of the text. Verify keyboard navigation and reduced-motion behavior.
- Existing Shopping and Menu rows, checked items, and CSV export remain available after publishing. Verify production with read-only interactions.
