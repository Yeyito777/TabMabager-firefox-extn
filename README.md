# Blank Firefox Extension

This repository contains a minimal Firefox WebExtension scaffold. Use it as a starting point for building the Vim-style bindings extension.

## Keyboard shortcuts
- `Ctrl+<number>` moves that many tabs to the right of the active tab, wrapping to the first tab when needed.
- `Ctrl+Shift+<number>` moves that many tabs to the left of the active tab, wrapping to the last tab when needed.

## Load the extension in Firefox
1. Open Firefox and visit `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**.
3. Select the `manifest.json` file from this directory.
4. Firefox loads the extension until you close the browser or reload it manually.

Once you are ready to add features, edit the existing files or add new ones as needed.
