import { blankBoard, blankGame, demo, emptyClue, exportCsv, importCsv, validate } from "./game.js";
import { createWorkbookTemplate, importWorkbook, xlsxType } from "./spreadsheet.js";

const $ = id => document.getElementById(id);
const storageKey = "quiz-studio-game-v1";
const csvFiles = [
  { name: "clues.csv", label: "Clues", key: "question" },
  { name: "answers.csv", label: "Answers", key: "answer" },
];
let game;
let view = "start";
let uploadBack = "start";
let used = new Set();
let round = "first";
let activeClue;
let pendingImport;
let importAttempt = 0;

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) game = JSON.parse(saved);
} catch {
  status("The saved game could not be loaded.");
}

function status(message = "") {
  $("status").textContent = message;
  $("status").hidden = !message;
}

function element(tag, parent, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

function button(parent, text, action, primary = false) {
  const node = element("button", parent, text);
  node.type = "button";
  node.addEventListener("click", action);
  if (primary) node.className = "primary";
  return node;
}

function field(parent, title, value, change, kind = "text") {
  const label = element("label", parent, title);
  const input = element(kind === "textarea" ? "textarea" : "input", label);
  if (kind !== "textarea") input.type = kind;
  if (kind === "checkbox") {
    label.className = "check";
    input.checked = Boolean(value);
  } else input.value = value;
  input.addEventListener("input", () => change(kind === "checkbox" ? input.checked : input.value));
  return input;
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(game));
  } catch {
    status("Browser storage is unavailable. Use Export As to save a copy.");
  }
}

function hasDouble() {
  return Boolean(game.double && game.doubleEnabled !== false);
}

function checked(action) {
  try {
    validate(game);
    action();
  } catch (error) {
    status(error.message);
  }
}

function renderBoard(content, actions) {
  const board = round === "double" ? game.double : game;
  const count = [...used].filter(key => key.startsWith(round + ":")).length;
  $("mode").textContent = `${round === "double" ? "Double Jeopardy" : "First round"} · ${count} of ${board.rows.length * board.categories.length} used`;
  if (hasDouble()) {
    for (const [key, label] of [["first", "First round"], ["double", "Double Jeopardy"]]) {
      const tab = button(actions, label, () => {
        round = key;
        render();
      }, round === key);
      tab.setAttribute("aria-pressed", round === key);
    }
  }
  button(actions, "Reset round", () => {
    used.clear();
    render();
  }).disabled = !used.size;
  if (game.final) {
    button(actions, "Final round", () => openClue("final", game.final.category, game.final, true), true).disabled = used.has("final");
  }
  const table = element("table", content);
  table.className = "board";
  const headers = table.createTHead().insertRow();
  board.categories.forEach(category => { element("th", headers, category).scope = "col"; });
  const body = table.createTBody();
  board.rows.forEach((row, i) => {
    const tr = body.insertRow();
    row.clues.forEach((clue, j) => {
      const key = `${round}:${i}:${j}`;
      const selected = used.has(key);
      const tile = button(tr.insertCell(), selected ? "—" : String(row.value),
        () => openClue(key, `${board.categories[j]} · ${row.value} points`, clue));
      tile.className = "tile";
      tile.disabled = selected;
      tile.setAttribute("aria-label", `${board.categories[j]}, ${row.value} points${selected ? ", used" : ""}`);
    });
  });
}

function openClue(key, label, clue, final = false) {
  activeClue = { key, clue };
  const staged = final || clue.dailyDouble;
  $("clue-label").textContent = clue.dailyDouble ? `Daily Double · ${label}` : label;
  $("question").textContent = staged ? (final ? "Final round" : "Daily Double") : clue.question;
  $("answer").textContent = "";
  $("answer").hidden = true;
  $("use").hidden = true;
  $("reveal").hidden = false;
  $("reveal").textContent = staged ? "Show clue" : "Reveal answer";
  $("clue").showModal();
  $("reveal").focus();
}

