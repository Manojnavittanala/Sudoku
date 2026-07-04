const boardEl = document.getElementById("board");
const difficultyEl = document.getElementById("difficulty");
const newGameBtn = document.getElementById("newGameBtn");
const checkBtn = document.getElementById("checkBtn");
const solveBtn = document.getElementById("solveBtn");
const messageEl = document.getElementById("message");
const mistakeCountEl = document.getElementById("mistakeCount");
const timerEl = document.getElementById("timer");

const BLANKS_BY_DIFFICULTY = {
  easy: 36,
  medium: 45,
  hard: 52,
  expert: 58
};

let puzzle = [];
let solution = [];
let selectedCell = null;
let mistakes = 0;
let elapsedSeconds = 0;
let timerId = null;

function createEmptyGrid() {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isSafe(grid, row, col, value) {
  for (let i = 0; i < 9; i++) {
    if (grid[row][i] === value || grid[i][col] === value) {
      return false;
    }
  }

  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (grid[r][c] === value) {
        return false;
      }
    }
  }

  return true;
}

function fillGrid(grid) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) {
        for (const value of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
          if (isSafe(grid, row, col, value)) {
            grid[row][col] = value;
            if (fillGrid(grid)) {
              return true;
            }
            grid[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function copyGrid(grid) {
  return grid.map((row) => [...row]);
}

function generatePuzzle(difficulty) {
  const grid = createEmptyGrid();
  fillGrid(grid);
  const generatedSolution = copyGrid(grid);
  const generatedPuzzle = copyGrid(grid);
  const blanks = BLANKS_BY_DIFFICULTY[difficulty];
  const positions = shuffle(Array.from({ length: 81 }, (_, index) => index));

  for (let i = 0; i < blanks; i++) {
    const row = Math.floor(positions[i] / 9);
    const col = positions[i] % 9;
    generatedPuzzle[row][col] = 0;
  }

  return { generatedPuzzle, generatedSolution };
}

function startTimer() {
  clearInterval(timerId);
  elapsedSeconds = 0;
  updateTimer();
  timerId = setInterval(() => {
    elapsedSeconds++;
    updateTimer();
  }, 1000);
}

function updateTimer() {
  const minutes = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
  const seconds = String(elapsedSeconds % 60).padStart(2, "0");
  timerEl.textContent = `${minutes}:${seconds}`;
}

function setMessage(text, type = "") {
  messageEl.textContent = text;
  messageEl.className = `message ${type}`.trim();
}

function renderBoard() {
  boardEl.innerHTML = "";

  puzzle.flat().forEach((value, index) => {
    const row = Math.floor(index / 9);
    const col = index % 9;
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.dataset.row = row;
    cell.dataset.col = col;
    cell.textContent = value || "";
    cell.setAttribute("aria-label", `Row ${row + 1}, column ${col + 1}`);

    if (value !== 0) {
      cell.classList.add("fixed");
    }

    cell.addEventListener("click", () => selectCell(cell));
    boardEl.appendChild(cell);
  });
}

function selectCell(cell) {
  selectedCell = cell;
  highlightBoard();
}

function highlightBoard() {
  const cells = [...document.querySelectorAll(".cell")];
  cells.forEach((cell) => cell.classList.remove("selected", "related", "same-number", "conflict"));

  if (!selectedCell) {
    markConflicts();
    return;
  }

  const row = Number(selectedCell.dataset.row);
  const col = Number(selectedCell.dataset.col);
  const selectedValue = selectedCell.textContent;

  cells.forEach((cell) => {
    const cellRow = Number(cell.dataset.row);
    const cellCol = Number(cell.dataset.col);
    const sameBox = Math.floor(cellRow / 3) === Math.floor(row / 3) &&
      Math.floor(cellCol / 3) === Math.floor(col / 3);

    if (cellRow === row || cellCol === col || sameBox) {
      cell.classList.add("related");
    }

    if (selectedValue && cell.textContent === selectedValue) {
      cell.classList.add("same-number");
    }
  });

  selectedCell.classList.add("selected");
  markConflicts();
}

function markConflicts() {
  const cells = [...document.querySelectorAll(".cell")];
  cells.forEach((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const value = Number(cell.textContent);

    if (value && value !== solution[row][col]) {
      cell.classList.add("conflict");
    }
  });
}

function enterNumber(value) {
  if (!selectedCell || selectedCell.classList.contains("fixed")) {
    setMessage("Select an empty square first.", "error");
    return;
  }

  const row = Number(selectedCell.dataset.row);
  const col = Number(selectedCell.dataset.col);

  if (value === 0) {
    puzzle[row][col] = 0;
    selectedCell.textContent = "";
    setMessage("Square cleared.");
    highlightBoard();
    return;
  }

  puzzle[row][col] = value;
  selectedCell.textContent = value;

  if (value !== solution[row][col]) {
    mistakes++;
    mistakeCountEl.textContent = mistakes;
    setMessage("That number does not fit here.", "error");
  } else {
    setMessage("Good move.", "success");
  }

  highlightBoard();
  checkCompletion();
}

function checkCompletion() {
  const complete = puzzle.every((row, rowIndex) =>
    row.every((value, colIndex) => value === solution[rowIndex][colIndex])
  );

  if (complete) {
    clearInterval(timerId);
    setMessage(`Solved in ${timerEl.textContent}. Nice work.`, "success");
  }
}

function checkPuzzle() {
  let empty = 0;
  let incorrect = 0;

  puzzle.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value === 0) {
        empty++;
      } else if (value !== solution[rowIndex][colIndex]) {
        incorrect++;
      }
    });
  });

  highlightBoard();

  if (incorrect > 0) {
    setMessage(`${incorrect} square${incorrect === 1 ? "" : "s"} need another look.`, "error");
  } else if (empty > 0) {
    setMessage(`${empty} empty square${empty === 1 ? "" : "s"} left.`, "success");
  } else {
    checkCompletion();
  }
}

function solvePuzzle() {
  puzzle = copyGrid(solution);
  selectedCell = null;
  renderBoard();
  clearInterval(timerId);
  setMessage("Solution revealed.", "success");
}

function newGame() {
  const generated = generatePuzzle(difficultyEl.value);
  puzzle = generated.generatedPuzzle;
  solution = generated.generatedSolution;
  selectedCell = null;
  mistakes = 0;
  mistakeCountEl.textContent = mistakes;
  renderBoard();
  startTimer();
  setMessage("Choose a square and start solving.");
}

document.querySelectorAll("[data-number]").forEach((button) => {
  button.addEventListener("click", () => enterNumber(Number(button.dataset.number)));
});

document.addEventListener("keydown", (event) => {
  if (/^[1-9]$/.test(event.key)) {
    enterNumber(Number(event.key));
  }

  if (event.key === "Backspace" || event.key === "Delete" || event.key === "0") {
    enterNumber(0);
  }
});

newGameBtn.addEventListener("click", newGame);
checkBtn.addEventListener("click", checkPuzzle);
solveBtn.addEventListener("click", solvePuzzle);
difficultyEl.addEventListener("change", newGame);

newGame();
