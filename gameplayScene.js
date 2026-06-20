/**
 * GameplayScene — Fruit Match-3
 *
 * grid[row][col] = { color, type }
 *   type: 'normal' | 'striped_h' | 'striped_v' | 'color_bomb'
 *
 * Cascade state machine (isProcessing locked until board is 100% full):
 *   _findMatches → _clearMatches → _applyGravity → _fillEmptyCells → recurse
 */

class GameplayScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameplayScene' });
  }

  preload() {
    this._generateTileTextures();
  }

  /* ── Procedural fruit textures ─────────────────────────────────────────── */

  _generateTileTextures() {
    const size = 64;
    const cx = size / 2;
    const cy = size / 2;

    const gloss = (g, hx = cx - 8, hy = cy - 12) => {
      g.fillStyle(0xffffff, 0.42);
      g.fillEllipse(hx, hy, 16, 10);
    };

    // Red Strawberry
    {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xcc1133, 1);
      g.fillCircle(cx - 9, cy - 2, 14);
      g.fillCircle(cx + 9, cy - 2, 14);
      g.fillStyle(0xff3355, 1);
      g.fillCircle(cx, cy + 8, 20);
      g.fillStyle(0xff5577, 1);
      g.fillCircle(cx, cy + 4, 14);
      g.fillStyle(0xffeedd, 0.9);
      [[cx - 6, cy], [cx + 4, cy + 6], [cx - 2, cy + 12], [cx + 8, cy - 2]].forEach(([sx, sy]) => {
        g.fillCircle(sx, sy, 2);
      });
      g.fillStyle(0x33aa33, 1);
      g.fillEllipse(cx + 8, cy - 20, 7, 11);
      g.fillStyle(0x44cc44, 1);
      g.fillTriangle(cx - 4, cy - 18, cx + 4, cy - 18, cx, cy - 24);
      gloss(g);
      g.generateTexture('tile_red', size, size);
      g.destroy();
    }

    // Orange Slice
    {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xff8800, 1);
      g.fillCircle(cx, cy, 27);
      g.fillStyle(0xffaa33, 1);
      g.fillCircle(cx, cy, 22);
      g.fillStyle(0xffcc66, 0.85);
      g.fillCircle(cx - 5, cy - 5, 10);
      g.lineStyle(2, 0xffffff, 0.45);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        g.lineBetween(cx, cy, cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
      }
      g.fillStyle(0xffffff, 0.25);
      g.fillCircle(cx, cy, 6);
      gloss(g, cx - 6, cy - 10);
      g.generateTexture('tile_orange', size, size);
      g.destroy();
    }

    // Yellow Lemon
    {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xccaa00, 1);
      g.fillEllipse(cx, cy + 2, 32, 28);
      g.fillStyle(0xffdd22, 1);
      g.fillEllipse(cx, cy, 26, 22);
      g.fillStyle(0xffee66, 0.75);
      g.fillEllipse(cx - 6, cy - 4, 11, 9);
      g.lineStyle(2, 0xddbb00, 0.5);
      g.strokeEllipse(cx, cy + 2, 32, 28);
      g.fillStyle(0x88aa22, 1);
      g.fillEllipse(cx + 12, cy - 16, 4, 7);
      gloss(g, cx - 5, cy - 8);
      g.generateTexture('tile_yellow', size, size);
      g.destroy();
    }

    // Green Apple
    {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x228833, 1);
      g.fillCircle(cx, cy + 2, 26);
      g.fillStyle(0x44cc55, 1);
      g.fillCircle(cx - 3, cy, 22);
      g.fillStyle(0x66ee77, 0.7);
      g.fillEllipse(cx - 10, cy - 6, 12, 14);
      g.fillStyle(0x663322, 1);
      g.fillRect(cx - 2, cy - 22, 4, 8);
      g.fillStyle(0x44aa22, 1);
      g.fillEllipse(cx + 8, cy - 20, 9, 5);
      gloss(g);
      g.generateTexture('tile_green', size, size);
      g.destroy();
    }

    // Purple Grapes
    {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      const bunch = [
        [cx, cy - 14, 9], [cx - 11, cy - 4, 10], [cx + 11, cy - 4, 10],
        [cx - 6, cy + 8, 11], [cx + 6, cy + 8, 11], [cx, cy + 16, 10],
      ];
      bunch.forEach(([gx, gy, r]) => {
        g.fillStyle(0x5522aa, 1);
        g.fillCircle(gx, gy, r);
        g.fillStyle(0x8844dd, 1);
        g.fillCircle(gx - 2, gy - 2, r - 3);
      });
      g.fillStyle(0x44aa22, 1);
      g.fillRect(cx - 2, cy - 24, 4, 10);
      g.fillEllipse(cx + 6, cy - 22, 8, 5);
      gloss(g, cx - 4, cy - 8);
      g.generateTexture('tile_purple', size, size);
      g.destroy();
    }

    this._generateSpecialTextures(size);
  }

  _generateSpecialTextures(size) {
    const cx = size / 2;
    const cy = size / 2;

    // Glowing horizontal line-clear fruit
    {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.lineStyle(3, 0xffffff, 0.9);
      for (let y = 12; y < size; y += 9) {
        g.lineBetween(6, y, size - 6, y);
      }
      g.fillStyle(0xffffff, 0.35);
      g.fillRect(4, 4, size - 8, size - 8);
      g.generateTexture('overlay_striped_h', size, size);
      g.destroy();
    }

    // Glowing vertical line-clear fruit
    {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.lineStyle(3, 0xffffff, 0.9);
      for (let x = 12; x < size; x += 9) {
        g.lineBetween(x, 6, x, size - 6);
      }
      g.fillStyle(0xffffff, 0.35);
      g.fillRect(4, 4, size - 8, size - 8);
      g.generateTexture('overlay_striped_v', size, size);
      g.destroy();
    }

    // Rainbow fruit cluster (color bomb)
    {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 0.25);
      g.fillCircle(cx, cy, 30);
      const dots = [
        [0xff3355, cx - 11, cy - 9], [0xff8800, cx + 11, cy - 9],
        [0xffdd22, cx - 13, cy + 9], [0x44cc55, cx + 13, cy + 9],
        [0x8844dd, cx, cy - 2],
      ];
      dots.forEach(([color, dx, dy]) => {
        g.fillStyle(color, 1);
        g.fillCircle(dx, dy, 8);
      });
      g.lineStyle(3, 0xffffff, 0.8);
      g.strokeCircle(cx, cy, 26);
      g.fillStyle(0xffffff, 0.55);
      g.fillEllipse(cx - 9, cy - 12, 14, 9);
      g.generateTexture('tile_color_bomb', size, size);
      g.destroy();
    }

    // Glow ring for special fruits
    {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.lineStyle(3, 0xffee88, 0.85);
      g.strokeCircle(cx, cy, 28);
      g.lineStyle(2, 0xffffff, 0.5);
      g.strokeCircle(cx, cy, 24);
      g.generateTexture('overlay_glow', size, size);
      g.destroy();
    }
  }

  /* ── Scene bootstrap ───────────────────────────────────────────────────── */

  create() {
    const cam = this.cameras.main;
    const bounds = cam.getBounds();
    const viewW = cam.width;
    const viewH = cam.height;

    this.GRID_ROWS = 8;
    this.GRID_COLS = 8;
    this.COLORS = ['tile_red', 'tile_orange', 'tile_yellow', 'tile_green', 'tile_purple'];
    this.MOVE_LIMIT = 25;
    this.SWAP_DURATION = 220;
    this.HINT_DELAY = 5000;

    this.score = 0;
    this.movesRemaining = this.MOVE_LIMIT;
    this.comboMultiplier = 1;
    this.isProcessing = false;
    this.isGameOver = false;
    this.selectedCell = null;
    this.selectionHighlight = null;
    this.idleTweens = [];
    this.hintTweens = [];
    this.hintCells = null;
    this.lastInteractionTime = this.time.now;

    this._layoutGrid(viewW, viewH, bounds);

    this.grid = [];
    this.tileSprites = [];

    this._createBackground(viewW, viewH, bounds);
    this._createHUD(viewW, viewH, bounds);
    this._createGridFrame();
    this._populateGridWithoutMatches();
    this._setupInput();
    this._startIdleBreathe();
    this._scheduleHintCheck();

    this.scale.on('resize', this._onResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this._onResize, this);
      this._stopIdleBreathe();
      this._stopHint();
    });
  }

  _layoutGrid(viewW, viewH, bounds) {
    const isPortrait = viewH > viewW;
    const padding = isPortrait ? viewW * 0.025 : Math.min(viewW, viewH) * 0.045;
    const maxGrid = isPortrait
      ? viewW - padding * 2
      : Math.min(viewW, viewH) - padding * 2;

    this.cellSize = Math.floor(maxGrid / this.GRID_COLS);
    const gridPixelW = this.cellSize * this.GRID_COLS;
    const gridPixelH = this.cellSize * this.GRID_ROWS;
    this.originX = bounds.x + (viewW - gridPixelW) / 2;

    const hudReserve = isPortrait ? Math.max(44, viewH * 0.055) : Math.max(40, viewH * 0.04);
    const bottomMargin = isPortrait ? viewH * 0.015 : viewH * 0.02;
    const playAreaHeight = viewH - hudReserve - bottomMargin;
    this.originY = bounds.y + hudReserve + (playAreaHeight - gridPixelH) / 2;

    this.gridPixelW = gridPixelW;
    this.gridPixelH = gridPixelH;
  }

  _createBackground(viewW, viewH, bounds) {
    const bg = this.add.graphics().setDepth(0);
    bg.fillGradientStyle(0xa8e6cf, 0xa8e6cf, 0xdcedc1, 0xffd3b6, 1);
    bg.fillRect(bounds.x, bounds.y, viewW, viewH);
    for (let i = 0; i < 10; i++) {
      bg.fillStyle(0xffffff, 0.08);
      bg.fillCircle(
        bounds.x + Phaser.Math.Between(0, viewW),
        bounds.y + Phaser.Math.Between(0, viewH),
        Phaser.Math.Between(25, 70)
      );
    }
  }

  _createHUD(viewW, viewH, bounds) {
    const fontSize = Math.max(15, viewW * 0.026);
    const font = '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif';

    this.scoreText = this.add.text(bounds.x + 16, bounds.y + 12, 'Score: 0', {
      fontFamily: font, fontSize: `${fontSize}px`, color: '#2d6a4f',
      fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(100);

    this.movesText = this.add.text(bounds.x + viewW - 16, bounds.y + 12,
      `MOVES LEFT: ${this.movesRemaining}`, {
        fontFamily: font, fontSize: `${fontSize}px`, color: '#d62828',
        fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 3,
      }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);

    this.comboText = this.add.text(bounds.x + viewW / 2, bounds.y + 12, '', {
      fontFamily: font, fontSize: `${Math.max(14, fontSize * 0.85)}px`,
      color: '#f77f00', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 2,
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100);
  }

  _createGridFrame() {
    if (this.gridFrame) this.gridFrame.destroy();
    const frame = this.add.graphics().setDepth(1);
    frame.fillStyle(0xffffff, 0.45);
    frame.fillRoundedRect(
      this.originX - 10, this.originY - 10,
      this.gridPixelW + 20, this.gridPixelH + 20, 14
    );
    frame.lineStyle(5, 0x52b788, 0.85);
    frame.strokeRoundedRect(
      this.originX - 10, this.originY - 10,
      this.gridPixelW + 20, this.gridPixelH + 20, 14
    );
    frame.fillStyle(0xfffef9, 0.55);
    frame.fillRect(this.originX, this.originY, this.gridPixelW, this.gridPixelH);
    this.gridFrame = frame;
  }

  /* ── Grid helpers ──────────────────────────────────────────────────────── */

  _cellToPixel(row, col) {
    return {
      x: this.originX + col * this.cellSize + this.cellSize / 2,
      y: this.originY + row * this.cellSize + this.cellSize / 2,
    };
  }

  _pixelToCell(x, y) {
    const col = Math.floor((x - this.originX) / this.cellSize);
    const row = Math.floor((y - this.originY) / this.cellSize);
    if (row < 0 || row >= this.GRID_ROWS || col < 0 || col >= this.GRID_COLS) return null;
    return { row, col };
  }

  _tileScale() {
    return (this.cellSize * 0.82) / 64;
  }

  _randomColor() {
    return Phaser.Utils.Array.GetRandom(this.COLORS);
  }

  _makeCell(color = null, type = 'normal') {
    return { color: color || this._randomColor(), type };
  }

  _matchColor(cell) {
    if (!cell || cell.type === 'color_bomb') return null;
    return cell.color;
  }

  _getTextureKey(cell) {
    if (cell.type === 'color_bomb') return 'tile_color_bomb';
    return cell.color;
  }

  _delay(ms) {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  _tweenPromise(config) {
    return new Promise((resolve) => {
      this.tweens.add({ ...config, onComplete: () => resolve() });
    });
  }

  /* ── Board population ──────────────────────────────────────────────────── */

  _populateGridWithoutMatches() {
    for (let r = 0; r < this.GRID_ROWS; r++) {
      this.grid[r] = [];
      this.tileSprites[r] = [];
      for (let c = 0; c < this.GRID_COLS; c++) {
        let color;
        let attempts = 0;
        do {
          color = this._randomColor();
          attempts++;
        } while (attempts < 40 && this._wouldCreateMatch(r, c, color));
        this.grid[r][c] = this._makeCell(color);
        this._spawnTileSprite(r, c);
      }
    }
    this._verifyBoardFull();
  }

  _wouldCreateMatch(row, col, color) {
    if (col >= 2 &&
      this._matchColor(this.grid[row][col - 1]) === color &&
      this._matchColor(this.grid[row][col - 2]) === color) return true;
    if (row >= 2 &&
      this._matchColor(this.grid[row - 1][col]) === color &&
      this._matchColor(this.grid[row - 2][col]) === color) return true;
    return false;
  }

  _spawnTileSprite(row, col) {
    const cell = this.grid[row][col];
    if (!cell) return null;

    const { x, y } = this._cellToPixel(row, col);
    const scale = this._tileScale();

    if (this.tileSprites[row][col]) {
      this.tweens.killTweensOf(this.tileSprites[row][col]);
      this.tileSprites[row][col].destroy();
    }

    const container = this.add.container(x, y).setDepth(10);
    const base = this.add.image(0, 0, this._getTextureKey(cell)).setScale(scale);
    container.add(base);
    container.setData('base', base);
    container.setData('overlay', null);
    container.setData('glow', null);
    container.setAlpha(1);
    container.setScale(1);

    this._applySpecialOverlay(container, cell, scale);
    this.tileSprites[row][col] = container;
    return container;
  }

  _applySpecialOverlay(container, cell, scale) {
    const oldOverlay = container.getData('overlay');
    const oldGlow = container.getData('glow');
    if (oldOverlay) { container.remove(oldOverlay, true); container.setData('overlay', null); }
    if (oldGlow) { container.remove(oldGlow, true); container.setData('glow', null); }

    if (cell.type === 'striped_h') {
      const o = this.add.image(0, 0, 'overlay_striped_h').setScale(scale);
      container.add(o);
      container.setData('overlay', o);
    } else if (cell.type === 'striped_v') {
      const o = this.add.image(0, 0, 'overlay_striped_v').setScale(scale);
      container.add(o);
      container.setData('overlay', o);
    }

    if (cell.type !== 'normal') {
      const glow = this.add.image(0, 0, 'overlay_glow').setScale(scale);
      container.addAt(glow, 0);
      container.setData('glow', glow);
    }
  }

  /* ── Idle breathe animation ────────────────────────────────────────────── */

  _startIdleBreathe() {
    this._stopIdleBreathe();
    if (this.isProcessing || this.isGameOver) return;

    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        const sprite = this.tileSprites[r][c];
        if (!sprite) continue;
        const phase = (r * this.GRID_COLS + c) * 80;
        const tween = this.tweens.add({
          targets: sprite,
          scaleX: 1.04,
          scaleY: 1.04,
          duration: 1400 + (phase % 500),
          yoyo: true,
          repeat: -1,
          delay: phase % 600,
          ease: 'Sine.easeInOut',
        });
        this.idleTweens.push(tween);
      }
    }
  }

  _stopIdleBreathe() {
    this.idleTweens.forEach((t) => t.stop());
    this.idleTweens = [];
    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        const sprite = this.tileSprites[r][c];
        if (sprite) {
          this.tweens.killTweensOf(sprite);
          sprite.setScale(1);
        }
      }
    }
  }

  /* ── Hint system ───────────────────────────────────────────────────────── */

  _touchInteraction() {
    this.lastInteractionTime = this.time.now;
    this._stopHint();
    this._scheduleHintCheck();
  }

  _scheduleHintCheck() {
    if (this.hintTimer) this.hintTimer.remove(false);
    this.hintTimer = this.time.delayedCall(this.HINT_DELAY, () => {
      if (!this.isProcessing && !this.isGameOver) this._showHint();
    });
  }

  _findHintMove() {
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= this.GRID_ROWS || nc < 0 || nc >= this.GRID_COLS) continue;
          const cellA = this.grid[r][c];
          const cellB = this.grid[nr][nc];
          if (!cellA || !cellB) continue;

          this._swapGridData(r, c, nr, nc);
          const valid = this._findMatches().length > 0 ||
            this._isValidSpecialSwap(cellA, cellB);
          this._swapGridData(r, c, nr, nc);

          if (valid) return { r1: r, c1: c, r2: nr, c2: nc };
        }
      }
    }
    return null;
  }

  _showHint() {
    if (this.isProcessing || this.isGameOver) return;
    const hint = this._findHintMove();
    if (!hint) return;

    this.hintCells = hint;
    this._stopHint();

    [{ r: hint.r1, c: hint.c1 }, { r: hint.r2, c: hint.c2 }].forEach(({ r, c }, i) => {
      const sprite = this.tileSprites[r][c];
      if (!sprite) return;
      const { x } = this._cellToPixel(r, c);
      const nudge = i === 0 ? 7 : -7;
      const tween = this.tweens.add({
        targets: sprite,
        x: x + nudge,
        scaleX: 1.12,
        scaleY: 1.12,
        duration: 380,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        onYoyo: () => { sprite.x = x; },
      });
      this.hintTweens.push(tween);
    });

    this.hintRepeatTimer = this.time.addEvent({
      delay: 3000,
      loop: true,
      callback: () => {
        if (!this.isProcessing && !this.isGameOver) this._showHint();
        else this._stopHint();
      },
    });
  }

  _stopHint() {
    this.hintTweens.forEach((t) => t.stop());
    this.hintTweens = [];
    this.hintCells = null;
    if (this.hintRepeatTimer) {
      this.hintRepeatTimer.remove(false);
      this.hintRepeatTimer = null;
    }
    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        const sprite = this.tileSprites[r][c];
        if (sprite) {
          const { x, y } = this._cellToPixel(r, c);
          sprite.setPosition(x, y);
          sprite.setScale(1);
        }
      }
    }
  }

  /* ── Input ─────────────────────────────────────────────────────────────── */

  _setupInput() {
    this.dragStart = null;
    this.input.on('pointerdown', this._onPointerDown, this);
    this.input.on('pointerup', this._onPointerUp, this);
  }

  _onPointerDown(pointer) {
    if (this.isProcessing || this.isGameOver) return;
    this._touchInteraction();
    const cell = this._pixelToCell(pointer.worldX, pointer.worldY);
    if (!cell) return;
    this.dragStart = { x: pointer.worldX, y: pointer.worldY, row: cell.row, col: cell.col };
  }

  _onPointerUp(pointer) {
    if (this.isProcessing || this.isGameOver) {
      this._clearSelection();
      this.dragStart = null;
      return;
    }

    const cell = this._pixelToCell(pointer.worldX, pointer.worldY);
    if (!cell) {
      this._clearSelection();
      this.dragStart = null;
      return;
    }

    if (this.dragStart) {
      const dx = pointer.worldX - this.dragStart.x;
      const dy = pointer.worldY - this.dragStart.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const minDrag = this.cellSize * 0.18;

      if (dist >= minDrag) {
        let tr = this.dragStart.row;
        let tc = this.dragStart.col;
        if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1;
        else tr += dy > 0 ? 1 : -1;

        if (this._isAdjacent(this.dragStart.row, this.dragStart.col, tr, tc)) {
          this._attemptSwap(this.dragStart.row, this.dragStart.col, tr, tc);
          this._clearSelection();
          this.dragStart = null;
          return;
        }
      }

      if (this.dragStart.row === cell.row && this.dragStart.col === cell.col) {
        this._handleTapSelect(cell.row, cell.col);
        this.dragStart = null;
        return;
      }

      if (this._isAdjacent(this.dragStart.row, this.dragStart.col, cell.row, cell.col)) {
        this._attemptSwap(this.dragStart.row, this.dragStart.col, cell.row, cell.col);
        this._clearSelection();
        this.dragStart = null;
        return;
      }
    }

    this._handleTapSelect(cell.row, cell.col);
    this.dragStart = null;
  }

  _isAdjacent(r1, c1, r2, c2) {
    return (Math.abs(r1 - r2) === 1 && c1 === c2) || (Math.abs(c1 - c2) === 1 && r1 === r2);
  }

  _handleTapSelect(row, col) {
    this._touchInteraction();
    if (!this.selectedCell) {
      this.selectedCell = { row, col };
      this._showSelection(row, col);
      return;
    }
    if (this.selectedCell.row === row && this.selectedCell.col === col) {
      this._clearSelection();
      return;
    }
    if (this._isAdjacent(this.selectedCell.row, this.selectedCell.col, row, col)) {
      this._attemptSwap(this.selectedCell.row, this.selectedCell.col, row, col);
      this._clearSelection();
      return;
    }
    this.selectedCell = { row, col };
    this._showSelection(row, col);
  }

  _showSelection(row, col) {
    this._clearSelectionHighlight();
    const { x, y } = this._cellToPixel(row, col);
    this.selectionHighlight = this.add.rectangle(
      x, y, this.cellSize * 0.88, this.cellSize * 0.88, 0xffffff, 0
    ).setStrokeStyle(3, 0xf77f00, 1).setDepth(15);

    this.tweens.add({
      targets: this.selectionHighlight,
      alpha: { from: 0.4, to: 1 },
      duration: 400, yoyo: true, repeat: -1,
    });
  }

  _clearSelectionHighlight() {
    if (this.selectionHighlight) {
      this.selectionHighlight.destroy();
      this.selectionHighlight = null;
    }
  }

  _clearSelection() {
    this.selectedCell = null;
    this._clearSelectionHighlight();
  }

  /* ── Swapping ──────────────────────────────────────────────────────────── */

  _swapGridData(r1, c1, r2, c2) {
    [this.grid[r1][c1], this.grid[r2][c2]] = [this.grid[r2][c2], this.grid[r1][c1]];
    [this.tileSprites[r1][c1], this.tileSprites[r2][c2]] =
      [this.tileSprites[r2][c2], this.tileSprites[r1][c1]];
  }

  _animateSwap(r1, c1, r2, c2, duration = this.SWAP_DURATION, ease = 'Quad.easeInOut') {
    return new Promise((resolve) => {
      const spriteA = this.tileSprites[r1][c1];
      const spriteB = this.tileSprites[r2][c2];
      if (!spriteA || !spriteB) { resolve(); return; }

      const posA = this._cellToPixel(r1, c1);
      const posB = this._cellToPixel(r2, c2);
      let done = 0;
      const finish = () => { if (++done >= 2) resolve(); };

      this.tweens.add({
        targets: spriteA, x: posB.x, y: posB.y, duration, ease, onComplete: finish,
      });
      this.tweens.add({
        targets: spriteB, x: posA.x, y: posA.y, duration, ease, onComplete: finish,
      });
    });
  }

  _animateSwapReject(r1, c1, r2, c2) {
    return new Promise(async (resolve) => {
      await this._animateSwap(r1, c1, r2, c2, 240, 'Back.easeOut');
      this._swapGridData(r1, c1, r2, c2);

      const sA = this.tileSprites[r1][c1];
      const sB = this.tileSprites[r2][c2];
      const promises = [];
      if (sA) {
        promises.push(this._tweenPromise({
          targets: sA, scaleX: 1.1, scaleY: 0.9, duration: 90, yoyo: true, ease: 'Sine.easeOut',
        }));
      }
      if (sB) {
        promises.push(this._tweenPromise({
          targets: sB, scaleX: 1.1, scaleY: 0.9, duration: 90, yoyo: true, ease: 'Sine.easeOut',
        }));
      }
      await Promise.all(promises);
      resolve();
    });
  }

  async _attemptSwap(r1, c1, r2, c2) {
    if (this.isProcessing || this.isGameOver) return;
    const cellA = this.grid[r1][c1];
    const cellB = this.grid[r2][c2];
    if (!cellA || !cellB) return;

    this._stopIdleBreathe();
    this._stopHint();
    this.isProcessing = true;

    this._swapGridData(r1, c1, r2, c2);
    await this._animateSwap(r1, c1, r2, c2);

    const valid = this._findMatches().length > 0 || this._isValidSpecialSwap(cellA, cellB);

    if (!valid) {
      await this._animateSwapReject(r1, c1, r2, c2);
      this.isProcessing = false;
      this._startIdleBreathe();
      this._scheduleHintCheck();
      return;
    }

    this.movesRemaining = Math.max(0, this.movesRemaining - 1);
    this._updateMovesDisplay();
    this._touchInteraction();

    await this._runCascade([{ row: r1, col: c1 }, { row: r2, col: c2 }], true);

    if (this.movesRemaining <= 0) {
      this._triggerGameOver();
      return;
    }

    this.isProcessing = false;
    this._startIdleBreathe();
    this._scheduleHintCheck();
  }

  _isValidSpecialSwap(cellA, cellB) {
    if (cellA.type === 'color_bomb' || cellB.type === 'color_bomb') return true;
    if (cellA.type !== 'normal' && cellB.type !== 'normal') return true;
    return false;
  }

  /* ── Match detection ───────────────────────────────────────────────────── */

  _findMatches() {
    return this._findMatchGroups();
  }

  _findMatchGroups() {
    const hRuns = this._findRuns('horizontal');
    const vRuns = this._findRuns('vertical');
    const mark = Array.from({ length: this.GRID_ROWS }, () => Array(this.GRID_COLS).fill(false));

    [...hRuns, ...vRuns].forEach((run) => {
      run.cells.forEach(({ row, col }) => { mark[row][col] = true; });
    });

    const groups = [];
    const visited = Array.from({ length: this.GRID_ROWS }, () => Array(this.GRID_COLS).fill(false));

    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        if (!mark[r][c] || visited[r][c]) continue;
        const cells = [];
        const stack = [{ row: r, col: c }];
        visited[r][c] = true;

        while (stack.length) {
          const cur = stack.pop();
          cells.push(cur);
          [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([dr, dc]) => {
            const nr = cur.row + dr;
            const nc = cur.col + dc;
            if (nr >= 0 && nr < this.GRID_ROWS && nc >= 0 && nc < this.GRID_COLS &&
              mark[nr][nc] && !visited[nr][nc]) {
              visited[nr][nc] = true;
              stack.push({ row: nr, col: nc });
            }
          });
        }

        if (cells.length >= 3) {
          groups.push({
            cells,
            hRuns: hRuns.filter((run) => run.cells.every(({ row, col }) =>
              cells.some((cl) => cl.row === row && cl.col === col))),
            vRuns: vRuns.filter((run) => run.cells.every(({ row, col }) =>
              cells.some((cl) => cl.row === row && cl.col === col))),
            color: this._matchColor(this.grid[cells[0].row][cells[0].col]),
          });
        }
      }
    }
    return groups;
  }

  _findRuns(direction) {
    const runs = [];
    const isH = direction === 'horizontal';
    const outer = isH ? this.GRID_ROWS : this.GRID_COLS;
    const inner = isH ? this.GRID_COLS : this.GRID_ROWS;

    for (let i = 0; i < outer; i++) {
      let runColor = null;
      let runLen = 0;
      let runCells = [];

      for (let j = 0; j <= inner; j++) {
        const row = isH ? i : j;
        const col = isH ? j : i;
        const cell = j < inner ? this.grid[row][col] : null;
        const color = cell ? this._matchColor(cell) : null;

        if (color && color === runColor) {
          runLen++;
          runCells.push({ row, col });
        } else {
          if (runLen >= 3 && runColor) {
            runs.push({ direction, color: runColor, length: runLen, cells: [...runCells] });
          }
          runColor = color;
          runLen = color ? 1 : 0;
          runCells = color ? [{ row, col }] : [];
        }
      }
    }
    return runs;
  }

  _determineSpecialSpawn(group, swapCells) {
    const swapInGroup = swapCells.filter(({ row, col }) =>
      group.cells.some((c) => c.row === row && c.col === col));

    const pickSpawn = (candidates) => {
      if (swapInGroup.length) {
        const hit = swapInGroup.find(({ row, col }) =>
          candidates.some((c) => c.row === row && c.col === col));
        return hit || swapInGroup[0];
      }
      return candidates[Math.floor(candidates.length / 2)];
    };

    const fiveRun = [...group.hRuns, ...group.vRuns].find((r) => r.length >= 5);
    if (fiveRun) {
      return { type: 'color_bomb', color: group.color, spawnAt: pickSpawn(fiveRun.cells) };
    }

    const fourRun = group.hRuns.find((r) => r.length >= 4) ||
      group.vRuns.find((r) => r.length >= 4);
    if (fourRun) {
      return {
        type: fourRun.direction === 'horizontal' ? 'striped_h' : 'striped_v',
        color: group.color,
        spawnAt: pickSpawn(fourRun.cells),
      };
    }
    return null;
  }

  _getSpecialActivationCells(row, col, cell, matchColor = null) {
    const extras = [];
    if (!cell || cell.type === 'normal') return extras;

    if (cell.type === 'striped_h') {
      for (let c = 0; c < this.GRID_COLS; c++) extras.push({ row, col: c });
    } else if (cell.type === 'striped_v') {
      for (let r = 0; r < this.GRID_ROWS; r++) extras.push({ row: r, col });
    } else if (cell.type === 'color_bomb') {
      const target = matchColor || this._randomColor();
      for (let r = 0; r < this.GRID_ROWS; r++) {
        for (let c = 0; c < this.GRID_COLS; c++) {
          if (this._matchColor(this.grid[r][c]) === target) extras.push({ row: r, col: c });
        }
      }
    }
    return extras;
  }

  _resolveSpecialSwap(r1, c1, r2, c2) {
    const cellA = this.grid[r1][c1];
    const cellB = this.grid[r2][c2];
    const toClear = new Set();
    const add = (row, col) => {
      if (row >= 0 && row < this.GRID_ROWS && col >= 0 && col < this.GRID_COLS && this.grid[row][col]) {
        toClear.add(`${row},${col}`);
      }
    };

    if (cellA.type === 'color_bomb' && cellB.type === 'color_bomb') {
      for (let r = 0; r < this.GRID_ROWS; r++)
        for (let c = 0; c < this.GRID_COLS; c++) add(r, c);
    } else if (cellA.type === 'color_bomb' || cellB.type === 'color_bomb') {
      const other = cellA.type === 'color_bomb' ? cellB : cellA;
      const bombR = cellA.type === 'color_bomb' ? r1 : r2;
      const bombC = cellA.type === 'color_bomb' ? c1 : c2;
      add(bombR, bombC);
      const target = this._matchColor(other);
      if (target) {
        for (let r = 0; r < this.GRID_ROWS; r++) {
          for (let c = 0; c < this.GRID_COLS; c++) {
            if (this._matchColor(this.grid[r][c]) === target) {
              add(r, c);
              const sp = this.grid[r][c];
              if (sp && sp.type !== 'normal' && sp.type !== 'color_bomb') {
                this._getSpecialActivationCells(r, c, sp).forEach(({ row, col }) => add(row, col));
              }
            }
          }
        }
      }
    } else if (cellA.type !== 'normal' && cellB.type !== 'normal') {
      add(r1, c1);
      add(r2, c2);
      this._getSpecialActivationCells(r1, c1, cellA).forEach(({ row, col }) => add(row, col));
      this._getSpecialActivationCells(r2, c2, cellB).forEach(({ row, col }) => add(row, col));
    } else {
      return null;
    }

    return [...toClear].map((k) => {
      const [row, col] = k.split(',').map(Number);
      return { row, col };
    });
  }

  /* ── Cascade state machine ─────────────────────────────────────────────── */

  async _runCascade(swapCells = [], isPlayerMove = false) {
    this.isProcessing = true;
    this.comboMultiplier = 1;
    let chain = 0;

    if (isPlayerMove && swapCells.length === 2) {
      const special = this._resolveSpecialSwap(
        swapCells[0].row, swapCells[0].col,
        swapCells[1].row, swapCells[1].col
      );
      if (special && special.length > 0) {
        chain++;
        await this._clearMatches([], special, null);
        this.score += special.length * 15;
        this.scoreText.setText(`Score: ${this.score}`);
        await this._applyGravity();
        await this._fillEmptyCells();
        this._verifyBoardFull();
      }
    }

    let groups = this._findMatches();

    while (groups.length > 0) {
      chain++;
      if (chain > 1) {
        this.comboMultiplier = chain;
        this.comboText.setText(`Combo x${this.comboMultiplier}!`);
        this.tweens.add({
          targets: this.comboText, scale: { from: 1.5, to: 1 }, duration: 300,
        });
      }

      const allCells = [];
      const specials = [];

      groups.forEach((group) => {
        group.cells.forEach((cell) => {
          if (!allCells.some((c) => c.row === cell.row && c.col === cell.col)) allCells.push(cell);
        });
        const sp = this._determineSpecialSpawn(group, swapCells);
        if (sp) specials.push(sp);
        group.cells.forEach(({ row, col }) => {
          const cell = this.grid[row][col];
          if (cell && cell.type !== 'normal') {
            this._getSpecialActivationCells(row, col, cell, group.color).forEach((ex) => {
              if (!allCells.some((c) => c.row === ex.row && c.col === ex.col)) allCells.push(ex);
            });
          }
        });
      });

      const spawnMap = new Map();
      specials.forEach((sp) => {
        const key = `${sp.spawnAt.row},${sp.spawnAt.col}`;
        const pri = { color_bomb: 2, striped_h: 1, striped_v: 1 };
        const ex = spawnMap.get(key);
        if (!ex || pri[sp.type] > pri[ex.type]) spawnMap.set(key, sp);
      });

      await this._clearMatches(groups, allCells, spawnMap);

      this.score += allCells.length * 10 * this.comboMultiplier;
      this.scoreText.setText(`Score: ${this.score}`);

      swapCells = [];
      await this._applyGravity();
      await this._fillEmptyCells();
      this._verifyBoardFull();

      groups = this._findMatches();
    }

    this.comboText.setText('');
  }

  _clearMatches(groups, cells, spawnMap) {
    return new Promise((resolve) => {
      const unique = [];
      const seen = new Set();
      cells.forEach(({ row, col }) => {
        const k = `${row},${col}`;
        if (!seen.has(k) && this.grid[row][col]) {
          seen.add(k);
          unique.push({ row, col });
        }
      });

      if (unique.length === 0) { resolve(); return; }

      unique.forEach(({ row, col }) => {
        const sprite = this.tileSprites[row][col];
        if (!sprite) return;

        this._spawnPopEffect(sprite.x, sprite.y, this.grid[row][col]);

        this.tweens.killTweensOf(sprite);
        this.tweens.add({
          targets: sprite,
          scaleX: sprite.scaleX * 1.4,
          scaleY: sprite.scaleY * 1.4,
          alpha: 0,
          duration: 280,
          ease: 'Quad.easeIn',
        });
      });

      this.time.delayedCall(300, () => {
        unique.forEach(({ row, col }) => {
          const key = `${row},${col}`;
          const spawn = spawnMap ? spawnMap.get(key) : null;

          if (this.tileSprites[row][col]) {
            this.tileSprites[row][col].destroy();
            this.tileSprites[row][col] = null;
          }

          if (spawn) {
            this.grid[row][col] = {
              color: spawn.type === 'color_bomb' ? 'tile_color_bomb' : spawn.color,
              type: spawn.type,
            };
            this._spawnTileSprite(row, col);
            const ns = this.tileSprites[row][col];
            if (ns) {
              ns.setScale(0);
              this.tweens.add({
                targets: ns, scale: 1, duration: 220, ease: 'Back.easeOut',
              });
            }
          } else {
            this.grid[row][col] = null;
          }
        });
        resolve();
      });
    });
  }

  _spawnPopEffect(x, y, cell) {
    const fruitColors = {
      tile_red: 0xff3355, tile_orange: 0xff8800, tile_yellow: 0xffdd22,
      tile_green: 0x44cc55, tile_purple: 0x8844dd,
    };
    const popColor = fruitColors[cell?.color] || 0xffffff;

    const ring = this.add.circle(x, y, this.cellSize * 0.15, popColor, 0.85).setDepth(50);
    this.tweens.add({
      targets: ring, scale: 3.2, alpha: 0, duration: 320, ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });

    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12;
      const dist = Phaser.Math.Between(this.cellSize * 0.15, this.cellSize * 0.5);
      const star = this.add.star(
        x, y, 4, 3, 7,
        Phaser.Utils.Array.GetRandom([0xffffff, popColor, 0xffee88]), 1
      ).setDepth(51);

      this.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0, scale: 0, angle: Phaser.Math.Between(-90, 90),
        duration: Phaser.Math.Between(300, 480), ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  /* ── Gravity & refill (bulletproof) ────────────────────────────────────── */

  _applyGravity() {
    return new Promise((resolve) => {
      const tweens = [];

      for (let c = 0; c < this.GRID_COLS; c++) {
        const column = [];
        for (let r = 0; r < this.GRID_ROWS; r++) {
          if (this.grid[r][c]) {
            column.push({ cell: this.grid[r][c], sprite: this.tileSprites[r][c], fromRow: r });
          }
        }

        for (let r = 0; r < this.GRID_ROWS; r++) {
          this.grid[r][c] = null;
          this.tileSprites[r][c] = null;
        }

        const startRow = this.GRID_ROWS - column.length;
        column.forEach((item, idx) => {
          const targetRow = startRow + idx;
          this.grid[targetRow][c] = item.cell;
          this.tileSprites[targetRow][c] = item.sprite;

          if (item.sprite) {
            const target = this._cellToPixel(targetRow, c);
            this.tweens.killTweensOf(item.sprite);

            if (item.fromRow !== targetRow) {
              const fallDist = targetRow - item.fromRow;
              const duration = 100 + fallDist * 50;
              tweens.push(new Promise((res) => {
                this.tweens.add({
                  targets: item.sprite,
                  x: target.x, y: target.y,
                  duration, ease: 'Bounce.easeOut',
                  onComplete: res,
                });
              }));
            } else {
              item.sprite.setPosition(target.x, target.y);
            }
          }
        });
      }

      if (tweens.length === 0) resolve();
      else Promise.all(tweens).then(() => this.time.delayedCall(20, resolve));
    });
  }

  _fillEmptyCells() {
    return new Promise((resolve) => {
      const tweens = [];

      for (let c = 0; c < this.GRID_COLS; c++) {
        const gaps = [];
        for (let r = 0; r < this.GRID_ROWS; r++) {
          if (this.grid[r][c] === null) gaps.push(r);
        }

        gaps.forEach((targetRow, spawnIdx) => {
          this.grid[targetRow][c] = this._makeCell();
          const { x, y } = this._cellToPixel(targetRow, c);
          const scale = this._tileScale();
          const stackOffset = gaps.length - spawnIdx;
          const spawnY = this.originY - this.cellSize * stackOffset;

          const container = this.add.container(x, spawnY).setDepth(10);
          const base = this.add.image(0, 0, this.grid[targetRow][c].color).setScale(scale);
          container.add(base);
          container.setData('base', base);
          container.setData('overlay', null);
          container.setData('glow', null);
          this.tileSprites[targetRow][c] = container;

          const duration = 140 + stackOffset * 55;
          tweens.push(new Promise((res) => {
            this.tweens.add({
              targets: container, y, duration, ease: 'Bounce.easeOut', onComplete: res,
            });
          }));
        });
      }

      if (tweens.length === 0) resolve();
      else Promise.all(tweens).then(() => this.time.delayedCall(20, resolve));
    });
  }

  /** Safety net — guarantees zero null cells before returning control. */
  _verifyBoardFull() {
    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        if (this.grid[r][c] === null) {
          this.grid[r][c] = this._makeCell();
          this._spawnTileSprite(r, c);
        }
        if (!this.tileSprites[r][c]) {
          this._spawnTileSprite(r, c);
        } else {
          const { x, y } = this._cellToPixel(r, c);
          this.tileSprites[r][c].setPosition(x, y);
        }
      }
    }
  }

  /* ── HUD & game over ───────────────────────────────────────────────────── */

  _updateMovesDisplay() {
    this.movesText.setText(`MOVES LEFT: ${this.movesRemaining}`);
    this.movesText.setColor(this.movesRemaining <= 5 ? '#d62828' : '#2d6a4f');
  }

  _triggerGameOver() {
    if (this.isGameOver) return;
    this.isGameOver = true;
    this.isProcessing = true;
    this._stopIdleBreathe();
    this._stopHint();
    this._clearSelection();

    const snapshotKey = 'gameOverSnapshot';
    const cam = this.cameras.main;
    const rt = this.add.renderTexture(0, 0, cam.width, cam.height).setVisible(false);

    this.scoreText.setVisible(false);
    this.movesText.setVisible(false);
    this.comboText.setVisible(false);

    rt.draw(this.children.list.filter((ch) => ch !== rt && ch.depth < 100), 0, 0);

    this.scoreText.setVisible(true);
    this.movesText.setVisible(true);

    if (this.textures.exists(snapshotKey)) this.textures.remove(snapshotKey);
    rt.saveTexture(snapshotKey);
    rt.destroy();

    this.scene.start('GameOverScene', { score: this.score, snapshotKey });
  }

  _onResize(gameSize) {
    if (!this.cameras?.main) return;
    const cam = this.cameras.main;
    cam.setViewport(0, 0, gameSize.width, gameSize.height);
    const bounds = cam.getBounds();

    this._layoutGrid(gameSize.width, gameSize.height, bounds);
    this._createGridFrame();

    for (let r = 0; r < this.GRID_ROWS; r++) {
      for (let c = 0; c < this.GRID_COLS; c++) {
        const sprite = this.tileSprites[r][c];
        if (sprite) {
          const { x, y } = this._cellToPixel(r, c);
          sprite.setPosition(x, y);
          const scale = this._tileScale();
          const base = sprite.getData('base');
          const overlay = sprite.getData('overlay');
          const glow = sprite.getData('glow');
          if (base) base.setScale(scale);
          if (overlay) overlay.setScale(scale);
          if (glow) glow.setScale(scale);
          sprite.setScale(1);
        }
      }
    }

    const fontSize = Math.max(15, gameSize.width * 0.026);
    this.scoreText.setPosition(bounds.x + 16, bounds.y + 12).setFontSize(fontSize);
    this.movesText.setPosition(bounds.x + gameSize.width - 16, bounds.y + 12).setFontSize(fontSize);
    this.comboText.setPosition(bounds.x + gameSize.width / 2, bounds.y + 12)
      .setFontSize(Math.max(14, fontSize * 0.85));

    if (this.selectedCell) this._showSelection(this.selectedCell.row, this.selectedCell.col);
  }
}
