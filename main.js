/**
 * Fruit Crush — Juicy Match-3 — Global Engine Setup
 *
 * Registers all scene classes and boots the Phaser 3 runtime with fluid
 * cross-platform scaling (mobile portrait, tablet, desktop).
 */

const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#dcedc1',
  roundPixels: true,
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: true,
    powerPreference: 'high-performance',
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    pixelRatio: window.devicePixelRatio,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false,
    },
  },
  scene: [MenuScene, GameplayScene, GameOverScene],
};

window.addEventListener('load', () => {
  new Phaser.Game(config);
});
