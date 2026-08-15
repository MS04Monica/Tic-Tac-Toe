const cells = document.querySelectorAll(".cell");
const statusText = document.querySelector("#status");
const resetBtn = document.querySelector("#reset-btn");
const mode2pBtn = document.querySelector("#mode-2p");
const modeAiBtn = document.querySelector("#mode-ai");
const winningLine = document.querySelector("#winning-line");
const boardWrapper = document.querySelector(".board-wrapper");

const scoreXElem = document.querySelector("#score-x");
const scoreOElem = document.querySelector("#score-o");
const scoreDrawsElem = document.querySelector("#score-draws");

const winConditions = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

let options = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let running = true;
let isAiMode = false;
let scores = { x: 0, o: 0, draws: 0 };

// Audio Synth
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(freq, type = "sine", duration = 0.1) {
  if (audioCtx.state === "suspended") audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.00001,
    audioCtx.currentTime + duration,
  );
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function initGame() {
  cells.forEach((cell) => cell.addEventListener("click", cellClicked));
  resetBtn.addEventListener("click", restartGame);
  mode2pBtn.addEventListener("click", () => switchMode(false));
  modeAiBtn.addEventListener("click", () => switchMode(true));
  statusText.textContent = `Player ${currentPlayer}'s turn`;
}

function switchMode(aiSelected) {
  isAiMode = aiSelected;
  mode2pBtn.classList.toggle("active", !aiSelected);
  modeAiBtn.classList.toggle("active", aiSelected);
  restartGame();
}

function cellClicked() {
  const cellIndex = this.getAttribute("data-index");

  if (options[cellIndex] !== "" || !running) return;

  makeMove(this, cellIndex);

  if (running && isAiMode && currentPlayer === "O") {
    setTimeout(aiBestMove, 300);
  }
}

function makeMove(cell, index) {
  options[index] = currentPlayer;
  cell.textContent = currentPlayer;
  cell.classList.add(currentPlayer.toLowerCase());
  playSound(currentPlayer === "X" ? 440 : 554, "triangle");

  checkWinner();
}

// Unbeatable Minimax AI Logic
function aiBestMove() {
  let bestScore = -Infinity;
  let bestMove;
  for (let i = 0; i < 9; i++) {
    if (options[i] === "") {
      options[i] = "O";
      let score = minimax(options, 0, false);
      options[i] = "";
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
  }
  if (bestMove !== undefined) {
    const targetCell = document.querySelector(
      `.cell[data-index="${bestMove}"]`,
    );
    makeMove(targetCell, bestMove);
  }
}

function minimax(board, depth, isMaximizing) {
  let result = checkBoardState(board);
  if (result !== null) {
    if (result === "O") return 10 - depth;
    if (result === "X") return depth - 10;
    if (result === "draw") return 0;
  }

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "O";
        let score = minimax(board, depth + 1, false);
        board[i] = "";
        bestScore = Math.max(score, bestScore);
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "X";
        let score = minimax(board, depth + 1, true);
        board[i] = "";
        bestScore = Math.min(score, bestScore);
      }
    }
    return bestScore;
  }
}

function checkBoardState(b) {
  for (let c of winConditions) {
    if (b[c[0]] && b[c[0]] === b[c[1]] && b[c[0]] === b[c[2]]) return b[c[0]];
  }
  if (!b.includes("")) return "draw";
  return null;
}

function changePlayer() {
  currentPlayer = currentPlayer === "X" ? "O" : "X";
  statusText.textContent =
    isAiMode && currentPlayer === "O"
      ? "AI is thinking..."
      : `Player ${currentPlayer}'s turn`;
}

function checkWinner() {
  let winningCondition = null;

  for (let i = 0; i < winConditions.length; i++) {
    const condition = winConditions[i];
    const cellA = options[condition[0]];
    const cellB = options[condition[1]];
    const cellC = options[condition[2]];

    if (cellA === "" || cellB === "" || cellC === "") continue;

    if (cellA === cellB && cellB === cellC) {
      winningCondition = condition;
      break;
    }
  }

  if (winningCondition) {
    statusText.textContent =
      isAiMode && currentPlayer === "O"
        ? "AI wins!"
        : `Player ${currentPlayer} wins!`;
    running = false;
    highlightWinningCells(winningCondition);
    drawWinningLine(winningCondition);
    playSound(659, "sine", 0.3);

    // Update Scores
    if (currentPlayer === "X") scores.x++;
    else scores.o++;
    updateScoreboard();

    // Trigger Confetti
    if (typeof confetti === "function")
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
  } else if (!options.includes("")) {
    statusText.textContent = `It's a draw!`;
    running = false;
    scores.draws++;
    updateScoreboard();
    playSound(220, "sawtooth", 0.3);
  } else {
    changePlayer();
  }
}

function updateScoreboard() {
  scoreXElem.textContent = scores.x;
  scoreOElem.textContent = scores.o;
  scoreDrawsElem.textContent = scores.draws;
}

function highlightWinningCells(condition) {
  condition.forEach((index) => cells[index].classList.add("winner"));
}

function drawWinningLine(condition) {
  const firstCell = cells[condition[0]].getBoundingClientRect();
  const lastCell = cells[condition[2]].getBoundingClientRect();
  const wrapperRect = boardWrapper.getBoundingClientRect();

  const x1 = firstCell.left + firstCell.width / 2 - wrapperRect.left;
  const y1 = firstCell.top + firstCell.height / 2 - wrapperRect.top;
  const x2 = lastCell.left + lastCell.width / 2 - wrapperRect.left;
  const y2 = lastCell.top + lastCell.height / 2 - wrapperRect.top;

  winningLine.setAttribute("x1", x1);
  winningLine.setAttribute("y1", y1);
  winningLine.setAttribute("x2", x2);
  winningLine.setAttribute("y2", y2);
}

function restartGame() {
  currentPlayer = "X";
  options = ["", "", "", "", "", "", "", "", ""];
  statusText.textContent = `Player ${currentPlayer}'s turn`;
  cells.forEach((cell) => {
    cell.textContent = "";
    cell.classList.remove("x", "o", "winner");
  });
  winningLine.setAttribute("x1", 0);
  winningLine.setAttribute("y1", 0);
  winningLine.setAttribute("x2", 0);
  winningLine.setAttribute("y2", 0);
  running = true;
}

initGame();
