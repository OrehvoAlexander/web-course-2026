// Все переменные живут внутри обработчика DOMContentLoaded — глобальных переменных нет.
document.addEventListener('DOMContentLoaded', function () {
  const config = {
    cols: 20,
    rows: 20,
    cellSize: 20,
    moveInterval: 150, // мс между шагами змейки
    fruitValue: 1      // «цена» яблока: рост змейки и очки за одно яблоко
  };

  const KEY_DIRECTIONS = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 }
  };

  // ======================= MODEL =======================
  // Состояние игры и правила. Ничего не знает про DOM и Canvas.

  function isSameCell(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function isOutside(state, cell) {
    return cell.x < 0 || cell.y < 0 || cell.x >= state.cols || cell.y >= state.rows;
  }

  function spawnApple(state) {
    const freeCells = [];
    for (let y = 0; y < state.rows; y++) {
      for (let x = 0; x < state.cols; x++) {
        const cell = { x, y };
        if (!state.snake.some((segment) => isSameCell(segment, cell))) {
          freeCells.push(cell);
        }
      }
    }
    if (freeCells.length === 0) return null;
    return freeCells[Math.floor(Math.random() * freeCells.length)];
  }

  function createState() {
    const startX = Math.floor(config.cols / 2);
    const startY = Math.floor(config.rows / 2);

    const state = {
      cols: config.cols,
      rows: config.rows,
      snake: [
        { x: startX, y: startY },
        { x: startX - 1, y: startY },
        { x: startX - 2, y: startY }
      ],
      direction: { x: 1, y: 0 },
      nextDirection: { x: 1, y: 0 },
      apple: null,
      score: 0,
      fruitValue: config.fruitValue,
      pendingGrowth: 0,
      status: 'running' // 'running' | 'over' | 'won'
    };

    state.apple = spawnApple(state);
    return state;
  }

  // Разворот на 180° игнорируется.
  function setDirection(state, direction) {
    const isReverse =
      direction.x === -state.direction.x && direction.y === -state.direction.y;
    if (isReverse) return;
    state.nextDirection = direction;
  }

  // Один шаг змейки на одну клетку.
  function step(state) {
    if (state.status !== 'running') return;

    state.direction = state.nextDirection;
    const head = state.snake[0];
    const newHead = {
      x: head.x + state.direction.x,
      y: head.y + state.direction.y
    };

    if (isOutside(state, newHead)) {
      state.status = 'over';
      return;
    }

    const eatsApple = state.apple !== null && isSameCell(newHead, state.apple);
    if (eatsApple) {
      state.pendingGrowth += state.fruitValue;
      state.score += state.fruitValue;
    }

    const isGrowing = state.pendingGrowth > 0;
    // Если змейка не растёт, хвост освободит клетку — столкновением это не считаем.
    const bodyToCheck = isGrowing ? state.snake : state.snake.slice(0, -1);
    if (bodyToCheck.some((segment) => isSameCell(segment, newHead))) {
      state.status = 'over';
      return;
    }

    state.snake.unshift(newHead);
    if (isGrowing) {
      state.pendingGrowth--;
    } else {
      state.snake.pop();
    }

    if (eatsApple) {
      state.apple = spawnApple(state);
      if (state.apple === null) state.status = 'won';
    }
  }

  // ======================= VIEW =======================
  // Отрисовка на Canvas и работа с DOM. Логики игры здесь нет.

  const canvas = document.querySelector('#board');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.querySelector('#score');
  const overlayEl = document.querySelector('#overlay');
  const overlayTitleEl = document.querySelector('#overlay-title');
  const finalScoreEl = document.querySelector('#final-score');
  const restartBtn = document.querySelector('#restart');

  canvas.width = config.cols * config.cellSize;
  canvas.height = config.rows * config.cellSize;

  function drawCell(cell, color) {
    ctx.fillStyle = color;
    ctx.fillRect(
      cell.x * config.cellSize + 1,
      cell.y * config.cellSize + 1,
      config.cellSize - 2,
      config.cellSize - 2
    );
  }

  function drawGrid() {
    ctx.strokeStyle = '#2a2c36';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < config.cols; x++) {
      ctx.moveTo(x * config.cellSize, 0);
      ctx.lineTo(x * config.cellSize, canvas.height);
    }
    for (let y = 1; y < config.rows; y++) {
      ctx.moveTo(0, y * config.cellSize);
      ctx.lineTo(canvas.width, y * config.cellSize);
    }
    ctx.stroke();
  }

  function draw(state) {
    ctx.fillStyle = '#1a1b22';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGrid();

    if (state.apple) drawCell(state.apple, '#e74c3c');

    state.snake.forEach((segment, index) => {
      drawCell(segment, index === 0 ? '#58d68d' : '#2ecc71');
    });

    scoreEl.textContent = state.score;
  }

  function showGameOver(state) {
    overlayTitleEl.textContent = state.status === 'won' ? 'Победа!' : 'Игра окончена';
    finalScoreEl.textContent = state.score;
    overlayEl.hidden = false;
  }

  function hideGameOver() {
    overlayEl.hidden = true;
  }

  // ===================== CONTROLLER =====================
  // Ввод с клавиатуры и игровой цикл (requestAnimationFrame).

  let state = createState();
  let rafId = 0;
  let lastMoveTime = 0;

  function frame(currentTime) {
    // Движение по прошедшему времени, а не на каждый кадр.
    if (currentTime - lastMoveTime >= config.moveInterval) {
      step(state);
      lastMoveTime = currentTime;
    }

    draw(state);

    if (state.status !== 'running') {
      showGameOver(state);
      return;
    }
    rafId = requestAnimationFrame(frame);
  }

  function startGame() {
    cancelAnimationFrame(rafId); // защита от двойного цикла при перезапуске
    state = createState();
    lastMoveTime = performance.now();
    hideGameOver();
    draw(state);
    rafId = requestAnimationFrame(frame);
  }

  function handleKeyDown(event) {
    const direction = KEY_DIRECTIONS[event.key];
    if (!direction) return;
    event.preventDefault();
    setDirection(state, direction);
  }

  document.addEventListener('keydown', handleKeyDown);
  restartBtn.addEventListener('click', startGame);
  startGame();
});
