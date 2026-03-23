// ── State ─────────────────────────────────────────────────────────────
let board = Array(9).fill(null);
let humanMark  = 'X';
let aiMark     = 'O';
let currentTurn = 'X';        // X always goes first
let gameOver   = false;
let difficulty = 'medium';    // easy | medium | hard
let scores     = { X:0, O:0, D:0 };

const WINS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

// ── Init board DOM ────────────────────────────────────────────────────
function initBoard() {
  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.idx = i;
    cell.addEventListener('click', () => onCellClick(i));
    boardEl.appendChild(cell);
  }
}

function renderBoard(winLine = []) {
  const cells = document.querySelectorAll('.cell');
  cells.forEach((cell, i) => {
    const val = board[i];
    cell.className = 'cell' + (val ? ' taken' : '') + (gameOver && !val ? ' locked' : '');
    if (val === 'X') { cell.classList.add('x-cell'); cell.innerHTML = `<span class="mark-x">✕</span>`; }
    else if (val === 'O') { cell.classList.add('o-cell'); cell.innerHTML = `<span class="mark-o">○</span>`; }
    else { cell.innerHTML = ''; }
    if (winLine.includes(i)) cell.classList.add('winning');
  });
}

// ── Game logic ────────────────────────────────────────────────────────
function checkWinner(b) {
  for (const [a, mid, c] of WINS) {
    if (b[a] && b[a] === b[mid] && b[a] === b[c]) return { winner: b[a], line: [a, mid, c] };
  }
  if (b.every(v => v)) return { winner: 'draw', line: [] };
  return null;
}

function onCellClick(idx) {
  if (gameOver || board[idx] || currentTurn !== humanMark) return;
  placeMove(idx, humanMark);
}

function placeMove(idx, mark) {
  board[idx] = mark;
  const cell = document.querySelectorAll('.cell')[idx];
  cell.classList.add('pop');

  const result = checkWinner(board);
  if (result) {
    endGame(result);
    return;
  }

  currentTurn = currentTurn === 'X' ? 'O' : 'X';

  if (currentTurn === aiMark && !gameOver) {
    setStatus('o-turn', '🤖 TicBot is thinking…');
    showThinking(true);
    renderBoard();
    setTimeout(() => {
      showThinking(false);
      const aiIdx = getAiMove();
      placeMove(aiIdx, aiMark);
    }, difficulty === 'hard' ? 600 : 400);
  } else {
    renderBoard();
    setStatus('x-turn', `Your turn — place ${humanMark === 'X' ? '✕' : '○'}`);
  }
}

function endGame(result) {
  gameOver = true;
  if (result.winner === 'draw') {
    scores.D++;
    setStatus('draw', "🤝 It's a draw!");
    renderBoard();
  } else if (result.winner === humanMark) {
    scores[humanMark]++;
    setStatus('win', '🎉 You win! Amazing!');
    renderBoard(result.line);
  } else {
    scores[aiMark]++;
    setStatus('win', '🤖 TicBot wins! Try again?');
    renderBoard(result.line);
  }
  updateScores();
}

function updateScores() {
  document.getElementById('score-x').textContent = humanMark === 'X' ? scores.X : scores.O;
  document.getElementById('score-o').textContent = aiMark === 'O' ? scores.O : scores.X;
  document.getElementById('score-d').textContent = scores.D;
}

function setStatus(cls, msg) {
  const el = document.getElementById('status');
  el.className = 'status-banner ' + cls;
  el.textContent = msg;
}

function showThinking(show) {
  document.getElementById('thinking').className = 'thinking' + (show ? ' show' : '');
}

// ── AI: Minimax with Alpha-Beta Pruning ───────────────────────────────
function getAiMove() {
  if (difficulty === 'easy') return getEasyMove();
  if (difficulty === 'medium') return Math.random() < 0.5 ? getEasyMove() : getBestMove();
  return getBestMove();
}

function getEasyMove() {
  const empty = board.map((v,i) => v ? null : i).filter(v => v !== null);
  return empty[Math.floor(Math.random() * empty.length)];
}

function getBestMove() {
  let bestScore = -Infinity, bestIdx = -1;
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      board[i] = aiMark;
      const score = minimax(board, 0, false, -Infinity, Infinity);
      board[i] = null;
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
  }
  return bestIdx;
}

function minimax(b, depth, isMaximising, alpha, beta) {
  const result = checkWinner(b);
  if (result) {
    if (result.winner === aiMark)    return 10 - depth;
    if (result.winner === humanMark) return depth - 10;
    return 0; // draw
  }

  if (isMaximising) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = aiMark;
        best = Math.max(best, minimax(b, depth + 1, false, alpha, beta));
        b[i] = null;
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break; // α-β pruning
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = humanMark;
        best = Math.min(best, minimax(b, depth + 1, true, alpha, beta));
        b[i] = null;
        beta = Math.min(beta, best);
        if (beta <= alpha) break; // α-β pruning
      }
    }
    return best;
  }
}

// ── Controls ──────────────────────────────────────────────────────────
function resetGame() {
  board = Array(9).fill(null);
  gameOver = false;
  currentTurn = 'X';
  showThinking(false);

  // Human always goes first (as X), AI is O
  if (humanMark === 'X') {
    setStatus('x-turn', `Your turn — place ✕`);
    renderBoard();
  } else {
    // AI goes first
    setStatus('o-turn', '🤖 TicBot goes first…');
    showThinking(true);
    renderBoard();
    setTimeout(() => {
      showThinking(false);
      const aiIdx = getAiMove();
      placeMove(aiIdx, aiMark);
    }, 600);
  }
}

function switchSides() {
  humanMark = humanMark === 'X' ? 'O' : 'X';
  aiMark    = aiMark    === 'O' ? 'X' : 'O';
  scores = { X:0, O:0, D:0 };
  updateScores();

  // Update score labels
  document.querySelector('.x-label').textContent = humanMark === 'X' ? 'You ✕' : 'AI ✕';
  document.querySelector('.o-label').textContent = aiMark    === 'O' ? 'AI ○'  : 'You ○';

  resetGame();
}

function setDiff(d) {
  difficulty = d;
  document.querySelectorAll('.diff-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.diff === d);
  });
}

// ── Start ─────────────────────────────────────────────────────────────
initBoard();
resetGame();