$("reveal").onclick = () => {
  const { clue } = activeClue;
  if ($("reveal").textContent === "Show clue") {
    $("question").textContent = clue.question;
    $("reveal").textContent = "Reveal answer";
    return;
  }
  $("answer").textContent = clue.answer;
  $("answer").hidden = false;
  $("use").hidden = false;
  $("use").focus();
  $("reveal").hidden = true;
};

$("use").onclick = () => {
  used.add(activeClue.key);
  $("clue").close();
  render();
  (document.querySelector(".tile:not(:disabled)") || $("edit")).focus();
};

function section(content, title) {
  const group = element("fieldset", content);
  element("legend", group, title);
  return group;
}

function navigate(destination) {
  status();
  view = destination;
  render();
  $("title").focus();
}

function renderStart(content) {
  const choices = element("div", content);
  choices.className = "start-choices";
  for (const [name, description, action] of [
    ["Upload a game", "Open a JSON game, Excel workbook, or pair of clue and answer CSV files.", () => {
      uploadBack = "start";
      navigate("upload");
    }],
    ["Use the creator", "Build your board from scratch. Choose categories, point values, clues, and answers.", () => {
      if (game && !window.confirm("Start a blank game and replace the current browser draft?")) return;
      game = blankGame();
      used.clear();
      round = "first";
      navigate("edit");
      save();
      document.querySelector("#content input").focus();
    }],
  ]) {
    const card = button(choices, "", action);
    card.className = "start-choice";
    element("strong", card, name);
    element("span", card, description);
  }
  const shortcuts = element("div", content);
  shortcuts.className = "actions start-shortcuts";
  if (game) button(shortcuts, "Continue current game", () => navigate("edit"));
  if (!game) button(shortcuts, "Try a sample game", () => {
    game = structuredClone(demo);
    used.clear();
    navigate("play");
  });
}

function changeBoard(change) {
  change();
  used.clear();
  render();
  save();
}

function renderEditor(content, actions) {
  button(actions, "Upload game", () => {
    uploadBack = "edit";
    navigate("upload");
  });
  renderExport(actions);
  button(actions, "Play game", play, true);
  const title = field(content, "Game title", game.title, value => {
    game.title = value;
    save();
  });
  title.parentElement.className = "editor-title";

  renderBoardEditor(section(content, "First round"), game, "first", 100);
  const second = section(content, "Double Jeopardy");
  const enabled = field(second, "Include Double Jeopardy", hasDouble(), value => {
    game.double ??= blankBoard(2);
    game.doubleEnabled = value;
    if (!value) round = "first";
    render();
    save();
    document.getElementById("double-enabled").focus();
  }, "checkbox");
  enabled.id = "double-enabled";
  if (hasDouble()) renderBoardEditor(second, game.double, "double", 200);

  const final = section(content, "Final round (optional)");
  final.className = "stack";
  for (const [key, label, kind] of [["category", "Final category", "text"], ["question", "Final clue", "textarea"], ["answer", "Final answer", "textarea"]]) {
    field(final, label, game.final?.[key] ?? "", value => {
      const updated = { category: "", question: "", answer: "", ...game.final, [key]: value };
      game.final = Object.values(updated).some(text => text.trim()) ? updated : null;
      used.delete("final");
      save();
    }, kind);
  }
}

