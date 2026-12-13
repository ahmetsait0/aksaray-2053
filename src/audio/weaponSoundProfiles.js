/**
 * WeaponAudioManager için 7 silahlık çok katmanlı .ogg ses profilleri.
 * Düşük gecikme için .mp3 yerine .ogg (veya .wav) kullanılması önerilir.
 */
function buildProfile(weaponId, opts = {}) {
  const isShotgun = opts.shellType === 'shotgun';
  return {
    punch: [
      `/audio/${weaponId}/punch_1.ogg`,
      `/audio/${weaponId}/punch_2.ogg`,
      `/audio/${weaponId}/punch_3.ogg`,
    ],
    mechanical: [`/audio/${weaponId}/mech_1.ogg`],
    tailOutdoor: [`/audio/${weaponId}/tail_outdoor.ogg`],
    tailIndoor: [`/audio/${weaponId}/tail_indoor.ogg`],
    shellDrop: [
      isShotgun
        ? '/audio/common/shell_shotgun_1.ogg'
        : '/audio/common/shell_brass_1.ogg',
    ],
    volumes: {
      punch: opts.punchVol ?? 1.0,
      mechanical: opts.mechVol ?? 0.55,
      tail: opts.tailVol ?? 0.78,
      shellDrop: opts.shellVol ?? 0.35,
    },
    pitchRange: opts.pitchRange ?? [0.95, 1.05],
    gainRange: [0.92, 1.0],
    shellDelayMs: opts.shellDelayMs ?? 380,
    maxDistance: opts.maxDistance ?? 120,
    minLowPassHz: 650,
  };
}

export const WEAPON_SOUND_PROFILES = {
  mpt76: buildProfile('mpt76', { maxDistance: 120 }),
  utas53: buildProfile('utas53', {
    shellType: 'shotgun',
    mechVol: 0.75,
    tailVol: 0.85,
    shellDelayMs: 420,
    maxDistance: 110,
  }),
  knt76: buildProfile('knt76', {
    tailVol: 0.92,
    maxDistance: 165,
  }),
  sar109t: buildProfile('sar109t', {
    pitchRange: [0.96, 1.06],
    shellDelayMs: 320,
    maxDistance: 95,
  }),
  pmt76: buildProfile('pmt76', {
    mechVol: 0.68,
    maxDistance: 135,
  }),
  sar9: buildProfile('sar9', {
    shellDelayMs: 330,
    maxDistance: 85,
  }),
  deagle50: buildProfile('deagle50', {
    tailVol: 0.88,
    maxDistance: 130,
  }),
};

export async function registerAllWeaponProfiles(weaponAudio) {
  await Promise.all(
    Object.entries(WEAPON_SOUND_PROFILES).map(([id, profile]) =>
      weaponAudio.registerWeapon(id, profile)
    )
  );
}
