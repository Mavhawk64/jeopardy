import { blankGame, validate } from "./game.js";

const sheetNames = { settings: "Game", first: "First Round", double: "Double Jeopardy" };
export const xlsxType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function workbookTools() {
  if (!globalThis.XLSX) throw new Error("Excel support could not be loaded. Refresh the page and try again.");
  return globalThis.XLSX;
}

export function createWorkbookTemplate() {
  const { utils, write } = workbookTools();
  const game = blankGame();
  const workbook = utils.book_new();
  const settings = utils.aoa_to_sheet([
    ["Game title", ""],
    ["Include Double Jeopardy", "Yes"],
    ["Final category", ""],
    ["Final clue", ""],
    ["Final answer", ""],
  ]);
  settings["!cols"] = [{ wch: 28 }, { wch: 48 }];
  utils.book_append_sheet(workbook, settings, sheetNames.settings);

  for (const [board, name] of [[game, sheetNames.first], [game.double, sheetNames.double]]) {
    const sheet = utils.aoa_to_sheet([
      ["Category names", ...board.categories.flatMap(name => [name, "", ""])],
      ["Points", ...board.categories.flatMap(() => ["Clue", "Answer", "Daily Double?"])],
      ...board.rows.map(row => [row.value, ...row.clues.flatMap(clue => [clue.question, clue.answer, ""])]),
    ]);
    sheet["!cols"] = [{ wch: 18 }, ...board.categories.flatMap(() => [{ wch: 28 }, { wch: 22 }, { wch: 15 }])];
    utils.book_append_sheet(workbook, sheet, name);
  }
  return write(workbook, { bookType: "xlsx", type: "array" });
}

function yesNo(value, label, defaultValue = false) {
  const answer = String(value ?? "").trim().toLowerCase();
  if (!answer) return defaultValue;
  if (["yes", "true"].includes(answer)) return true;
  if (["no", "false"].includes(answer)) return false;
  throw new Error(`${label} must be Yes or No.`);
}

export function importWorkbook(data) {
  const { utils, read } = workbookTools();
  const workbook = read(data, { type: "array", dense: true, cellFormula: false });
  function getRows(name) {
    const sheet = workbook.Sheets[name];
    if (!sheet) throw new Error(`The workbook needs a “${name}” sheet.`);
    return utils.sheet_to_json(sheet, { header: 1, defval: "", blankrows: true });
  }
  function parseBoard(name) {
    const [names, headers, ...sourceRows] = getRows(name);
    if (names?.[0] !== "Category names" || headers?.[0] !== "Points") {
      throw new Error(`Keep the first two layout rows in the “${name}” sheet.`);
    }
    const categories = [];
    for (let column = 1; column < headers.length; column += 3) {
      if (headers.slice(column, column + 3).join("|") !== "Clue|Answer|Daily Double?") {
        throw new Error(`Each category in “${name}” needs Clue, Answer, and Daily Double? columns.`);
      }
      categories.push(String(names[column] ?? ""));
    }
    return {
      categories,
      rows: sourceRows.filter(row => row.some(value => value !== "")).map((row, index) => ({
        value: Number(row[0]),
        clues: categories.map((_, category) => {
          const column = 1 + category * 3;
          return {
            question: String(row[column] ?? ""),
            answer: String(row[column + 1] ?? ""),
            dailyDouble: yesNo(row[column + 2], `${name}, point row ${index + 1}, category ${category + 1}`),
          };
        }),
      })),
    };
  }

  const settings = new Map(getRows(sheetNames.settings).map(([key, value]) => [key, String(value ?? "")]));
  const final = {
    category: settings.get("Final category") ?? "",
    question: settings.get("Final clue") ?? "",
    answer: settings.get("Final answer") ?? "",
  };
  const includeDouble = yesNo(settings.get("Include Double Jeopardy"), "Include Double Jeopardy", true);
  return validate({
    title: settings.get("Game title"),
    ...parseBoard(sheetNames.first),
    double: includeDouble ? parseBoard(sheetNames.double) : null,
    final: Object.values(final).some(value => value.trim()) ? final : null,
  });
}
