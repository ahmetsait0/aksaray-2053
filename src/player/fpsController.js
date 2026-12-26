import * as THREE from 'three';

const WALK_SPEED = 5.0;
const SPRINT_SPEED = 8.2;
const CROUCH_SPEED = 2.9;
const JUMP_VELOCITY = 6.2;
const GRAVITY = -18.5;

const STANDING_EYE = 1.7;
const CROUCHING_EYE = 1.05;
const STANDING_HEIGHT = 1.8;
const CROUCHING_HEIGHT = 1.15;
const PLAYER_RADIUS = 0.4;

const BASE_FOV = 75;
const SPRINT_FOV = 80;
const CROUCH_FOV = 72;

const MOUSE_SENSITIVITY = 0.0022;
const MAX_PITCH = Math.PI / 2 - 0.02;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * First-Person (FPS) hareket, zıplama, yumuşak çömelme, AABB çarpışma ve taktik fener kontrolcüsü.
 */
export function createFpsController({
  camera,
  domElement,
  gameState,
  world,
  onLockChange,
  onInteract,
  onRepairUpdate,
  onUseAbility,
}) {
  const keys = new Set();
  let ctrlHeld = false;
  let crouchToggled = false;
  let fKeyDown = false;
  let fHoldDuration = 0;
  let fTapHandled = false;
  let shakeIntensity = 0;
  let baseFov = BASE_FOV;
  let fovPunch = 0;
  let recoilRecoverPitch = 0;
  let recoilRecoverYaw = 0;

  // Taktik fener (SpotLight) kameraya bağlı çocuk nesne olarak eklenir
  const flashlight = new THREE.SpotLight(
    0xfff2d6,
    55,
    58,
    Math.PI / 6.5,
    0.48,
    1.6
  );
  flashlight.position.set(0.2, -0.16, -0.1);
  flashlight.target.position.set(0, -0.05, -12);
  flashlight.castShadow = true;
  flashlight.shadow.mapSize.set(512, 512);
  flashlight.shadow.camera.near = 0.2;
  flashlight.shadow.camera.far = 58;
  flashlight.shadow.bias = -0.0005;
  flashlight.visible = true;
  flashlight.intensity = gameState.player.flashlightOn ? 55 : 0;
  camera.add(flashlight);
  camera.add(flashlight.target);

  function syncCharacterPassives() {
    const boost = gameState.player.flashlightBoost ?? 1.0;
    flashlight.angle = Math.min(Math.PI / 3.5, (Math.PI / 6.5) * boost);
    flashlight.distance = 58 * boost;
    flashlight.shadow.camera.far = 58 * boost;
    flashlight.shadow.camera.updateProjectionMatrix();
    flashlight.intensity = gameState.player.flashlightOn ? 55 * boost : 0;
  }

  function lock() {
    try {
      const result = domElement.requestPointerLock?.();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
    } catch {
      // ESC sonrası çok hızlı tıklamada tarayıcı istisnası yoksayılır
    }
  }

  function clearInputs() {
    keys.clear();
    ctrlHeld = false;
    fKeyDown = false;
    fHoldDuration = 0;
    fTapHandled = false;
    gameState.player.isRepairing = false;
  }

  function handlePointerLockChange() {
    const locked = document.pointerLockElement === domElement;
    gameState.isLocked = locked;
    if (!locked) {
      clearInputs();
    }
    onLockChange?.(locked);
  }

  function handlePointerLockError() {
    gameState.isLocked = false;
    clearInputs();
    onLockChange?.(false);
  }

  function handleMouseMove(e) {
    if (gameState.phase !== 'playing' || !gameState.isLocked) return;
    // Windows Chromium pointer-lock ani sıçramalarını filtrele
    if (Math.abs(e.movementX) > 200 || Math.abs(e.movementY) > 200) return;

    const p = gameState.player;
    const sens =
      MOUSE_SENSITIVITY *
      (gameState.settings?.sensitivity ?? 1.0) *
      (p.adsSensitivityMult ?? 1);
    p.yaw -= e.movementX * sens;
    p.pitch = clamp(
      p.pitch - e.movementY * sens,
      -MAX_PITCH,
      MAX_PITCH
    );
  }

  function handleKeyDown(e) {
    if (gameState.phase !== 'playing' || !gameState.isLocked) return;

    if (
      e.code === 'Space' ||
      e.code === 'ControlLeft' ||
      e.code === 'ControlRight' ||
      e.code === 'KeyC' ||
      e.code === 'KeyF' ||
      e.code === 'KeyQ' ||
      e.code === 'KeyT'
    ) {
      e.preventDefault();
    }

    keys.add(e.code);

    if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
      ctrlHeld = true;
    }

    if (e.code === 'KeyC' && !e.repeat) {
      crouchToggled = !crouchToggled;
    }

    if (
      e.code === 'Space' &&
      !e.repeat &&
      gameState.player.isGrounded &&
      !gameState.player.isOnLadder
    ) {
      gameState.player.velocity.y = JUMP_VELOCITY;
      gameState.player.isGrounded = false;
    }

    if (e.code === 'KeyF' && !e.repeat) {
      fKeyDown = true;
      fHoldDuration = 0;
      const repairCand = world.getRepairCandidate?.(camera, gameState.player.position);
      if (!repairCand) {
        fTapHandled = true;
        if (onInteract) {
          onInteract();
        } else {
          world.interact?.(camera, gameState.player.position);
        }
      } else if (repairCand.kind !== 'hatch') {
        // Barikatlarda kısa basış hiçbir şey yapmaz, sadece basılı tutunca tamir edilir
        fTapHandled = true;
      } else {
        // Hasarlı kapalı kapakta kısa basış kapağı açar, 0.22 sn üstü basılı tutma takviye eder
        fTapHandled = false;
      }
    }

    if (e.code === 'KeyQ' && !e.repeat) {
      onUseAbility?.();
    }

    if (e.code === 'KeyT' && !e.repeat) {
      gameState.player.flashlightOn = !gameState.player.flashlightOn;
      const boost = gameState.player.flashlightBoost ?? 1.0;
      flashlight.intensity = gameState.player.flashlightOn ? 55 * boost : 0;
    }
  }

  function handleKeyUp(e) {
    keys.delete(e.code);
    if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
      ctrlHeld = false;
    }
    if (e.code === 'KeyF') {
      if (fKeyDown && !fTapHandled && fHoldDuration < 0.22) {
        if (onInteract) {
          onInteract();
        } else {
          world.interact?.(camera, gameState.player.position);
        }
      }
      fKeyDown = false;
      fHoldDuration = 0;
      fTapHandled = false;
      gameState.player.isRepairing = false;
    }
  }

  function handleMouseDown(e) {
    if (gameState.phase !== 'playing' || !gameState.isLocked) return;
    // Tamir sırasında sol tıka basılırsa anında tamiri bırakıp ateş edilebilsin
    if (e.button === 0 && (fKeyDown || gameState.player.isRepairing)) {
      fKeyDown = false;
      fHoldDuration = 0;
      fTapHandled = true;
      gameState.player.isRepairing = false;
    }
  }

  function overlapsHorizontally(x, z, collider) {
    return (
      x + PLAYER_RADIUS > collider.minX &&
      x - PLAYER_RADIUS < collider.maxX &&
      z + PLAYER_RADIUS > collider.minZ &&
      z - PLAYER_RADIUS < collider.maxZ
    );
  }

  function hasOverheadClearance(x, y, targetHeight) {
    const spanBottom = y + 0.05;
    const spanTop = y + targetHeight;
    for (const c of world.colliders) {
      if (!overlapsHorizontally(x, gameState.player.position.z, c)) continue;
      if (spanTop > c.minY && spanBottom < c.maxY) {
        return false;
      }
    }
    return true;
  }

  function resolveHorizontalAxis(axis, delta, feetY, bodyHeight) {
    const pos = gameState.player.position;
    pos[axis] += delta;

    const spanBottom = feetY + 0.05;
    const spanTop = feetY + bodyHeight;

    for (const c of world.colliders) {
      if (spanTop <= c.minY || spanBottom >= c.maxY) continue;
      if (!overlapsHorizontally(pos.x, pos.z, c)) continue;

      if (axis === 'x') {
        if (delta > 0) {
          pos.x = c.minX - PLAYER_RADIUS;
        } else if (delta < 0) {
          pos.x = c.maxX + PLAYER_RADIUS;
        }
        gameState.player.velocity.x = 0;
      } else {
        if (delta > 0) {
          pos.z = c.minZ - PLAYER_RADIUS;
        } else if (delta < 0) {
          pos.z = c.maxZ + PLAYER_RADIUS;
        }
        gameState.player.velocity.z = 0;
      }
    }

    const b = world.bounds;
    pos.x = clamp(pos.x, b.minX + PLAYER_RADIUS, b.maxX - PLAYER_RADIUS);
    pos.z = clamp(pos.z, b.minZ + PLAYER_RADIUS, b.maxZ - PLAYER_RADIUS);
  }

  function resolveVertical(deltaY, bodyHeight) {
    const p = gameState.player;
    const pos = p.position;
    const prevY = pos.y;
    const wasGrounded = p.isGrounded;
    pos.y += deltaY;

    let landed = false;
    const groundY = world.groundHeightAt(pos.x, pos.z, prevY);

    if (pos.y <= groundY) {
      pos.y = groundY;
      p.velocity.y = 0;
      landed = true;
    } else if (
      wasGrounded &&
      deltaY <= 0 &&
      pos.y > groundY &&
      pos.y - groundY <= 0.32
    ) {
      // Rampa inişlerinde ve ada bordüründe ayakların yere yumuşak yapışması
      pos.y = groundY;
      p.velocity.y = 0;
      landed = true;
    }

    for (const c of world.colliders) {
      if (!overlapsHorizontally(pos.x, pos.z, c)) continue;

      if (deltaY <= 0 && prevY >= c.maxY - 0.05 && pos.y < c.maxY) {
        pos.y = c.maxY;
        p.velocity.y = 0;
        landed = true;
      } else if (
        deltaY > 0 &&
        prevY + bodyHeight <= c.minY + 0.05 &&
        pos.y + bodyHeight > c.minY
      ) {
        pos.y = c.minY - bodyHeight;
        p.velocity.y = 0;
      }
    }

    p.isGrounded = landed;

    if (pos.y < -6.5) {
      pos.y = world.groundHeightAt(pos.x, pos.z, -5.5);
      p.velocity.y = 0;
      p.isGrounded = true;
    }
  }

  function syncCamera(dt = 0) {
    const p = gameState.player;
    camera.position.set(p.position.x, p.position.y + p.eyeHeight, p.position.z);
    let shakePitch = 0;
    let shakeYaw = 0;
    let shakeRoll = 0;
    if (shakeIntensity > 0.001) {
      shakePitch = (Math.random() - 0.5) * shakeIntensity * 0.12;
      shakeYaw = (Math.random() - 0.5) * shakeIntensity * 0.12;
      shakeRoll = (Math.random() - 0.5) * shakeIntensity * 0.18;
      shakeIntensity = Math.max(0, shakeIntensity - dt * 1.4);
    }
    camera.rotation.set(p.pitch + shakePitch, p.yaw + shakeYaw, shakeRoll, 'YXZ');
  }

  function update(rawDt) {
    const dt = Math.min(rawDt, 0.05);
    const p = gameState.player;

    // İleri ve sağ vektörleri yatay bakış açısından (yaw) hesapla
    let moveForward = 0;
    let moveRight = 0;
    if (gameState.isLocked) {
      if (keys.has('KeyW')) moveForward += 1;
      if (keys.has('KeyS')) moveForward -= 1;
      if (keys.has('KeyD')) moveRight += 1;
      if (keys.has('KeyA')) moveRight -= 1;
    }

    const inputLen = Math.hypot(moveForward, moveRight);
    if (inputLen > 0) {
      moveForward /= inputLen;
      moveRight /= inputLen;
    }

    const shiftHeld =
      gameState.isLocked &&
      (keys.has('ShiftLeft') || keys.has('ShiftRight'));

    const canStand = hasOverheadClearance(
      p.position.x,
      p.position.y,
      STANDING_HEIGHT
    );

    if (shiftHeld && crouchToggled && !ctrlHeld && canStand) {
      crouchToggled = false;
    }

    if (fKeyDown) {
      fHoldDuration += dt;
      if (fHoldDuration >= 0.22) {
        fTapHandled = true;
      }
    }
    onRepairUpdate?.(dt, {
      fHeld: gameState.isLocked && fKeyDown,
      holdTime: fHoldDuration,
    });

    const wantsCrouch = ctrlHeld || crouchToggled;
    const isCrouching = wantsCrouch || !canStand;
    const isAiming = Boolean(p.weapon?.isAiming);
    const isRepairing = Boolean(p.isRepairing);
    const isSprinting = shiftHeld && !isCrouching && !isAiming && !isRepairing && inputLen > 0;

    p.isCrouching = isCrouching;
    p.isSprinting = isSprinting;

    const targetEye = isCrouching ? CROUCHING_EYE : STANDING_EYE;
    p.eyeHeight += (targetEye - p.eyeHeight) * (1 - Math.exp(-12 * dt));

    const targetFov =
      isAiming && p.adsFovTarget
        ? p.adsFovTarget
        : isSprinting
          ? SPRINT_FOV
          : isCrouching
            ? CROUCH_FOV
            : BASE_FOV;
    const fovSpeed = isAiming ? (p.weapon?.adsSpeed ?? 12) : 8;
    baseFov += (targetFov - baseFov) * (1 - Math.exp(-fovSpeed * dt));
    fovPunch *= Math.exp(-26 * dt);
    if (Math.abs(fovPunch) < 0.01) fovPunch = 0;

    const nextFov = clamp(baseFov + fovPunch, 18, 92);
    if (Math.abs(camera.fov - nextFov) > 0.01) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }

    // Yumuşak kamera geri tepme toparlaması
    if (Math.abs(recoilRecoverPitch) > 0.0001 || Math.abs(recoilRecoverYaw) > 0.0001) {
      const recoverFrac = 1 - Math.exp(-10 * dt);
      const dp = recoilRecoverPitch * recoverFrac;
      const dy = recoilRecoverYaw * recoverFrac;
      p.pitch = clamp(p.pitch - dp, -MAX_PITCH, MAX_PITCH);
      p.yaw -= dy;
      recoilRecoverPitch -= dp;
      recoilRecoverYaw -= dy;
    }

    const ladder = world.ladder;
    const hatchOpen = world.isHatchOpen?.() ?? false;
    const inLadderXZ =
      ladder &&
      p.position.x >= ladder.minX &&
      p.position.x <= ladder.maxX &&
      p.position.z >= ladder.minZ &&
      p.position.z <= ladder.maxZ;
    const inShaftCenter =
      ladder &&
      Math.abs(p.position.x - (ladder.minX + ladder.maxX) / 2) < 0.65 &&
      Math.abs(p.position.z - (ladder.minZ + ladder.maxZ) / 2) < 0.65;

    let onLadder = false;
    if (inLadderXZ && p.position.y >= ladder.minY - 0.05 && p.position.y <= ladder.maxY + 0.12) {
      if (p.position.y > ladder.minY + 0.08 && p.position.y < ladder.maxY - 0.06) {
        onLadder = true;
      } else if (p.position.y >= ladder.maxY - 0.06 && hatchOpen && inShaftCenter) {
        onLadder = true;
      } else if (
        p.position.y <= ladder.minY + 0.08 &&
        p.position.z < ladder.minZ + 0.78 &&
        gameState.isLocked &&
        ((keys.has('KeyW') && p.pitch >= -0.28) || keys.has('Space'))
      ) {
        onLadder = true;
      }
    }
    p.isOnLadder = onLadder;

    if (onLadder) {
      crouchToggled = false;
      p.isCrouching = false;
      p.isSprinting = false;
      p.isGrounded = false;
      p.eyeHeight += (STANDING_EYE - p.eyeHeight) * (1 - Math.exp(-12 * dt));

      let climbDir = 0;
      if (gameState.isLocked) {
        if (keys.has('Space')) climbDir += 1;
        if (keys.has('KeyC') || ctrlHeld) climbDir -= 1;
        if (keys.has('KeyW')) climbDir += p.pitch < -0.28 ? -1 : 1;
        if (keys.has('KeyS')) climbDir += p.pitch < -0.28 ? 1 : -1;
      }
      climbDir = clamp(climbDir, -1, 1);

      const maxClimbY = hatchOpen ? ladder.maxY : -1.65;
      p.position.y = clamp(p.position.y + climbDir * 3.8 * dt, ladder.minY, maxClimbY);
      p.velocity.y = 0;

      const atExitBoundary =
        p.position.y >= ladder.maxY - 0.12 || p.position.y <= ladder.minY + 0.15;
      if (atExitBoundary) {
        const sinYaw = Math.sin(p.yaw);
        const cosYaw = Math.cos(p.yaw);
        const dirX = -sinYaw * moveForward + cosYaw * moveRight;
        const dirZ = -cosYaw * moveForward - sinYaw * moveRight;
        resolveHorizontalAxis('x', dirX * 3.2 * dt, p.position.y, STANDING_HEIGHT);
        resolveHorizontalAxis('z', dirZ * 3.2 * dt, p.position.y, STANDING_HEIGHT);
      } else {
        const targetX = clamp(p.position.x, ladder.minX + 0.42, ladder.maxX - 0.42);
        const targetZ = clamp(p.position.z, ladder.minZ + 0.42, ladder.maxZ - 0.42);
        p.position.x += (targetX - p.position.x) * (1 - Math.exp(-10 * dt));
        p.position.z += (targetZ - p.position.z) * (1 - Math.exp(-10 * dt));
        p.velocity.x = 0;
        p.velocity.z = 0;
      }
    } else {
      const weaponMult = p.weaponSpeedMult ?? 1;
      const movePassMult = p.moveSpeedMultiplier ?? 1;
      const isMeleeEquipped = Boolean(p.weapon?.isMelee);
      const backMoveMult =
        moveForward < 0 ? (isMeleeEquipped ? 0.95 : 0.92) : 1.0;
      const baseSpeed =
        (isCrouching
          ? CROUCH_SPEED
          : isSprinting
            ? SPRINT_SPEED * (p.sprintMultiplier ?? 1) * movePassMult
            : WALK_SPEED * movePassMult) *
        weaponMult *
        backMoveMult;
      const targetSpeed =
        (isAiming ? baseSpeed * 0.7 : baseSpeed) * (p.isRepairing ? 0.55 : 1.0);

      const sinYaw = Math.sin(p.yaw);
      const cosYaw = Math.cos(p.yaw);
      const dirX = -sinYaw * moveForward + cosYaw * moveRight;
      const dirZ = -cosYaw * moveForward - sinYaw * moveRight;

      const desiredVx = dirX * targetSpeed;
      const desiredVz = dirZ * targetSpeed;
      const accel = p.isGrounded ? 14 : 4.5;
      const blend = 1 - Math.exp(-accel * dt);

      p.velocity.x += (desiredVx - p.velocity.x) * blend;
      p.velocity.z += (desiredVz - p.velocity.z) * blend;

      const bodyHeight = isCrouching ? CROUCHING_HEIGHT : STANDING_HEIGHT;
      resolveHorizontalAxis('x', p.velocity.x * dt, p.position.y, bodyHeight);
      resolveHorizontalAxis('z', p.velocity.z * dt, p.position.y, bodyHeight);

      p.velocity.y += GRAVITY * dt;
      resolveVertical(p.velocity.y * dt, bodyHeight);
    }

    gameState.ui.interactPrompt =
      world.getInteractPrompt?.(camera, p.position) ?? null;

    syncCamera(dt);
  }

  document.addEventListener('pointerlockchange', handlePointerLockChange);
  document.addEventListener('pointerlockerror', handlePointerLockError);
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mousedown', handleMouseDown);
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', clearInputs);

  syncCamera();

  function dispose() {
    document.removeEventListener('pointerlockchange', handlePointerLockChange);
    document.removeEventListener('pointerlockerror', handlePointerLockError);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mousedown', handleMouseDown);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', clearInputs);
  }

  function addRecoil(pitchKick, yawKick) {
    const p = gameState.player;
    p.pitch = clamp(p.pitch + pitchKick, -MAX_PITCH, MAX_PITCH);
    p.yaw += yawKick;
    recoilRecoverPitch += pitchKick * 0.45;
    recoilRecoverYaw += yawKick * 0.45;
  }

  function addFovPunch(deltaFov) {
    fovPunch = clamp(fovPunch + deltaFov, -5.5, 4.5);
  }

  function addShake(amount) {
    shakeIntensity = Math.min(0.6, Math.max(shakeIntensity, amount));
  }

  function applyImpulse(vx, vy, vz) {
    const p = gameState.player;
    if (p.isOnLadder) return;
    p.velocity.x += vx;
    p.velocity.y += vy;
    p.velocity.z += vz;
    if (vy > 0.4) {
      p.isGrounded = false;
    }
  }

  function resetToSpawn() {
    const p = gameState.player;
    p.position.x = -11.5;
    p.position.y = 0;
    p.position.z = 7.5;
    p.velocity.x = 0;
    p.velocity.y = 0;
    p.velocity.z = 0;
    p.yaw = -1.0;
    p.pitch = 0;
    p.eyeHeight = STANDING_EYE;
    p.isGrounded = true;
    p.isCrouching = false;
    p.isSprinting = false;
    p.isOnLadder = false;
    p.flashlightOn = false;
    flashlight.intensity = 0;
    crouchToggled = false;
    shakeIntensity = 0;
    baseFov = BASE_FOV;
    fovPunch = 0;
    recoilRecoverPitch = 0;
    recoilRecoverYaw = 0;
    camera.fov = BASE_FOV;
    camera.updateProjectionMatrix();
    clearInputs();
    syncCamera(0);
  }

  return {
    lock,
    update,
    syncCharacterPassives,
    addRecoil,
    addFovPunch,
    addShake,
    applyImpulse,
    resetToSpawn,
    dispose,
  };
}
