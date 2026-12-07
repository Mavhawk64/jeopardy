# Repository planning notes

This file records open design questions while the Jeopardy! game builder is in an early
planning phase. It is intended for contributors and should not be treated as a file format
or implementation specification until the format is finalized.

## Preferred user workflows

- A creator should make it possible to build a complete game without installing software.
- Hosts should be able to save their work in the browser and export a shareable copy.
- File import should be optional and should not require a specific board size.
- Gameplay should hide answers until they are revealed and prevent already-used clues
  from being selected again.

## Proposed upload format

The two-CSV approach is a reasonable starting point:

- `shown.csv`: category names, point values, and clue text.
- `solution.csv`: answers or responses in the exact same grid positions.

The format should support category names and point values, but it may need additional
metadata for Daily Doubles and Final Jeopardy!. A consistent data model would be easier
to validate than several special-case CSV conventions.

## Open questions

1. Should CSV remain the primary import format, or should JSON be preferred because it
   can represent categories, values, Daily Doubles, and Final Jeopardy! explicitly?
2. Should hosts upload both CSV files, upload a ZIP containing both files, or enter all
   data through the creator?
3. What is the clearest way for a host to mark a Daily Double and Final Jeopardy! clue?
4. Should games be saved only in browser storage, or should export/import also be offered
   for sharing and backup?
5. Should the board require a rectangular category/value grid, or allow uneven category
   lengths?
6. Should point values be generated from row order, read from the first column, or both?
7. Does the solution file need to support alternate correct responses?

## Suggested improvements

- Add downloadable CSV and JSON templates with clear headers and example clues.
- Add a guided creator that validates required fields before a game can start.
- Accept a ZIP or JSON file as an optional convenience after the core CSV flow exists.
- Add import preview and validation before replacing any saved game.
- Keep the game data format separate from the presentation code so the project can later
  support other game layouts.
