# vibe-tic-tac-toe

A Tic-Tac-Toe game built with vanilla JavaScript, designed around SOLID principles.

Play it here: https://sebastiangolian.github.io/vibe-tic-tac-toe/

## Rules

Two players, X and O, take turns marking empty cells on a 3x3 grid. The first player to line up
three of their own marks horizontally, vertically or diagonally wins. If all nine cells are filled
without a winner, the game ends in a draw. X always moves first.

## Features

- **Opponent** — play against a friend on the same device, or against the computer. The computer
  always plays O. On **easy** it picks a random free cell; on **hard** it searches every possible
  continuation (minimax with alpha-beta pruning) and never loses. It replies after a short delay,
  and the status message says which cell it took. Changing the opponent starts a new game.
- **Move history** — the **Moves** panel lists the moves of the current game in order, for example
  "X — row 2, column 2".
- **Undo** — reverts the most recent move. Against the computer it reverts the computer's reply
  together with your own move, so it is your turn again. Once a game is over it can no longer be
  undone, because its result has already been counted in the statistics.
- **Statistics** — the **Statistics** panel shows wins per player and draws for the selected
  opponent (two-player games and each computer difficulty are counted separately), and
  **Reset statistics** clears them all. They are saved in the browser's `localStorage`, so they
  survive page reloads; if storage is unavailable (for example blocked site data), they last for
  the current visit only.

## Keyboard and screen reader support

The game is fully playable without a mouse:

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> | Move between the language and opponent pickers, the board, the **Undo** and **New Game** buttons and **Reset statistics**. The board is a single Tab stop that remembers the last used cell. |
| Arrow keys | Move one cell up, down, left or right. |
| <kbd>Home</kbd> / <kbd>End</kbd> | Jump to the first / last cell of the current row. |
| <kbd>Ctrl</kbd>+<kbd>Home</kbd> / <kbd>Ctrl</kbd>+<kbd>End</kbd> | Jump to the first / last cell of the board. |
| <kbd>Enter</kbd> / <kbd>Space</kbd> | Place your mark in the focused cell, or activate the focused button. |

For assistive technologies, the board follows the WAI-ARIA
[grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/): each cell is labelled with its
position and content (for example "Row 2, column 3, empty"), played cells are marked as
unavailable but stay focusable, and the turn and game result are announced through a polite live
region — including the computer's moves. Keyboard focus stays on the played cell after every move.
The **Undo** button is marked as unavailable (`aria-disabled`) when there is nothing to undo, but
keeps keyboard focus.

## Languages

The game is available in English (default), Polish and Spanish. Pick a language from the selector
above the board; the choice is remembered in the browser (`localStorage`) for the next visit.

To add a language, add its texts to [`src/translations.js`](src/translations.js) with exactly the
same keys as English — a unit test fails if any key is missing. The screen reader texts (board
label, keyboard help and cell labels), the opponent picker, the move history, the statistics and
the computer's status messages are translated too. Switching language during a game keeps the
game going and re-renders every text in the new language.

## Running locally

The game is a static site with no build step or dependencies. Serve the project root with any
static file server and open it in a browser, for example:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Running tests

