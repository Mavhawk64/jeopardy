# Jeopardy

A browser-based Jeopardy! game builder and player designed to run on GitHub Pages.

The goal is to automatically create a playable game from either data entered through a
creator or uploaded by the host.

## Key features

- Generate a Jeopardy!-style board in the browser with no server required.
- Provide a web-based game creator for entering categories, clue values, questions,
  answers, and a final Jeopardy! round.
- Accept game data from file uploads. The initial proposed format uses two CSV files:
  - `clues.csv` contains the visible board data and category names.
  - `answers.csv` contains the corresponding answers or responses.
- Keep the board format generic. It does not need to be limited to six categories or
  the standard 100–500 / 200–1000 point schedules.
- Support a category name row spanning the board columns and a point-value column
  spanning the rows in each CSV.
- Include two Daily Double clues on a standard board. The creator and upload format
  should support marking Daily Double positions even though the number may vary.
- Include a Final Jeopardy! clue and its answer.
- Let the game host save or export a game so it can be reused or shared later.

## CSV layout

The exact CSV schema is still open for discussion. For the initial design, `clues.csv`
and `answers.csv` should use matching grid dimensions:

- The first row contains category names.
- The first column contains point values.
- The remaining cells contain clue text in `clues.csv` and matching answers in
  `answers.csv`.

For example:

```csv
,Science,History
100,"This planet is known as the Red Planet.","It featured the Louisiana Purchase."
200,"This element has the symbol Au.","This document begins with 'We the People.'"
```

The matching solution file would contain the answer text in the same board positions.
An example and the final format will be documented once the upload format is finalized.

## Open questions

CSV support is only one possible import method. Browser JSON, downloadable templates,
and a guided creator may be more user-friendly for some hosts. See [AGENTS.md](AGENTS.md)
for current design suggestions and open questions.

## First-pass preview

From the repository root, run `python3 -m http.server 8765` and open
[http://localhost:8765/](http://localhost:8765/). The page is static and can be served
from the repository root on GitHub Pages.

Choose Upload a game to import an existing game, or Use the creator to start with a
blank game. New games have six categories and five point rows in each round. The
first round runs from 100 to 500 points, and the optional Double Jeopardy round
starts enabled with values from 200 to 1000. You can add or remove categories and
rows independently, mark Daily Doubles, and fill in the optional final round.
Changes are saved in this browser as you edit. Export As offers complete-game JSON
and separate clue and answer CSVs for each enabled round. Play Game validates the
fields before opening the board.

In play, reveal a clue's answer and choose Mark Used to disable the tile for the round.
Closing the clue leaves the tile available. Reset Round clears used tiles.

On the upload screen, **Download the template!** offers blank JSON, Excel, and CSV
templates. JSON and Excel start with both standard rounds. For Excel, fill in the
Game sheet and enter each category name directly above its Clue column. Fill in the
clues and answers in each round sheet, optionally entering Yes in Daily Double
cells. Enter No next to Include Double Jeopardy on the Game sheet to skip the second
round. Leave all three final-round fields blank to skip the final.

Import accepts JSON, a completed Excel template, or a matching pair of CSV grids
using the layout above. Download both CSV templates for a single blank board.
The first CSV cell is ignored. Quote cells that contain commas, line breaks, or quotes,
and escape embedded quotes by doubling them. Both CSVs must have the same category names
and point values in the same order. Preview the import, then replace the editor draft
explicitly. A CSV pair imports one board. JSON and Excel can carry both rounds,
Daily Doubles, and the final round together. Excel support uses the vendored
[SheetJS CE mini build](https://docs.sheetjs.com/docs/getting-started/installation/standalone/).
