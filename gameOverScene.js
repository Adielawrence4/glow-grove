/**
 * GameOverScene — Fruit Match-3 Results Screen
 *
 * High scores persist in localStorage under 'fruitMatchHighScore'.
 */

class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.finalScore = data.score || 0;
    this.snapshotKey = data.snapshotKey || null;
  }

  create() {
    const { width, height } = this.cameras.main;

    this._renderBackground(width, height);
    this._renderFrozenBoard(width, height);
    this._renderPanel(width, height);
    this._renderTitle(width, height);
    this._renderTelemetry(width, height);
    this._createPlayAgainButton(width, height);
  }

  _renderBackground(width, height) {
    const bg = this.add.graphics().setDepth(-1);
    bg.fillGradientStyle(0xa8e6cf, 0xa8e6cf, 0xdcedc1, 0xffd3b6, 1);
    bg.fillRect(0, 0, width, height);
  }

  _renderFrozenBoard(width, height) {
    if (this.snapshotKey && this.textures.exists(this.snapshotKey)) {
      this.add.image(width / 2, height / 2, this.snapshotKey)
        .setDisplaySize(width, height)
        .setAlpha(0.3)
        .setDepth(0);
    }
  }

  _renderPanel(width, height) {
    const panelW = Math.min(480, width * 0.88);
    const panelH = Math.min(380, height * 0.65);
    const panelX = (width - panelW) / 2;
    const panelY = (height - panelH) / 2;

    const panel = this.add.graphics().setDepth(10);
    panel.fillStyle(0xffffff, 0.94);
    panel.fillRoundedRect(panelX, panelY, panelW, panelH, 24);
    panel.lineStyle(4, 0x52b788, 0.9);
    panel.strokeRoundedRect(panelX, panelY, panelW, panelH, 24);

    this.panelCenterX = width / 2;
    this.panelTop = panelY + 36;
    this.panelMid = panelY + panelH * 0.45;
    this.panelBottom = panelY + panelH - 70;
  }

  _renderTitle(width, height) {
    const title = this.add.text(this.panelCenterX, this.panelTop, 'Glow Grove', {
      fontFamily: '"Impact", "Arial Black", sans-serif',
      fontSize: `${Math.max(28, width * 0.055)}px`,
      color: '#f77f00',
      stroke: '#ffffff',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(20);

    this.tweens.add({
      targets: title,
      scale: { from: 1, to: 1.05 },
      duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
  }

  _renderTelemetry(width, height) {
    const highScore = this._getHighScore();
    const isNewRecord = this.finalScore >= highScore && this.finalScore > 0;

    if (isNewRecord) {
      localStorage.setItem('fruitMatchHighScore', String(this.finalScore));
    }

    const displayHigh = Math.max(highScore, this.finalScore);
    const fontSize = Math.max(16, width * 0.028);
    const font = '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif';

    this.add.text(this.panelCenterX, this.panelMid - 20, `Final Score: ${this.finalScore}`, {
      fontFamily: font, fontSize: `${fontSize}px`, color: '#2d6a4f', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(20);

    this.add.text(this.panelCenterX, this.panelMid + 20, `High Score: ${displayHigh}`, {
      fontFamily: font, fontSize: `${fontSize * 0.9}px`, color: '#d62828',
    }).setOrigin(0.5).setDepth(20);

    if (isNewRecord) {
      const record = this.add.text(this.panelCenterX, this.panelMid + 55, 'New Record!', {
        fontFamily: font, fontSize: `${fontSize * 0.85}px`, color: '#f77f00', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(20);

      this.tweens.add({
        targets: record, scale: { from: 1, to: 1.12 },
        duration: 500, yoyo: true, repeat: -1,
      });
    }
  }

  _getHighScore() {
    const stored = localStorage.getItem('fruitMatchHighScore') ||
      localStorage.getItem('candyMatchHighScore') ||
      localStorage.getItem('gridLockHighScore');
    return stored ? parseInt(stored, 10) : 0;
  }

  _createPlayAgainButton(width, height) {
    const btnW = Math.min(260, width * 0.5);
    const btnH = Math.min(52, height * 0.085);
    const btnX = this.panelCenterX;
    const btnY = this.panelBottom;

    const btnBg = this.add.graphics().setDepth(20);
    const drawBtn = (intense = false) => {
      btnBg.clear();
      btnBg.fillStyle(intense ? 0x52b788 : 0x40916c, 1);
      btnBg.fillRoundedRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
      btnBg.lineStyle(3, 0xffffff, intense ? 1 : 0.7);
      btnBg.strokeRoundedRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
    };
    drawBtn(false);

    const label = this.add.text(btnX, btnY, 'Play Again', {
      fontFamily: '"Impact", "Arial Black", sans-serif',
      fontSize: `${Math.max(18, width * 0.032)}px`,
      color: '#ffffff',
      stroke: '#2d6a4f',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(21);

    this.tweens.add({
      targets: label,
      scale: { from: 1, to: 1.08 },
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const hit = this.add.rectangle(btnX, btnY, btnW, btnH, 0x000000, 0)
      .setInteractive({ useHandCursor: true }).setDepth(22);

    hit.on('pointerover', () => drawBtn(true));
    hit.on('pointerout', () => drawBtn(false));
    hit.on('pointerdown', () => this.scene.start('GameplayScene'));
  }
}
