import { WEAPONS } from '../data/weapons.js';
import { CHARACTERS_BY_ID } from '../data/characters.js';

const UPGRADE_DEFS = [
  {
    key: 'damage',
    title: 'Ağır Namlu & Zırh Delici Mermi',
    desc: 'Aktif ana silahta kalıcı +%20 hasar artışı (seviye başına).',
    prices: [800, 1600, 2800],
    bonusText: (lv) => (lv > 0 ? `Aktif: +%${lv * 20} Hasar` : 'Seviye 0 / 3'),
  },
  {
    key: 'capacity',
    title: 'Genişletilmiş Şarjör',
    desc: 'Ana silahta kalıcı +%30 şarjör ve yedek mermi kapasitesi (seviye başına).',
    prices: [600, 1200, 2200],
    bonusText: (lv) => (lv > 0 ? `Aktif: +%${lv * 30} Kapasite` : 'Seviye 0 / 3'),
  },
  {
    key: 'handling',
    title: 'Hızlı Mekanizma',
    desc: 'Ana silahta kalıcı +%15 şarjör hızı ve -%15 geri tepme (seviye başına).',
    prices: [700, 1400, 2400],
    bonusText: (lv) =>
      lv > 0
        ? `Aktif: +%${lv * 15} Hız • -%${lv * 15} Tepme`
        : 'Seviye 0 / 3',
  },
];

const SPECIAL_WEAPONS = [
  {
    id: 'mgl40',
    title: 'MGL-40',
    tag: "6'LI BOMBA ATAR",
    price: 2500,
    desc: 'Yay çizerek giden ve çarpınca ANINDA patlayan 40mm yüksek patlayıcı (4.5m alan hasarı, 6 mermilik döner tambur).',
    stats: '210 Alan Hasarı • 4.5m Yarıçap • 6/30',
  },
  {
    id: 'bora12',
    title: 'BORA-12',
    tag: 'DELİCİ AĞIR SNIPER',
    price: 2200,
    desc: 'Türk yapımı ağır keskin nişancı tüfeği. Tek mermi arka arkaya 3 zombiyi deler; mesafe ölçerli dürbün ve zırhlı hedeflere ekstra hasar.',
    stats: '215 Hasar • 3x Delici • Mesafe Dürbünü',
  },
];

/**
 * Karakol Cephanelik Marketi modal yöneticisi:
 * Silah yükseltmeleri (Sv. 1-3), taktik ikmal/savunma ve MGL-40 / BORA-12 açma-kuşanma.
 */
