# Jeopardy

A browser-based Jeopardy! game builder and player designed to run on GitHub Pages.

The goal is to automatically create a playable game from either data entered through a
creator or uploaded by the host.

## Key features

- Generate a Jeopardy!-style board in the browser with no server required.
- Provide a web-based game creator for entering categories, clue values, questions,
  answers, and a final Jeopardy! round.
- Accept game data from file uploads. The initial proposed format uses two CSV files:
  - `shown.csv` contains the visible board data and category names.
  - `solution.csv` contains the corresponding answers or responses.
- Keep the board format generic. It does not need to be limited to six categories or
  the standard 100–500 / 200–1000 point schedules.
- Support a category name row spanning the board columns and a point-value column
  spanning the rows in each CSV.
- Include two Daily Double clues on a standard board. The creator and upload format
  should support marking Daily Double positions even though the number may vary.
- Include a Final Jeopardy! clue and its answer.
- Let the game host save or export a game so it can be reused or shared later.

## CSV layout

The exact CSV schema is still open for discussion. For the initial design, `shown.csv`
and `solution.csv` should use matching grid dimensions:

- The first row contains category names.
- The first column contains point values.
- The remaining cells contain clue text in `shown.csv` and matching answers in
  `solution.csv`.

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