function renderBoardEditor(group, board, key, increment) {
  group.classList.add("editor-board");
  const controls = element("div", group);
  controls.className = "actions board-controls";
  button(controls, "Add category", () => changeBoard(() => {
    board.categories.push("");
    board.rows.forEach(row => row.clues.push(emptyClue()));
  }));
  button(controls, "Add point row", () => changeBoard(() => {
    board.rows.push({
      value: (Number(board.rows.at(-1).value) || 0) + increment,
      clues: board.categories.map(emptyClue),
    });
  }));

  const grid = element("div", group);
  grid.className = "editor-grid";
  const table = element("table", grid);
  table.style.setProperty("--category-count", board.categories.length);
  const headers = table.createTHead().insertRow();
  element("th", headers, "Points").scope = "col";
  board.categories.forEach((name, column) => {
    const cell = element("th", headers);
    cell.scope = "col";
    const tools = element("div", cell);
    tools.className = "grid-heading";
    const categoryLabel = `Category ${column + 1}`;
    const input = field(tools, "", name, value => {
      board.categories[column] = value;
      save();
    });
    input.placeholder = categoryLabel;
    input.setAttribute("aria-label", categoryLabel);
    const remove = button(tools, "×", () => changeBoard(() => {
      board.categories.splice(column, 1);
      board.rows.forEach(row => row.clues.splice(column, 1));
    }));
    remove.className = "remove";
    remove.title = `Remove category ${column + 1}`;
    remove.setAttribute("aria-label", remove.title);
    remove.disabled = board.categories.length === 1;
  });
  const body = table.createTBody();
  board.rows.forEach((row, index) => {
    const tr = body.insertRow();
    const points = tr.insertCell();
    const tools = element("div", points);
    tools.className = "grid-heading";
    const input = field(tools, "", row.value, value => {
      row.value = value === "" ? "" : Number(value);
      save();
    }, "number");
    input.setAttribute("aria-label", `Row ${index + 1} points`);
    const remove = button(tools, "×", () => changeBoard(() => board.rows.splice(index, 1)));
    remove.className = "remove";
    remove.title = `Remove row ${index + 1}`;
    remove.setAttribute("aria-label", remove.title);
    remove.disabled = board.rows.length === 1;
    row.clues.forEach((clue, column) => {
      const fields = element("div", tr.insertCell());
      fields.className = "clue-fields";
      const coordinate = `category ${column + 1}, row ${index + 1}`;
      const change = (key, value) => {
        clue[key] = value;
        used.delete(`${key}:${index}:${column}`);
        save();
      };
      for (const [label, key] of [["Clue", "question"], ["Answer", "answer"]]) {
        const text = field(fields, "", clue[key], value => change(key, value), "textarea");
        text.rows = 1;
        text.placeholder = label;
        text.setAttribute("aria-label", `${label}, ${coordinate}`);
      }
      const dailyDouble = field(fields, "DD", clue.dailyDouble, value => change("dailyDouble", value), "checkbox");
      dailyDouble.setAttribute("aria-label", `Daily Double, ${coordinate}`);
      dailyDouble.parentElement.title = "Daily Double";
    });
  });

}

function fileField(parent, title, accept) {
  const label = element("label", parent, title);
  const input = element("input", label);
  input.type = "file";
  input.accept = accept;
  return input;
}

function renderImport(content) {
  const jsonGroup = section(content, "JSON game");
  const xlsxGroup = section(content, "Excel workbook");
  const csvGroup = section(content, "CSV pair");
  jsonGroup.className = xlsxGroup.className = csvGroup.className = "stack";
  const json = fileField(jsonGroup, "Game export (.json)", ".json,application/json");
  const xlsx = fileField(xlsxGroup, "Completed template (.xlsx)", `.xlsx,${xlsxType}`);
  const [clues, answers] = csvFiles.map(file => fileField(csvGroup, `${file.label} (${file.name})`, ".csv,text/csv"));
  const controls = element("div", content);
  controls.className = "actions";
  async function preview(load) {
    const attempt = ++importAttempt;
    pendingImport = undefined;
    summary.textContent = "";
    apply.hidden = apply.disabled = true;
    try {
      const imported = await load();
      if (attempt !== importAttempt || !controls.isConnected) return;
      pendingImport = imported;
      summary.textContent = `${imported.title} · ${imported.categories.length} categories · ${imported.rows.length} point rows`;
      apply.hidden = apply.disabled = false;
      status();
    } catch (error) {
      if (attempt === importAttempt && controls.isConnected) status(error.message);
    }
  }
  button(jsonGroup, "Preview JSON", () => preview(async () => {
    if (!json.files[0]) throw new Error("Choose a JSON file first.");
    return validate(JSON.parse(await json.files[0].text()));
  }));
  button(xlsxGroup, "Preview workbook", () => preview(async () => {
    if (!xlsx.files[0]) throw new Error("Choose a completed Excel template first.");
    return importWorkbook(await xlsx.files[0].arrayBuffer());
  }));
  button(csvGroup, "Preview CSV pair", () => preview(async () => {
    if (!clues.files[0] || !answers.files[0]) throw new Error("Choose both CSV files first.");
    return importCsv(...await Promise.all([clues.files[0].text(), answers.files[0].text()]));
  }));
  const summary = element("output", controls);
  const apply = button(controls, game ? "Replace current game" : "Open in creator", () => {
    game = pendingImport;
    used.clear();
    round = "first";
    navigate("edit");
    save();
  }, true);
  apply.hidden = apply.disabled = true;
  for (const input of [json, xlsx, clues, answers]) {
    input.onchange = () => {
      importAttempt++;
      pendingImport = undefined;
      apply.hidden = apply.disabled = true;
      summary.textContent = "";
    };
  }
}

