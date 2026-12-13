/**
 * Merkezi oyun durumu (Co-op uyumlu tek kaynak).
 * Faz 5'te çok oyunculu senkronizasyon doğrudan bu yapı üzerinden genişletilecektir.
 */
export function createGameState() {
  return {
    mode: 'solo',
    isLocked: false,
    player: {
      id: 'local',
      position: { x: -11.5, y: 0, z: 7.5 }, // Kavşak meydanı — karakola ve kuleye bakış
      velocity: { x: 0, y: 0, z: 0 },
      yaw: -1.0,
      pitch: 0,
      eyeHeight: 1.7,
      isGrounded: true,
      isSprinting: false,
      isCrouching: false,
      isOnLadder: false,
      flashlightOn: false,
      health: 100,
      armor: 50,
    },
    world: {
      hatchOpen: false,
    },
    ui: {
      interactPrompt: null,
    },
    perf: {
      fps: 0,
      frameMs: 0,
    },
  };
}