export function createArmoryShop({
  gameState,
  weaponSystem,
  world,
  soundManager,
  onCloseAndResume,
  onNotifyFeed,
}) {
  const modalEl = document.getElementById('armory-modal');
  const scoreEl = document.getElementById('armory-score');
  const activePrimaryEl = document.getElementById('armory-active-primary');
  const toastEl = document.getElementById('armory-toast');
  const upgradesGridEl = document.getElementById('armory-upgrades-grid');
  const suppliesGridEl = document.getElementById('armory-supplies-grid');
  const weaponsGridEl = document.getElementById('armory-weapons-grid');
  const ownedBarEl = document.getElementById('armory-owned-bar');
  const closeBtn = document.getElementById('armory-close-btn');

  let openState = false;
  let openedAtMs = 0;
  let toastTimeout = null;

  function showToast(msg, isError = false) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('is-hidden', 'is-error');
    if (isError) toastEl.classList.add('is-error');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.add('is-hidden');
    }, 2400);
  }

  function spendPoints(cost) {
    const score = gameState.stats?.score ?? 0;
    if (score < cost) {
      soundManager.playEmptyClick?.();
      showToast(`Yetersiz Puan! Gereken: ${cost} P`, true);
      return false;
    }
    gameState.stats.score = score - cost;
    return true;
  }

  function needsDefenseRepair() {
    if (!gameState.barricades) return false;
    for (const st of Object.values(gameState.barricades)) {
      if (st.hp < st.maxHp) return true;
    }
    if (gameState.world.hatchOpen) return true;
    return false;
  }

  function handleBuyUpgrade(def) {
    const up = gameState.armory.upgrades;
    const curLv = up[def.key] || 0;
    if (curLv >= 3) return;
    const cost = def.prices[curLv];
    if (!spendPoints(cost)) return;

    up[def.key] = curLv + 1;
    if (def.key === 'capacity') {
      weaponSystem.onPrimaryCapacityUpgraded?.();
    }
    soundManager.playArmoryPurchase?.();
    showToast(`${def.title} — Seviye ${curLv + 1} Aktif! (-${cost} P)`);
    onNotifyFeed?.(`CEPHANELİK: ${def.title} Sv.${curLv + 1} (-${cost} P)`, 'bonus');
    render();
  }

  function handleBuySupply(id) {
    const p = gameState.player;
    if (id === 'refill_all') {
      if (!spendPoints(300)) return;
      weaponSystem.refillAmmoAndGrenades?.();
      soundManager.playArmoryPurchase?.();
      showToast('Tüm Cephane ve El Bombaları Dolduruldu! (-300 P)');
      onNotifyFeed?.('CEPHANELİK: Anlık Tam Cephane & Bomba (-300 P)', 'supply');
    } else if (id === 'heavy_armor') {
      const curMax = p.maxArmor || 50;
      if (curMax >= 150 && p.armor >= 150) return;
      if (!spendPoints(500)) return;
      const nextMax = Math.min(150, curMax + 25);
      p.maxArmor = nextMax;
      p.armor = nextMax;
      gameState.armory.armorUpgradesBought += 1;
      soundManager.playArmoryPurchase?.();
      showToast(`Ağır Balistik Zırh Kuşanıldı (${nextMax}/${nextMax} AP)! (-500 P)`);
      onNotifyFeed?.(`CEPHANELİK: Zırh %100 • Maks ${nextMax} AP (-500 P)`, 'supply');
    } else if (id === 'extra_grenades') {
      const curMaxG = Math.min(5, 3 + (gameState.armory.extraGrenadeCapacity || 0));
      if (curMaxG >= 5 && p.weapon.grenades >= 5) return;
      if (!spendPoints(400)) return;
      gameState.armory.extraGrenadeCapacity = 2;
      weaponSystem.addGrenades?.(2);
      soundManager.playArmoryPurchase?.();
      showToast('+2 El Bombası Eklendi (Maksimum 5 Kapasite)! (-400 P)');
      onNotifyFeed?.('CEPHANELİK: +2 El Bombası (Maks 5) (-400 P)', 'supply');
    } else if (id === 'emergency_repair') {
      if (!needsDefenseRepair()) return;
      if (!spendPoints(650)) return;
      world.repairAllDefenses?.();
      soundManager.playArmoryPurchase?.();
      showToast('Tüm Barikatlar ve Gizli Kapak %100 Onarıldı! (-650 P)');
      onNotifyFeed?.('CEPHANELİK: Acil Karakol Tamiri %100 (-650 P)', 'bonus');
    }
    render();
  }

  function handleWeaponAction(spec) {
    const owned = gameState.armory.ownedPrimaryIds;
    const isOwned = owned.includes(spec.id);
    if (isOwned) {
      if (gameState.armory.equippedPrimaryId === spec.id) return;
      weaponSystem.equipPrimaryWeapon?.(spec.id, { refill: false });
      soundManager.playEquip?.();
      showToast(`${spec.title} Kuşanıldı (Ücretsiz Geçiş)`);
      render();
      return;
    }

    if (!spendPoints(spec.price)) return;
    owned.push(spec.id);
    weaponSystem.equipPrimaryWeapon?.(spec.id, { refill: true });
    soundManager.playArmoryPurchase?.();
    showToast(`${spec.title} Satın Alındı ve Kuşanıldı! (-${spec.price} P)`);
    onNotifyFeed?.(`CEPHANELİK: ${spec.title} Kuşanıldı (-${spec.price} P)`, 'bonus');
    render();
  }

  function handleEquipOwned(weaponId) {
    if (gameState.armory.equippedPrimaryId === weaponId) return;
    weaponSystem.equipPrimaryWeapon?.(weaponId, { refill: false });
    soundManager.playEquip?.();
    const def = WEAPONS[weaponId];
    showToast(`${def?.name || weaponId} Kuşanıldı (Ücretsiz Geçiş)`);
    render();
  }

  function render() {
    if (!modalEl) return;
    const score = gameState.stats?.score ?? 0;
    const armory = gameState.armory;
    const p = gameState.player;
    const equippedDef = WEAPONS[armory.equippedPrimaryId] || WEAPONS.mpt76;

    if (scoreEl) scoreEl.textContent = `${score} P`;
    if (activePrimaryEl) activePrimaryEl.textContent = equippedDef.name;

    // A) Silah Yükseltmeleri
    if (upgradesGridEl) {
      upgradesGridEl.innerHTML = '';
      for (const def of UPGRADE_DEFS) {
        const lv = armory.upgrades[def.key] || 0;
        const isMax = lv >= 3;
        const price = isMax ? 0 : def.prices[lv];
        const canAfford = !isMax && score >= price;

        const card = document.createElement('div');
        card.className = `armory-card${isMax ? ' is-maxed' : ''}`;
        const pips = [1, 2, 3]
          .map((n) => `<span class="level-pip${n <= lv ? ' is-filled' : ''}"></span>`)
          .join('');
        card.innerHTML = `
          <div class="armory-card-head">
            <strong>${def.title}</strong>
            <div class="level-pips">${pips}</div>
          </div>
          <p class="armory-card-desc">${def.desc}</p>
          <div class="armory-card-foot">
            <span class="armory-card-meta">${def.bonusText(lv)}</span>
            <button type="button" class="armory-buy-btn${isMax ? ' is-max' : canAfford ? '' : ' is-insufficient'}" ${isMax || !canAfford ? 'disabled' : ''}>
              ${isMax ? 'MAKS SEVİYE' : canAfford ? `YÜKSELT • ${price} P` : `YETERSİZ (${price} P)`}
            </button>
          </div>
        `;
        const btn = card.querySelector('.armory-buy-btn');
        btn.addEventListener('click', () => handleBuyUpgrade(def));
        upgradesGridEl.appendChild(card);
      }
    }

    // B) Taktik İkmal & Savunma
    if (suppliesGridEl) {
      suppliesGridEl.innerHTML = '';
      const curMaxArmor = p.maxArmor || 50;
      const armorFullMax = curMaxArmor >= 150 && p.armor >= 150;
      const maxG = Math.min(5, 3 + (armory.extraGrenadeCapacity || 0));
      const grenadesFull = maxG >= 5 && p.weapon.grenades >= 5;
      const defenseNeedsFix = needsDefenseRepair();

      const supplies = [
        {
          id: 'refill_all',
          title: 'Tam Cephane & Bomba Doldur',
          desc: 'Bekleme süresini beklemeden tüm silah ve bomba stokunu anında doldur.',
          price: 300,
          disabled: false,
          disabledLabel: '',
        },
        {
          id: 'heavy_armor',
          title: 'Ağır Balistik Zırh Yenileme',
          desc: `Zırhı %100 doldur + Maks Zırhı kalıcı +25 artır (Mevcut: ${Math.round(p.armor)}/${curMaxArmor}, Maks 150).`,
          price: 500,
          disabled: armorFullMax,
          disabledLabel: 'ZIRH TAM (150/150)',
        },
        {
          id: 'extra_grenades',
          title: '+2 Ekstra El Bombası',
          desc: `Anında +2 el bombası al ve taşıma kapasitesini kalıcı 5 bombaya çıkar (Mevcut: ${p.weapon.grenades}/${maxG}).`,
          price: 400,
          disabled: grenadesFull,
          disabledLabel: 'BOMBA TAM (5/5)',
        },
        {
          id: 'emergency_repair',
          title: 'Acil Karakol Tamiri',
          desc: 'Tüm 4 barikatı ve gizli altgeçit kapağını anında %100 sağlamlaştır.',
          price: 650,
          disabled: !defenseNeedsFix,
          disabledLabel: 'SAVUNMA %100',
        },
      ];

      for (const item of supplies) {
        const canAfford = !item.disabled && score >= item.price;
        const card = document.createElement('div');
        card.className = 'armory-card';
        card.innerHTML = `
          <div class="armory-card-head">
            <strong>${item.title}</strong>
            <span class="armory-price-pill">${item.price} P</span>
          </div>
          <p class="armory-card-desc">${item.desc}</p>
          <div class="armory-card-foot">
            <span class="armory-card-meta">ANLIK TAKTİK DESTEK</span>
            <button type="button" class="armory-buy-btn${item.disabled ? ' is-max' : canAfford ? '' : ' is-insufficient'}" ${item.disabled || !canAfford ? 'disabled' : ''}>
              ${item.disabled ? item.disabledLabel : canAfford ? `SATIN AL • ${item.price} P` : `YETERSİZ (${item.price} P)`}
            </button>
          </div>
        `;
        const btn = card.querySelector('.armory-buy-btn');
        btn.addEventListener('click', () => handleBuySupply(item.id));
        suppliesGridEl.appendChild(card);
      }
    }

    // C) Sahip Olunan Ana Silahlar Hızlı Geçiş Barı & Özel Ağır Silahlar
    if (ownedBarEl) {
      ownedBarEl.innerHTML = '';
      const charDef = CHARACTERS_BY_ID[p.characterId];
      const baseId = charDef?.primary || 'mpt76';
      const ownedSet = new Set([baseId, ...armory.ownedPrimaryIds]);
      for (const wId of ownedSet) {
        const wDef = WEAPONS[wId];
        if (!wDef) continue;
        const isEquipped = armory.equippedPrimaryId === wId;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `owned-weapon-chip${isEquipped ? ' is-equipped' : ''}`;
        btn.textContent = isEquipped ? `✓ ${wDef.name} (KUŞANILDI)` : `${wDef.name} — ÜCRETSİZ KUŞAN`;
        btn.disabled = isEquipped;
        btn.addEventListener('click', () => handleEquipOwned(wId));
        ownedBarEl.appendChild(btn);
      }
    }

    if (weaponsGridEl) {
      weaponsGridEl.innerHTML = '';
      for (const spec of SPECIAL_WEAPONS) {
        const isOwned = armory.ownedPrimaryIds.includes(spec.id);
        const isEquipped = armory.equippedPrimaryId === spec.id;
        const canAfford = isOwned || score >= spec.price;

        const card = document.createElement('div');
        card.className = `armory-card armory-weapon-card${isOwned ? ' is-owned' : ''}`;
        let btnLabel = canAfford ? `SATIN AL • ${spec.price} P` : `YETERSİZ (${spec.price} P)`;
        let btnClass = canAfford ? '' : ' is-insufficient';
        if (isEquipped) {
          btnLabel = 'KUŞANILDI';
          btnClass = ' is-equipped';
        } else if (isOwned) {
          btnLabel = 'ÜCRETSİZ KUŞAN';
          btnClass = ' is-equip-free';
        }

        card.innerHTML = `
          <div class="armory-card-head">
            <div>
              <span class="weapon-special-tag">${spec.tag}</span>
              <strong>${spec.title}</strong>
            </div>
            <span class="armory-price-pill${isOwned ? ' is-owned' : ''}">${isOwned ? 'SAHİP' : `${spec.price} P`}</span>
          </div>
          <p class="armory-card-desc">${spec.desc}</p>
          <div class="armory-card-foot">
            <span class="armory-card-meta">${spec.stats}</span>
            <button type="button" class="armory-buy-btn${btnClass}" ${isEquipped || !canAfford ? 'disabled' : ''}>
              ${btnLabel}
            </button>
          </div>
        `;
        const btn = card.querySelector('.armory-buy-btn');
        btn.addEventListener('click', () => handleWeaponAction(spec));
        weaponsGridEl.appendChild(card);
      }
    }
  }

  function open() {
    if (gameState.phase !== 'playing') return;
    openState = true;
    openedAtMs = performance.now();
    gameState.armory.isOpen = true;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    toastEl?.classList.add('is-hidden');
    render();
    modalEl?.classList.remove('is-hidden');
  }

  function close({ resumePointer = false } = {}) {
    if (!openState) return;
    openState = false;
    gameState.armory.isOpen = false;
    modalEl?.classList.add('is-hidden');
    if (resumePointer && gameState.phase === 'playing') {
      onCloseAndResume?.();
    }
  }

  function handleBackdropClick(e) {
    if (e.target === modalEl) {
      close({ resumePointer: true });
    }
  }

  closeBtn?.addEventListener('click', () => close({ resumePointer: true }));
  modalEl?.addEventListener('click', handleBackdropClick);

  function dispose() {
    if (toastTimeout) clearTimeout(toastTimeout);
    modalEl?.removeEventListener('click', handleBackdropClick);
  }

  return {
    open,
    close,
    render,
    isOpen: () => openState,
    canCloseByKey: () => openState && performance.now() - openedAtMs > 180,
    dispose,
  };
}
