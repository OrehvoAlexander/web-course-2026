(function () {
  'use strict';

  const SHOW_MS = 500;
  const PAUSE_MS = 250;
  const CLICK_FLASH_MS = 200;
  const NEXT_ROUND_DELAY_MS = 800;

  const pads = document.querySelectorAll('.pad');
  const levelEl = document.getElementById('level');
  const messageEl = document.getElementById('message');
  const startBtn = document.getElementById('start');

  const state = {
    sequence: [],
    playerInput: [],
    isShowing: false,
    isAcceptingInput: false,
    gameId: 0,
    timers: new Set()
  };

  function wait(ms) {
    return new Promise(function (resolve) {
      const id = setTimeout(function () {
        state.timers.delete(id);
        resolve();
      }, ms);
      state.timers.add(id);
    });
  }

  function clearAllTimers() {
    state.timers.forEach(function (id) {
      clearTimeout(id);
    });
    state.timers.clear();
  }

  function setPadsDisabled(disabled) {
    pads.forEach(function (pad) {
      pad.disabled = disabled;
    });
  }

  function clearHighlight() {
    pads.forEach(function (pad) {
      pad.classList.remove('active');
    });
  }

  async function flashPad(index, duration) {
    pads[index].classList.add('active');
    await wait(duration);
    pads[index].classList.remove('active');
  }

  async function showSequence(gameId) {
    state.isShowing = true;
    state.isAcceptingInput = false;
    setPadsDisabled(true);
    messageEl.textContent = 'Смотрите...';

    for (let i = 0; i < state.sequence.length; i++) {
      await wait(PAUSE_MS);
      if (gameId !== state.gameId) return;
      await flashPad(state.sequence[i], SHOW_MS);
      if (gameId !== state.gameId) return;
    }
    await wait(PAUSE_MS);
    if (gameId !== state.gameId) return;

    state.isShowing = false;
    state.isAcceptingInput = true;
    state.playerInput = [];
    setPadsDisabled(false);
    messageEl.textContent = 'Ваш ход';
  }

  function nextRound() {
    state.sequence.push(Math.floor(Math.random() * 4));
    levelEl.textContent = state.sequence.length;
    showSequence(state.gameId);
  }

  function endGame() {
    state.isAcceptingInput = false;
    state.isShowing = false;
    clearAllTimers();
    state.gameId++;
    setPadsDisabled(true);
    messageEl.textContent = 'Вы дошли до уровня ' + state.sequence.length;
    startBtn.disabled = false;
  }

  function startGame() {
    clearAllTimers();
    state.gameId++;
    clearHighlight();
    state.sequence = [];
    state.playerInput = [];
    startBtn.disabled = true;
    nextRound();
  }

  async function handlePadClick(index) {
    if (state.isShowing || !state.isAcceptingInput) return;

    const gameId = state.gameId;
    const step = state.playerInput.length;
    flashPad(index, CLICK_FLASH_MS);

    if (state.sequence[step] !== index) {
      endGame();
      return;
    }

    state.playerInput.push(index);

    if (state.playerInput.length === state.sequence.length) {
      state.isAcceptingInput = false;
      setPadsDisabled(true);
      messageEl.textContent = 'Верно!';
      await wait(NEXT_ROUND_DELAY_MS);
      if (gameId !== state.gameId) return;
      nextRound();
    }
  }

  pads.forEach(function (pad) {
    pad.addEventListener('click', function () {
      handlePadClick(Number(pad.dataset.index));
    });
  });

  startBtn.addEventListener('click', startGame);
})();