function renderTemplateButton(actions) {
  const trigger = button(actions, "Download the template!", () => {
    const dialog = $("template-dialog");
    const options = $("template-options");
    options.replaceChildren();
    const template = blankGame();
    button(options, "JSON · full game", () => {
      download("quiz-template.json", JSON.stringify(template, null, 2), "application/json");
    });
    const excel = section(options, "Excel · full game");
    element("p", excel, "Fill in the Game sheet and enter category names directly above the Clue columns.");
    button(excel, "Download Excel (.xlsx)", () => {
      try {
        download("quiz-template.xlsx", createWorkbookTemplate(), xlsxType);
      } catch (error) {
        dialog.close();
        status(error.message);
      }
    });
    const csv = section(options, "CSV pair · first round");
    element("p", csv, "Download both files. Use the same category names and point values in each.");
    const files = element("div", csv);
    files.className = "actions";
    for (const file of csvFiles) {
      button(files, `${file.label} (${file.name})`, () => download(file.name, exportCsv(template, file.key), "text/csv"));
    }
    dialog.showModal();
  }, true);
  trigger.setAttribute("aria-haspopup", "dialog");
}

function renderExport(actions) {
  const dialog = $("export-dialog");
  const trigger = button(actions, "Export As", () => {
    const options = $("export-options");
    options.replaceChildren();
    const option = (label, createFile) => button(options, label, () => {
      dialog.close();
      checked(createFile);
    });
    option("JSON · complete game", () => {
      download("quiz-game.json", JSON.stringify(game, null, 2), "application/json");
    });
    const boards = [["First round", "", game]];
    if (hasDouble()) boards.push(["Double Jeopardy", "double-", game.double]);
    for (const [label, prefix, board] of boards) {
      const group = section(options, label);
      const files = element("div", group);
      files.className = "actions";
      for (const file of csvFiles) {
        button(files, file.name, () => {
          dialog.close();
          checked(() => download(prefix + file.name, exportCsv(board, file.key), "text/csv"));
        });
      }
    }
    dialog.showModal();
  });
  trigger.setAttribute("aria-haspopup", "dialog");
}

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function play() {
  checked(() => {
    status();
    view = "play";
    render();
  });
}

function render() {
  pendingImport = undefined;
  const inGame = view === "edit" || view === "play";
  $("game-nav").hidden = !inGame;
  $("mode").textContent = "";
  $("mode").hidden = view !== "play";
  $("title").textContent = {
    start: "How would you like to start?",
    upload: "Upload a game",
    edit: "Quiz editor",
    play: game?.title.trim(),
  }[view];
  $("edit").setAttribute("aria-pressed", view === "edit");
  $("play").setAttribute("aria-pressed", view === "play");
  const content = $("content");
  content.parentElement.dataset.view = view;
  const actions = $("actions");
  content.replaceChildren();
  actions.replaceChildren();
  if (view === "start") renderStart(content);
  if (view === "upload") {
    button(actions, "Back", () => navigate(uploadBack));
    renderTemplateButton(actions);
    renderImport(content);
  }
  if (view === "edit") renderEditor(content, actions);
  if (view === "play") renderBoard(content, actions);
}

$("home").onclick = () => navigate("start");
$("play").onclick = play;
$("edit").onclick = () => {
  status();
  view = "edit";
  render();
};

render();
