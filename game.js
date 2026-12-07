export const emptyClue = () => ({ question: "", answer: "", dailyDouble: false });

export function blankBoard(multiplier = 1) {
  return {
    categories: Array(6).fill(""),
    rows: Array.from({ length: 5 }, (_, index) => ({
      value: (index + 1) * 100 * multiplier,
      clues: Array.from({ length: 6 }, emptyClue),
    })),
  };
}

export function blankGame() {
  return { title: "", ...blankBoard(), double: blankBoard(2), final: null };
}

export const demo = {
  title: "The Mixed Bag",
  categories: ["Space", "Wordplay", "Around the World", "Everyday Science"],
  rows: [
    { value: 100, clues: [
      ["This planet is famous for its rings.", "Saturn"],
      ["Add one letter to the start of ‘rain’ to make something that runs on tracks.", "Train"],
      ["This country has a maple leaf on its flag.", "Canada"],
      ["This gas gives fizzy water its bubbles.", "Carbon dioxide"],
    ] },
    { value: 200, clues: [
      ["This is the largest planet in the solar system.", "Jupiter"],
      ["This seven-letter word reads the same backward and names a spinning machine part.", "Rotator", true],
      ["This river flows through Budapest.", "Danube"],
      ["This scale places water’s freezing point at zero degrees under standard conditions.", "Celsius"],
    ] },
    { value: 300, clues: [
      ["This astronaut piloted the Apollo 11 command module while two crewmates landed on the Moon.", "Michael Collins"],
      ["The letters in ‘listen’ can be rearranged to make this word meaning quiet.", "Silent"],
      ["This capital city sits on the island of Zealand, with parts on Amager.", "Copenhagen", true],
      ["This term describes a solid turning directly into a gas.", "Sublimation"],
    ] },
  ].map(row => ({ ...row, clues: row.clues.map(([question, answer, dailyDouble = false]) => ({ question, answer, dailyDouble })) })),
  final: {
    category: "World Geography",
    question: "This country borders both the Caspian Sea and the Persian Gulf.",
    answer: "Iran",
  },
};

const hasText = value => typeof value === "string" && Boolean(value.trim());

export function validate(game) {
  if (!hasText(game?.title)) throw new Error("Give the game a title.");
  validateBoard(game, "First round");
  if (game.double != null && game.doubleEnabled !== false) validateBoard(game.double, "Double Jeopardy");
  if (game.final != null && ![game.final.category, game.final.question, game.final.answer].every(hasText)) {
    throw new Error("Complete all three final-round fields or leave all three blank.");
  }
  return game;
}

function validateBoard(board, name) {
  if (!Array.isArray(board.categories) || !board.categories.length || !board.categories.every(hasText)) {
    throw new Error(`${name}: enter a name for every category.`);
  }
  if (!Array.isArray(board.rows) || !board.rows.length) throw new Error(`${name}: add at least one point row.`);
  board.rows.forEach((row, index) => {
    if (!Number.isSafeInteger(row?.value) || row.value <= 0) {
      throw new Error(`${name}: enter a positive whole point value in row ${index + 1}.`);
    }
    if (!Array.isArray(row.clues) || row.clues.length !== board.categories.length) {
      throw new Error(`Row ${index + 1} needs one clue per category.`);
    }
    row.clues.forEach((clue, column) => {
      if (!hasText(clue?.question) || !hasText(clue.answer)) {
        throw new Error(`${name}: enter a clue and answer for ${board.categories[column]}, row ${index + 1}.`);
      }
      if (clue.dailyDouble !== undefined && typeof clue.dailyDouble !== "boolean") {
        throw new Error("Daily Double flags must be true or false.");
      }
    });
  });
}

export function exportCsv(board, key) {
  const quote = value => `"${String(value).replaceAll('"', '""')}"`;
  const rows = [
    ["", ...board.categories],
    ...board.rows.map(row => [row.value, ...row.clues.map(clue => clue[key])]),
  ];
  return rows.map(row => row.map(quote).join(",")).join("\r\n") + "\r\n";
}

export function parseCsv(source) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let closed = false;
  const input = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  function endField() {
    row.push(field);
    field = "";
    closed = false;
  }
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        closed = true;
      } else field += char;
    } else if (char === "," || char === "\n") {
      endField();
      if (char === "\n") {
        rows.push(row);
        row = [];
      }
    } else if (char === '"' && !field && !closed) {
      quoted = true;
    } else {
      if (closed || char === '"') throw new Error("A CSV field has misplaced quotation marks.");
      field += char;
    }
  }
  if (quoted) throw new Error("A quoted CSV field is missing its closing quote.");
  if (row.length || field || closed) {
    endField();
    rows.push(row);
  }
  return rows;
}

export function importCsv(shown, solution) {
  const [header, ...questions] = parseCsv(shown);
  const [answerHeader, ...answers] = parseCsv(solution);
  if (!header || !answerHeader || header.length < 2 || header.length !== answerHeader.length ||
      header.slice(1).some((name, i) => name.trim() !== answerHeader[i + 1].trim()) ||
      questions.length !== answers.length) {
    throw new Error("Both CSVs need matching category headers and row counts.");
  }
  return validate({
    title: "Imported game",
    categories: header.slice(1).map(name => name.trim()),
    rows: questions.map((row, i) => {
      if (row.length !== header.length || answers[i].length !== header.length ||
          row[0].trim() !== answers[i][0].trim()) {
        throw new Error(`CSV row ${i + 2} needs matching point values and one cell per category.`);
      }
      return {
        value: Number(row[0]),
        clues: row.slice(1).map((question, j) => ({ question, answer: answers[i][j + 1], dailyDouble: false })),
      };
    }),
    final: null,
  });
}
