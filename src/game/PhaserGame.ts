import Phaser from 'phaser';
import { SanJaimeScene } from './scenes/SanJaimeScene.ts';

export interface PhaserGameHandle {
  game: Phaser.Game;
  scene: SanJaimeScene;
  destroy: () => void;
}

export function createSanJaimePhaserGame(
  parent: HTMLElement,
  onMoveInput: (dx: number, dy: number) => void,
  onUmbandaGraveClick?: () => void,
): PhaserGameHandle {
  const scene = new SanJaimeScene();
  scene.setMoveCallback(onMoveInput);
  if (onUmbandaGraveClick) {
    scene.setUmbandaGraveClickCallback(onUmbandaGraveClick);
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || window.innerWidth,
    height: parent.clientHeight || window.innerHeight,
    backgroundColor: '#181512',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [scene],
  });

  // Ensure Phaser canvas stays synced with dynamic viewport / mobile toolbar changes
  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      const w = parent.clientWidth || window.innerWidth;
      const h = parent.clientHeight || window.innerHeight;
      if (w > 0 && h > 0) {
        game.scale.resize(w, h);
      }
    });
    resizeObserver.observe(parent);
  }

  return {
    game,
    scene,
    destroy: () => {
      resizeObserver?.disconnect();
      game.destroy(true);
    },
  };
}