Unit tests live in [`tests/`](tests/) and run on [Vitest](https://vitest.dev/), with
[jsdom](https://github.com/jsdom/jsdom) providing the DOM for the renderers, `InputHandler`,
`BoardKeyboardNavigation` and the page itself.
They are development-only dependencies — the game itself still ships as plain files with no build
step. With Node 22.22+ installed:

```bash
npm install
npm test            # single run
npm run test:watch  # re-run on every change
```

| Test file | Covers |
| --- | --- |
| [`Board.test.js`](tests/Board.test.js) | Invalid indices, occupied cells, `clearCell`, `clone`, `isFull`, `reset`. |
| [`GameEngine.test.js`](tests/GameEngine.test.js) | Dependency validation, turn order, win, draw, no moves after the game ends, reset, move history, undo (also of a winning or drawing move), the `WinStrategy` contract. |
| [`GameController.test.js`](tests/GameController.test.js) | Game modes, the computer's delayed reply, ignored clicks while it thinks, undo rules against a friend and against the computer, cancelling a pending reply, recording results once per game. |
| [`MoveStrategies.test.js`](tests/MoveStrategies.test.js) | Random moves stay on free cells; minimax wins, blocks, leaves the board untouched and never loses (checked against every possible game as O and against a random opponent as X). |
| [`GameStatistics.test.js`](tests/GameStatistics.test.js) | Counting wins and draws per mode, clearing, persistence in `localStorage`, ignoring corrupted data and storage that throws. |
| [`ThreeByThreeWinStrategy.test.js`](tests/ThreeByThreeWinStrategy.test.js) | All 8 winning lines for both marks, draw and in-progress states. |
| [`InputHandler.test.js`](tests/InputHandler.test.js) | Clicks on a cell and clicks outside any cell. |
| [`DomRenderer.test.js`](tests/DomRenderer.test.js) | Board and status rendering, grid structure, cell labels (default and custom formatter) and availability, focus kept after a move, winning-line overlay for every line. |
| [`BoardKeyboardNavigation.test.js`](tests/BoardKeyboardNavigation.test.js) | Arrow keys, Home/End, Ctrl+Home/End, board edges, roving tabindex, keys and modifiers left to the browser. |
| [`Translator.test.js`](tests/Translator.test.js) | Complete translations for every language, switching language, placeholders, fallbacks. |
| [`LanguageStore.test.js`](tests/LanguageStore.test.js) | Saving and loading the chosen language, missing or blocked storage. |
| [`LanguageSwitcher.test.js`](tests/LanguageSwitcher.test.js) | Language options, reporting the choice, translating static page texts and `lang`. |
| [`MoveHistoryRenderer.test.js`](tests/MoveHistoryRenderer.test.js), [`StatisticsRenderer.test.js`](tests/StatisticsRenderer.test.js) | The move list (default and custom formatter) and its placeholder, the statistics list. |
| [`main.test.js`](tests/main.test.js) | The real `index.html` and `main.js` wired together: history, undo, statistics saved across page loads, playing the computer, and every new control, status and panel translated after switching language mid-game. |

### Browser (end-to-end) tests

The unit tests are complemented by a small [Playwright](https://playwright.dev/) suite in
[`e2e/`](e2e/) that plays the real game in Chromium — real focus, keyboard, rendering,
`localStorage` and timers. Playwright starts a tiny static server
([`e2e/static-server.js`](e2e/static-server.js)) for the project root, so the tests run against
the same files that are published, with no build step. The files use the `*.e2e.js` suffix, so
`npm test` (Vitest) never picks them up.

```bash
npm install
npx playwright install chromium   # once: downloads the browser (add --with-deps on Linux CI)
npm run test:e2e
```

To keep the tests deterministic, games against the computer use Playwright's
[fake clock](https://playwright.dev/docs/clock): the computer's delayed reply only happens when a
test advances time explicitly, and `Math.random` is fixed so the easy opponent always takes the
first free cell. On failure, a screenshot and a trace are saved in `test-results/` (open a trace
with `npx playwright show-trace <path>/trace.zip`).

| Test file | Covers |
| --- | --- |
| [`gameplay.e2e.js`](e2e/gameplay.e2e.js) | Two-player turns, win (with the winning line) and draw, clicks ignored after the game ends, undo, New Game. |
| [`computer.e2e.js`](e2e/computer.e2e.js) | Easy and hard opponents, the delayed reply, clicks ignored while the computer thinks, undo of both moves, undo cancelling a pending reply. |
| [`languages.e2e.js`](e2e/languages.e2e.js) | Switching English → Polish → Spanish mid-game: controls, status, move history, statistics, cell and board labels, computer messages; the language kept after a reload. |
| [`keyboard.e2e.js`](e2e/keyboard.e2e.js) | Tab order, arrows, Home/End and Ctrl+Home/End on the board, Enter/Space to play, focus kept after a move and after the computer's reply, the status live region. |
| [`statistics.e2e.js`](e2e/statistics.e2e.js) | Wins and draws counted per mode, kept after a reload, cleared by Reset statistics. |

The [Tests workflow](.github/workflows/test.yml) runs both suites on every pull request and push
to `main`; when the browser tests fail, their report, screenshots and traces are uploaded as the
`playwright-report` artifact.

## Architecture

Each module has a single, narrow responsibility, and the game is assembled from small,
independently replaceable pieces:

| Module | Responsibility |
| --- | --- |
| [`src/Board.js`](src/Board.js) | Owns the 3x3 grid state only — no game rules, no rendering (**Single Responsibility**). Can clear a cell (for undo) and copy itself (for the computer's search). |
| [`src/Player.js`](src/Player.js) | Represents a participant and their mark. |
| [`src/WinStrategy.js`](src/WinStrategy.js) | Abstraction for win/draw detection, including the `GameResult` contract every strategy must return. New rule sets can be added without changing existing code (**Open/Closed**). |
| [`src/ThreeByThreeWinStrategy.js`](src/ThreeByThreeWinStrategy.js) | Default win/draw rules for a standard 3x3 board; substitutable for any other `WinStrategy` implementation (**Liskov Substitution**). |
| [`src/GameEngine.js`](src/GameEngine.js) | Orchestrates turns and moves, and keeps the move history used for undo. Receives `Board`, `Player`s and a `WinStrategy` via constructor injection, depending only on their abstractions (**Dependency Inversion**). Validates its dependencies (exactly two players with distinct, single-character marks) and every result returned by the strategy. |
| [`src/GameController.js`](src/GameController.js) | Runs the game flow on top of `GameEngine`: the selected mode, the computer's turns, undo rules and recording finished games. Has no DOM dependencies; the UI redraws itself from an `onChange` callback. |
| [`src/MoveStrategy.js`](src/MoveStrategy.js) | Abstraction for choosing the computer's move, so new difficulty levels can be added without changing the game flow (**Open/Closed**). |
| [`src/RandomMoveStrategy.js`](src/RandomMoveStrategy.js), [`src/MinimaxMoveStrategy.js`](src/MinimaxMoveStrategy.js) | The **easy** (random) and **hard** (minimax, rules taken from the injected `WinStrategy`) computer opponents. |
| [`src/GameStatistics.js`](src/GameStatistics.js) | Counts wins per mark and draws for each mode; saving is delegated to an injected store (**Dependency Inversion**). |
| [`src/LocalStorageStatisticsStore.js`](src/LocalStorageStatisticsStore.js) | Saves and loads the statistics in `localStorage`, falling back to empty statistics on missing storage or invalid data. |
| [`src/Renderer.js`](src/Renderer.js) | Abstraction for presenting game state, so the game logic never depends on a concrete UI (**Dependency Inversion**). |
| [`src/DomRenderer.js`](src/DomRenderer.js) | Draws the board (as an accessible ARIA grid, updated in place so focus is kept) and the status message into the DOM. Cell labels come from an injectable formatter, so they can be translated. |
| [`src/MoveHistoryRenderer.js`](src/MoveHistoryRenderer.js), [`src/StatisticsRenderer.js`](src/StatisticsRenderer.js) | Draw the move list and the statistics into the DOM. Move texts come from an injectable formatter and statistics labels from the caller, so both can be translated. |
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
