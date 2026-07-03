# X Tab Cleaner

Chrome extension that hides the X home timeline's `おすすめ` tab while leaving unrelated recommendation areas visible.

## How to Load

1. Install Node.js `24.18.0`.
2. Install dependencies and build the extension scripts:

```sh
npm install
npm run build
```

Then load the extension:

1. Open Chrome and go to `chrome://extensions`.
2. Turn on Developer mode.
3. Click `Load unpacked`.
4. Select this repository folder.
5. Open or reload `https://x.com/home`.

## Behavior

- Only checks timeline tablists matching `div[role="tablist"][data-testid="ScrollSnap-List"]`.
- Hides the `role="presentation"` wrapper around the single tab whose visible text is exactly `おすすめ`.
- Requires the expected home timeline tabs to be present before changing anything.
- Watches for X SPA re-renders and reapplies the hide behavior.
- Does not click or switch tabs when `おすすめ` is currently selected.

## Development

Use Node.js `24.18.0`.

Build the extension scripts:

```sh
npm run build
```

Run the unit tests:

```sh
npm test
```
