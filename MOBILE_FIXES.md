# v0.6.1 — iPhone startup and mobile inventory

Play: https://zelveron-isometric-arpg.pages.dev/

Update/recover an older installation online: https://zelveron-isometric-arpg.pages.dev/update

Save and close other game tabs, open the update link, and choose **Play latest version**. Keep Safari website data and the existing Home Screen app intact: character saves live on the device. New installations launch at `/`; existing icons that launch at `/index.html` remain supported. If an old Home Screen window still shows its previous error, close it and reopen while online to let its own service worker receive the update. Safari and an installed web app may have separate storage; use the same place where the character was created and export a backup before changing installations.

## Startup failure

The manifest previously launched `index.html`. Cloudflare Pages redirects HTML URLs to their canonical address, and the old cache stored the response with its redirect history intact. Safari rejects that response for a navigation with manual redirect handling. The previous release test used a plain static server and therefore missed the production redirect.

- Downloads are fully read and reconstructed before caching, removing redirect history. Reading each response immediately also avoids holding every network connection while waiting for the remaining files.
- Installation repairs redirected entries in older game caches without replacing their content or touching character saves.
- Root, old `index.html`, and launch query strings share the same offline entry. Both update URL forms are supported.
- Release activation remains explicit while another game is open. New assets are installed completely before activation.
- The regression server now reproduces Cloudflare's 308 redirects and checks update activation, old cache repair, and offline reopening with the same character, coins, XP and five companions.

References: [Cloudflare Pages route matching](https://developers.cloudflare.com/pages/configuration/serving-pages/#route-matching), [WebKit's explanation of the redirected-response navigation failure](https://bugs.webkit.org/show_bug.cgi?id=190041).

## Mobile interface

- The minimap stays visible in portrait and landscape. Its existing world-coordinate mapping, NPCs, party and quest markers are unchanged. Landscape party height is bounded to avoid covering skill buttons.
- Bag and Equipped tabs replace the tiny positional equipment diagram. Slots have readable labels and illustrated item art.
- Tapping an item inspects it. Equipping and unequipping require the explicit action in the inspector. Comparisons show real derived stat changes near the top, with requirements and effects below. Paired slots have named choices, including Off hand.
- The action bar remains visible while details scroll. Full bags disable unequipping; swaps preserve the old item. Touch hover no longer obscures the selected item's inspector.
- Damage appears in one combat log. A single brief action notification replaces the second scrolling feed; notifications are suppressed while the combat log is open.
- Item art is drawn locally as SVG, with distinct equipment silhouettes, metal shading, colored gems and potions, rarity borders, quantity/rank badges and +7 enchantment accents. Inventory, equipment, stash, merchants, auctions and upgrade selectors use the artwork. There are no external image downloads or added image services.
- The responsive stylesheet now loads after the original styles so the intended mobile rules take precedence. World labels stay beneath interface panels.

## Checks

- `npm test`: 74 gameplay checks passed after the inventory and log changes.
- `npm run test:mobile`: touch interaction at 390×844, 844×390 and 320×568; minimap visibility, one combat feed, icon coverage, inspect without mutation, explicit equip/unequip, full-bag protection and dual-wield slot choice.
- `npm run test:release`: six checks covering the legacy redirected cache, repair, save preservation, explicit update, and offline reopening through both launch URLs.
- `npm run check`: all 28 runtime scripts parse and are precached.

Browser tests use Chromium with phone-sized touch emulation and a redirecting test server. They do not substitute for physical iPhone Safari testing. Screenshots and machine-readable results are in the ignored `test-results/mobile` directory and `test-results/release.json`.
