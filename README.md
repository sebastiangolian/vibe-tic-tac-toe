# vibe-tic-tac-toe

A Tic-Tac-Toe game built with vanilla JavaScript, designed around SOLID principles.

Play it here: https://sebastiangolian.github.io/vibe-tic-tac-toe/

## Rules

Two players, X and O, take turns marking empty cells on a 3x3 grid. The first player to line up
three of their own marks horizontally, vertically or diagonally wins. If all nine cells are filled
without a winner, the game ends in a draw. X always moves first.

## Keyboard and screen reader support

The game is fully playable without a mouse:

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> | Move between the board and the **New Game** button. The board is a single Tab stop that remembers the last used cell. |
| Arrow keys | Move one cell up, down, left or right. |
| <kbd>Home</kbd> / <kbd>End</kbd> | Jump to the first / last cell of the current row. |
| <kbd>Ctrl</kbd>+<kbd>Home</kbd> / <kbd>Ctrl</kbd>+<kbd>End</kbd> | Jump to the first / last cell of the board. |
| <kbd>Enter</kbd> / <kbd>Space</kbd> | Place your mark in the focused cell, or start a new game on the **New Game** button. |

For assistive technologies, the board follows the WAI-ARIA
[grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/): each cell is labelled with its
position and content (for example "Row 2, column 3, empty"), played cells are marked as
unavailable but stay focusable, and the turn and game result are announced through a polite live
region. Keyboard focus stays on the played cell after every move.

## Languages

The game is available in English (default), Polish and Spanish. Pick a language from the selector
above the board; the choice is remembered in the browser (`localStorage`) for the next visit.

To add a language, add its texts to [`src/translations.js`](src/translations.js) with exactly the
same keys as English — a unit test fails if any key is missing. The screen reader texts (board
label, keyboard help and cell labels) are translated too.

## Running locally

The game is a static site with no build step or dependencies. Serve the project root with any
static file server and open it in a browser, for example:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Running tests

Unit tests live in [`tests/`](tests/) and run on [Vitest](https://vitest.dev/), with
[jsdom](https://github.com/jsdom/jsdom) providing the DOM for `DomRenderer`, `InputHandler` and
`BoardKeyboardNavigation`.
They are development-only dependencies — the game itself still ships as plain files with no build
step. With Node 22.22+ installed:

```bash
npm install
npm test            # single run
npm run test:watch  # re-run on every change
```

| Test file | Covers |
| --- | --- |
| [`Board.test.js`](tests/Board.test.js) | Invalid indices, occupied cells, `isFull`, `reset`. |
| [`GameEngine.test.js`](tests/GameEngine.test.js) | Dependency validation, turn order, win, draw, no moves after the game ends, reset, the `WinStrategy` contract. |
| [`ThreeByThreeWinStrategy.test.js`](tests/ThreeByThreeWinStrategy.test.js) | All 8 winning lines for both marks, draw and in-progress states. |
| [`InputHandler.test.js`](tests/InputHandler.test.js) | Clicks on a cell and clicks outside any cell. |
| [`DomRenderer.test.js`](tests/DomRenderer.test.js) | Board and status rendering, grid structure, cell labels (default and custom formatter) and availability, focus kept after a move, winning-line overlay for every line. |
| [`BoardKeyboardNavigation.test.js`](tests/BoardKeyboardNavigation.test.js) | Arrow keys, Home/End, Ctrl+Home/End, board edges, roving tabindex, keys and modifiers left to the browser. |
| [`Translator.test.js`](tests/Translator.test.js) | Complete translations for every language, switching language, placeholders, fallbacks. |
| [`LanguageStore.test.js`](tests/LanguageStore.test.js) | Saving and loading the chosen language, missing or blocked storage. |
| [`LanguageSwitcher.test.js`](tests/LanguageSwitcher.test.js) | Language options, reporting the choice, translating static page texts and `lang`. |

The [Tests workflow](.github/workflows/test.yml) runs the suite on every pull request and push to
`main`.

## Architecture

Each module has a single, narrow responsibility, and the game is assembled from small,
independently replaceable pieces:

| Module | Responsibility |
| --- | --- |
| [`src/Board.js`](src/Board.js) | Owns the 3x3 grid state only — no game rules, no rendering (**Single Responsibility**). |
| [`src/Player.js`](src/Player.js) | Represents a participant and their mark. |
| [`src/WinStrategy.js`](src/WinStrategy.js) | Abstraction for win/draw detection, including the `GameResult` contract every strategy must return. New rule sets can be added without changing existing code (**Open/Closed**). |
| [`src/ThreeByThreeWinStrategy.js`](src/ThreeByThreeWinStrategy.js) | Default win/draw rules for a standard 3x3 board; substitutable for any other `WinStrategy` implementation (**Liskov Substitution**). |
| [`src/GameEngine.js`](src/GameEngine.js) | Orchestrates turns and moves. Receives `Board`, `Player`s and a `WinStrategy` via constructor injection, depending only on their abstractions (**Dependency Inversion**). Validates its dependencies (exactly two players with distinct, single-character marks) and every result returned by the strategy. |
| [`src/Renderer.js`](src/Renderer.js) | Abstraction for presenting game state, so the game logic never depends on a concrete UI (**Dependency Inversion**). |
| [`src/DomRenderer.js`](src/DomRenderer.js) | Draws the board (as an accessible ARIA grid, updated in place so focus is kept) and the status message into the DOM. Cell labels come from an injectable formatter, so they can be translated. |
| [`src/InputHandler.js`](src/InputHandler.js) | Translates DOM clicks into move requests through a callback, without depending on `GameEngine`'s full interface (**Interface Segregation**). |
| [`src/BoardKeyboardNavigation.js`](src/BoardKeyboardNavigation.js) | Moves keyboard focus between cells (arrow keys, Home/End) with a roving tabindex. Independent of the game rules and of the renderer; placing a mark still goes through `InputHandler`. |
| [`src/translations.js`](src/translations.js) | UI texts for every supported language; English is the default. |
| [`src/Translator.js`](src/Translator.js) | Looks up texts in the active language, with placeholders and a fallback to English. |
| [`src/LanguageStore.js`](src/LanguageStore.js) | Remembers the chosen language in browser storage, tolerating storage being unavailable. |
| [`src/LanguageSwitcher.js`](src/LanguageSwitcher.js) | Fills the language selector and translates the static page texts marked with `data-i18n` or `data-i18n-aria-label`. |
| [`src/main.js`](src/main.js) | Composition root — the only place that wires all the concrete pieces together. |

See [TODO.md](TODO.md) for the original design breakdown and progress.

## Versioning

The version shown in the bottom-right corner ([`src/version.js`](src/version.js)) is bumped
automatically on every commit by a local `post-commit` git hook
([`.githooks/post-commit`](.githooks/post-commit) /
[`.githooks/bump-version.js`](.githooks/bump-version.js)), based on that commit's message
(Conventional Commits):

- a breaking change (`feat!:`, `fix!:`, or a `BREAKING CHANGE` footer) bumps the **major** version,
- `feat:` bumps the **minor** version,
- anything else (`fix:`, `chore:`, ...) bumps the **patch** version.

The hook folds the bump into the commit that was just made (via `git commit --amend`), so history
stays a single, atomic commit per change — no separate "bump version" commits, and nothing is
pushed back to `main` by CI. Enable the hook once per clone:

```bash
git config core.hooksPath .githooks
```
