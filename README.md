# Mail advertising prototype

Static interactive prototype with fictional mail data and a dismissible targeted mascot advertisement. Open `index.html` or serve this directory with a static HTTP server.

The original Mail styles in `assets/mail-original.css` were extracted from the supplied saved mobile page. `prototype.css` adds only prototype geometry, visibility and interaction hooks. Native Mail/VKUI classes supply the UI appearance. The cat is an illustrative advertising creative.

No real messages, account state, cookies, saved application scripts or tracking integrations are included. All data remains in the current browser tab. The offer button records a simulated conversion and does not make a purchase.

GitHub Pages uses the repository root on the `master` branch.

## Mobile web hypothesis modes

Use the hypothesis selector and the Current / Proposed controls to compare:

- A native ad after the sixth message.
- A dismissible targeted mascot with an offer sheet. Targeting is simulated.
- An entry overlay replaced by a native ad after the third message.
- A sticky billboard replaced by a banner that scrolls with the inbox or search results.

The combined proposed grid uses one native ad after the sixth message to replace the entry overlay, an unpinned billboard, and the mascot. It avoids adding both the third- and sixth-position replacements simultaneously. Individual test modes isolate each change. In the mascot-only mode the billboard is absent in both variants.

Modes can be shared through `?scenario=all&variant=after`. Scenario values are `all`, `infeed`, `mascot`, `overlay`, and `unstick`. Variant values are `before` and `after`. Replaying resets only the relevant demo interaction. Closing an ad suppresses it until the scenario or variant is reset or the replay button is used.
