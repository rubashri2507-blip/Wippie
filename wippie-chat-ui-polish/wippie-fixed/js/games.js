/**
 * Wippie Chat - Mini Games Module
 */

const Games = {
  user: null,
  scores: { tictactoe: 0, rps: 0, memory: 0 },

  init() {
    this.user = Sidebar.init('games');
    if (!this.user) return;

    this.scores = Storage.getGameScores(this.user.id);
    this.updateScoreDisplays();
    this.initTicTacToe();
    this.initRPS();
    this.initMemoryGame();
  },

  updateScoreDisplays() {
    document.getElementById('tttScore').textContent = this.scores.tictactoe;
    document.getElementById('rpsScore').textContent = this.scores.rps;
    document.getElementById('memoryScore').textContent = this.scores.memory;
  },

  saveScore(game, increment = 1) {
    this.scores[game] += increment;
    Storage.saveGameScores(this.user.id, this.scores);
    this.updateScoreDisplays();
  },

  /* --- Tic Tac Toe --- */
  initTicTacToe() {
    this.tttBoard = Array(9).fill('');
    this.tttCurrent = 'X';
    this.tttGameOver = false;
    this.renderTTT();

    document.getElementById('tttRestart')?.addEventListener('click', () => {
      this.tttBoard = Array(9).fill('');
      this.tttCurrent = 'X';
      this.tttGameOver = false;
      document.getElementById('tttStatus').textContent = "Your turn (X)";
      this.renderTTT();
    });
  },

  renderTTT() {
    const board = document.getElementById('tttBoard');
    if (!board) return;

    board.innerHTML = this.tttBoard.map((cell, i) => `
      <button class="ttt-cell ${cell ? 'taken ' + cell.toLowerCase() : ''}" data-index="${i}">
        ${cell}
      </button>
    `).join('');

    board.querySelectorAll('.ttt-cell').forEach(cell => {
      cell.addEventListener('click', () => this.handleTTTClick(parseInt(cell.dataset.index)));
    });
  },

  handleTTTClick(index) {
    if (this.tttGameOver || this.tttBoard[index]) return;

    this.tttBoard[index] = this.tttCurrent;
    this.renderTTT();

    const winner = this.checkTTTWinner();
    if (winner) {
      this.tttGameOver = true;
      if (winner === 'X') {
        document.getElementById('tttStatus').textContent = 'You win! 🎉';
        this.saveScore('tictactoe');
        this.highlightTTTWin();
      } else {
        document.getElementById('tttStatus').textContent = "It's a draw!";
      }
      return;
    }

    this.tttCurrent = this.tttCurrent === 'X' ? 'O' : 'X';
    document.getElementById('tttStatus').textContent = this.tttCurrent === 'X' ? 'Your turn (X)' : 'AI thinking...';

    if (this.tttCurrent === 'O') {
      setTimeout(() => this.tttAIMove(), 500);
    }
  },

  tttAIMove() {
    const empty = this.tttBoard.map((c, i) => c ? null : i).filter(i => i !== null);
    if (empty.length === 0) return;

    const move = empty[Math.floor(Math.random() * empty.length)];
    this.tttBoard[move] = 'O';
    this.renderTTT();

    const winner = this.checkTTTWinner();
    if (winner) {
      this.tttGameOver = true;
      document.getElementById('tttStatus').textContent = winner === 'O' ? 'AI wins! Try again!' : "It's a draw!";
      if (winner === 'draw') this.highlightTTTWin();
      return;
    }

    this.tttCurrent = 'X';
    document.getElementById('tttStatus').textContent = 'Your turn (X)';
  },

  checkTTTWinner() {
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (const [a,b,c] of wins) {
      if (this.tttBoard[a] && this.tttBoard[a] === this.tttBoard[b] && this.tttBoard[a] === this.tttBoard[c]) {
        this.tttWinLine = [a,b,c];
        return this.tttBoard[a];
      }
    }
    if (this.tttBoard.every(c => c)) return 'draw';
    return null;
  },

  highlightTTTWin() {
    if (this.tttWinLine) {
      this.tttWinLine.forEach(i => {
        document.querySelector(`.ttt-cell[data-index="${i}"]`)?.classList.add('win');
      });
    }
  },

  /* --- Rock Paper Scissors --- */
  initRPS() {
    this.rpsChoices = { rock: '🪨', paper: '📄', scissors: '✂️' };

    document.querySelectorAll('.rps-btn').forEach(btn => {
      btn.addEventListener('click', () => this.playRPS(btn.dataset.choice));
    });

    document.getElementById('rpsRestart')?.addEventListener('click', () => {
      document.getElementById('rpsResult').innerHTML = '<p>Choose your weapon!</p>';
      document.querySelectorAll('.rps-btn').forEach(b => b.classList.remove('selected'));
    });
  },

  playRPS(playerChoice) {
    const choices = ['rock', 'paper', 'scissors'];
    const aiChoice = choices[Math.floor(Math.random() * 3)];

    document.querySelectorAll('.rps-btn').forEach(b => b.classList.remove('selected'));
    document.querySelector(`.rps-btn[data-choice="${playerChoice}"]`)?.classList.add('selected');

    let result;
    if (playerChoice === aiChoice) result = 'draw';
    else if (
      (playerChoice === 'rock' && aiChoice === 'scissors') ||
      (playerChoice === 'paper' && aiChoice === 'rock') ||
      (playerChoice === 'scissors' && aiChoice === 'paper')
    ) result = 'win';
    else result = 'lose';

    const resultEl = document.getElementById('rpsResult');
    resultEl.innerHTML = `
      <div class="rps-vs">
        <span>${this.rpsChoices[playerChoice]}</span>
        <span class="vs-text">VS</span>
        <span>${this.rpsChoices[aiChoice]}</span>
      </div>
      <p class="rps-result-text">
        ${result === 'win' ? 'You win! 🎉' : result === 'lose' ? 'You lose! Try again!' : "It's a draw!"}
      </p>
    `;

    if (result === 'win') this.saveScore('rps');
  },

  /* --- Memory Card Game --- */
  initMemoryGame() {
    this.memoryEmojis = ['🎮', '🎨', '🎵', '🌟', '🎯', '🎪', '🎭', '🎲'];
    this.memoryCards = [];
    this.memoryFlipped = [];
    this.memoryMatched = 0;
    this.memoryMoves = 0;
    this.memoryLocked = false;

    document.getElementById('memoryRestart')?.addEventListener('click', () => this.startMemoryGame());
    this.startMemoryGame();
  },

  startMemoryGame() {
    const pairs = [...this.memoryEmojis, ...this.memoryEmojis];
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }

    this.memoryCards = pairs;
    this.memoryFlipped = [];
    this.memoryMatched = 0;
    this.memoryMoves = 0;
    this.memoryLocked = false;

    document.getElementById('memoryMoves').textContent = '0';
    document.getElementById('memoryMatched').textContent = '0';
    this.renderMemoryBoard();
  },

  renderMemoryBoard() {
    const board = document.getElementById('memoryBoard');
    if (!board) return;

    board.innerHTML = this.memoryCards.map((emoji, i) => {
      const isFlipped = this.memoryFlipped.includes(i);
      const isMatched = this.memoryFlipped.includes(i) && this.memoryFlipped.filter(x => this.memoryCards[x] === emoji).length >= 2;
      return `
        <div class="memory-card-item ${isFlipped ? 'flipped' : ''} ${isMatched ? 'matched' : ''}" data-index="${i}">
          <div class="memory-card-inner">
            <div class="memory-card-front">?</div>
            <div class="memory-card-back">${emoji}</div>
          </div>
        </div>
      `;
    }).join('');

    board.querySelectorAll('.memory-card-item').forEach(card => {
      card.addEventListener('click', () => this.flipMemoryCard(parseInt(card.dataset.index)));
    });
  },

  flipMemoryCard(index) {
    if (this.memoryLocked || this.memoryFlipped.includes(index)) return;
    if (this.memoryFlipped.length >= 2) return;

    this.memoryFlipped.push(index);
    this.renderMemoryBoard();

    if (this.memoryFlipped.length === 2) {
      this.memoryMoves++;
      document.getElementById('memoryMoves').textContent = this.memoryMoves;

      const [a, b] = this.memoryFlipped;
      if (this.memoryCards[a] === this.memoryCards[b]) {
        this.memoryMatched++;
        document.getElementById('memoryMatched').textContent = this.memoryMatched;
        this.memoryFlipped = [];

        if (this.memoryMatched === this.memoryEmojis.length) {
          this.saveScore('memory');
          Auth.toast('You completed the memory game! 🎉', 'success');
        }
      } else {
        this.memoryLocked = true;
        setTimeout(() => {
          this.memoryFlipped = [];
          this.memoryLocked = false;
          this.renderMemoryBoard();
        }, 800);
      }
    }
  }
};

document.addEventListener('DOMContentLoaded', () => Games.init());
