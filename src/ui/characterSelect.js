import * as THREE from 'three';
import { CHARACTERS } from '../data/characters.js';
import { WEAPONS } from '../data/weapons.js';
import {
  createCharacterModel,
  disposeCharacterModel,
} from '../player/characterModels.js';

/**
 * 5 Uzman Çavuş Karakter Seçim Ekranı:
 * Solda 5 karakter kartı, ortada etkileşimli 3D dönen tam boy önizleme,
 * sağda rol, hasar/atış hızı barları ve 4'lü teçhizat listesi.
 */
export function createCharacterSelect({ onStartSolo }) {
  const screenEl = document.getElementById('char-select-screen');
  const rosterEl = document.getElementById('char-roster');
  const canvasEl = document.getElementById('char-preview-canvas');
  const previewNameEl = document.getElementById('preview-name');

  const detailCodeEl = document.getElementById('detail-code');
  const detailNameEl = document.getElementById('detail-name');
  const detailRoleEl = document.getElementById('detail-role');
  const detailPerkEl = document.getElementById('detail-perk');
  const detailDescEl = document.getElementById('detail-desc');
  const detailPassiveNameEl = document.getElementById('detail-passive-name');
  const detailPassiveDescEl = document.getElementById('detail-passive-desc');
  const detailAbilityNameEl = document.getElementById('detail-ability-name');
  const detailAbilityMetaEl = document.getElementById('detail-ability-meta');
  const detailAbilityDescEl = document.getElementById('detail-ability-desc');
  const primaryNameEl = document.getElementById('detail-primary-name');
  const primarySubEl = document.getElementById('detail-primary-sub');
  const barDamageEl = document.getElementById('bar-damage');
  const barFirerateEl = document.getElementById('bar-firerate');

  const loadout1El = document.getElementById('loadout-1');
  const loadout2El = document.getElementById('loadout-2');
  const loadout3El = document.getElementById('loadout-3');
  const loadout4El = document.getElementById('loadout-4');
  const startSoloBtn = document.getElementById('btn-start-solo');

  // 3D Karakter Önizleme Sahnesi (Sinematik Tone Mapping & 3 Noktalı Işık)
  const previewRenderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    alpha: true,
    antialias: true,
  });
  previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  previewRenderer.toneMappingExposure = 1.15;
  previewRenderer.outputColorSpace = THREE.SRGBColorSpace;

  const previewScene = new THREE.Scene();
  const previewCamera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
  previewCamera.position.set(0, 1.15, 3.65);
  previewCamera.lookAt(0, 0.96, 0);

  previewScene.add(new THREE.HemisphereLight(0xd8e4f2, 0x3b3026, 0.85));
  const keyLight = new THREE.DirectionalLight(0xffcf82, 2.35);
  keyLight.position.set(2.8, 3.2, 2.6);
  previewScene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x52a8ff, 2.1);
  rimLight.position.set(-2.4, 2.5, -2.8);
  previewScene.add(rimLight);
  const pedestalFill = new THREE.PointLight(0xffb454, 1.4, 4.5, 1.6);
  pedestalFill.position.set(0, 0.35, 1.2);
  previewScene.add(pedestalFill);

  // Taktik platform diski
  const pedestalGroup = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(0.76, 0.84, 0.08, 32);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1b222a,
    roughness: 0.65,
    metalness: 0.45,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = -0.04;
  pedestalGroup.add(baseMesh);

  const ringGeo = new THREE.RingGeometry(0.72, 0.76, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe5a93c,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.004;
  pedestalGroup.add(ringMesh);
  previewScene.add(pedestalGroup);

  const modelPivot = new THREE.Group();
  previewScene.add(modelPivot);

  let selectedIndex = 0;
  let visible = true;
  let activeModel = null;
  let dragging = false;
  let lastPointerX = 0;
  let modelYaw = 0.35;

  const cardEls = [];

  function resizePreview() {
    const w = canvasEl.clientWidth;
    const h = canvasEl.clientHeight;
    if (w < 10 || h < 10) return;
    previewRenderer.setSize(w, h, false);
    previewCamera.aspect = w / h;
    previewCamera.updateProjectionMatrix();
  }

  function renderRosterCards() {
    rosterEl.innerHTML = '';
    cardEls.length = 0;

    CHARACTERS.forEach((char, idx) => {
      const pDef = WEAPONS[char.primary];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'char-card';
      card.style.setProperty('--char-accent', char.accentHex);
      card.innerHTML = `
        <div class="char-card-top">
          <span class="char-code">${char.code}</span>
          <span class="char-role-tag">${char.role}</span>
        </div>
        <div class="char-card-name">${char.name}</div>
        <div class="char-card-weapon">${pDef.name} • ${char.perkLabel}</div>
      `;
      card.addEventListener('click', () => selectCharacter(idx));
      rosterEl.appendChild(card);
      cardEls.push(card);
    });
  }

  function selectCharacter(index) {
    selectedIndex = Math.max(0, Math.min(CHARACTERS.length - 1, index));
    const char = CHARACTERS[selectedIndex];
    const pDef = WEAPONS[char.primary];
    const sDef = WEAPONS[char.secondary];

    cardEls.forEach((el, i) => {
      el.classList.toggle('is-selected', i === selectedIndex);
    });

    previewNameEl.textContent = `${char.name} — ${char.role}`;
    detailCodeEl.textContent = char.code;
    detailNameEl.textContent = char.name;
    detailRoleEl.textContent = char.role.toUpperCase();
    detailRoleEl.style.color = char.accentHex;
    detailPerkEl.textContent = char.perkLabel;
    detailDescEl.textContent = char.description;

    if (detailPassiveNameEl && char.passive) {
      detailPassiveNameEl.textContent = char.passive.name;
    }
    if (detailPassiveDescEl && char.passive) {
      detailPassiveDescEl.textContent = char.passive.desc;
    }
    if (detailAbilityNameEl && char.ability) {
      detailAbilityNameEl.textContent = char.ability.name;
      detailAbilityNameEl.style.color = char.ability.colorHex;
    }
    if (detailAbilityMetaEl && char.ability) {
      detailAbilityMetaEl.textContent =
        char.ability.duration > 0
          ? `${char.ability.duration} sn • ${char.ability.cooldown} sn`
          : `Anlık • ${char.ability.cooldown} sn`;
    }
    if (detailAbilityDescEl && char.ability) {
      detailAbilityDescEl.textContent = char.ability.shortDesc;
    }

    primaryNameEl.textContent = pDef.name;
    primarySubEl.textContent = pDef.subtitle;
    barDamageEl.style.width = `${pDef.uiStats.damage}%`;
    barFirerateEl.style.width = `${pDef.uiStats.fireRate}%`;

    loadout1El.textContent = `${pDef.name} (${pDef.magSize}/${pDef.reserveMax})`;
    loadout2El.textContent = `${sDef.name} (${sDef.magSize}/${sDef.reserveMax})`;
    loadout3El.textContent = WEAPONS.knife.name;
    loadout4El.textContent = `${WEAPONS.grenade.name} x${WEAPONS.grenade.startCount}`;

    ringMat.color.set(char.accentHex);

    if (activeModel) {
      modelPivot.remove(activeModel.root);
      disposeCharacterModel(activeModel.root);
    }
    activeModel = createCharacterModel(char);
    modelPivot.add(activeModel.root);
  }

  function handlePointerDown(e) {
    dragging = true;
    lastPointerX = e.clientX;
  }

  function handlePointerMove(e) {
    if (!dragging || !visible) return;
    const dx = e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    modelYaw += dx * 0.012;
  }

  function handlePointerUp() {
    dragging = false;
  }

  function handleStartClick() {
    onStartSolo?.(selectedIndex);
  }

  function setVisible(nextVisible) {
    visible = nextVisible;
    screenEl.classList.toggle('is-hidden', !nextVisible);
    if (nextVisible) {
      resizePreview();
    }
  }

  function update(dt) {
    if (!visible) return;
    if (!dragging) {
      modelYaw += dt * 0.55;
    }
    modelPivot.rotation.y = modelYaw;
    activeModel?.update(dt);
    previewRenderer.render(previewScene, previewCamera);
  }

  renderRosterCards();
  selectCharacter(0);
  resizePreview();

  canvasEl.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('resize', resizePreview);
  startSoloBtn.addEventListener('click', handleStartClick);

  function dispose() {
    canvasEl.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('resize', resizePreview);
    startSoloBtn.removeEventListener('click', handleStartClick);
    if (activeModel) {
      disposeCharacterModel(activeModel.root);
    }
    baseGeo.dispose();
    baseMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    previewRenderer.dispose();
  }

  return {
    setVisible,
    update,
    dispose,
  };
}
