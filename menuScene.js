/**
 * MenuScene — Fruit Match-3 Home Screen
 */

class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    this._drawBackground(width, height);
    this._createFloatingFruits(width, height);
    this._createTitle(width, height);
    this._createStartButton(width, height);

    this.tweens.add({
      targets: this.titleText,
      y: this.titleText.y - 8,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  _drawBackground(width, height) {
    const gfx = this.add.graphics();
    gfx.fillGradientStyle(0xa8e6cf, 0xa8e6cf, 0xdcedc1, 0xffd3b6, 1);
    gfx.fillRect(0, 0, width, height);

    for (let i = 0; i < 6; i++) {
      gfx.fillStyle(0xffffff, 0.1);
      gfx.fillCircle(
        width * (0.1 + i * 0.16),
        height * (0.12 + (i % 3) * 0.08),
        35 + (i % 3) * 12
      );
    }
  }

  _createFloatingFruits(width, height) {
    const isPortrait = height > width;
    const fruits = [
      { color: 0xff3355, r: 22 }, { color: 0xff8800, r: 24 },
      { color: 0xffdd22, r: 20 }, { color: 0x44cc55, r: 23 },
      { color: 0x8844dd, r: 21 },
    ];

    fruits.forEach((f, i) => {
      const x = width * (0.12 + i * 0.19);
      const y = height * (isPortrait ? 0.62 : 0.7) + (i % 2) * 16;
      const circle = this.add.circle(x, y, f.r, f.color, 0.9);
      circle.setStrokeStyle(3, 0xffffff, 0.55);

      this.tweens.add({
        targets: circle,
        y: y - 16,
        scaleX: 1.06,
        scaleY: 0.94,
        duration: 1000 + i * 150,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
  }

  _createTitle(width, height) {
    const isPortrait = height > width;
    const subtitleY = height * (isPortrait ? 0.13 : 0.18);
    const titleY = height * (isPortrait ? 0.24 : 0.32);
    const taglineY = height * (isPortrait ? 0.35 : 0.44);

    this.add.text(width * 0.5, subtitleY, 'Juicy Fruit Match', {
      fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
      fontSize: `${Math.max(14, width * 0.022)}px`,
      color: '#2d6a4f',
      fontStyle: 'italic',
    }).setOrigin(0.5);

    this.titleText = this.add.text(width * 0.5, titleY, 'Glow Grove', {
      fontFamily: '"Impact", "Arial Black", sans-serif',
      fontSize: `${Math.max(46, width * 0.095)}px`,
      color: '#f77f00',
      stroke: '#ffffff',
      strokeThickness: 6,
      shadow: { offsetX: 2, offsetY: 4, color: '#d62828', blur: 10, fill: true },
    }).setOrigin(0.5);

    this.add.text(width * 0.5, taglineY, 'Swap · Match · Cascade!', {
      fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
      fontSize: `${Math.max(14, width * 0.024)}px`,
      color: '#40916c',
    }).setOrigin(0.5);
  }

  _createStartButton(width, height) {
    const isPortrait = height > width;
    const btnW = Math.min(280, width * 0.55);
    const btnH = Math.min(56, height * 0.09);
    const btnX = width * 0.5;
    const btnY = height * (isPortrait ? 0.5 : 0.62);

    const btnBg = this.add.graphics();
    const drawBtn = (hover = false) => {
      btnBg.clear();
      btnBg.fillStyle(hover ? 0x52b788 : 0x40916c, 1);
      btnBg.fillRoundedRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 28);
      btnBg.lineStyle(3, 0xffffff, hover ? 1 : 0.75);
      btnBg.strokeRoundedRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 28);
    };
    drawBtn(false);

    const label = this.add.text(btnX, btnY, 'PLAY', {
      fontFamily: '"Impact", "Arial Black", sans-serif',
      fontSize: `${Math.max(22, width * 0.04)}px`,
      color: '#ffffff',
      stroke: '#2d6a4f',
      strokeThickness: 2,
    }).setOrigin(0.5);

    const hit = this.add.rectangle(btnX, btnY, btnW, btnH, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    hit.on('pointerover', () => drawBtn(true));
    hit.on('pointerout', () => drawBtn(false));
    hit.on('pointerdown', () => {
      this.tweens.add({
        targets: [label, btnBg],
        scaleX: 0.94, scaleY: 0.94,
        duration: 80, yoyo: true,
        onComplete: () => this.scene.start('GameplayScene'),
      });
    });
  }
}
