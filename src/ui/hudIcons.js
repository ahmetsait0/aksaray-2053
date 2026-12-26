/**
 * 2053 Askeri Vizör HUD için hafif SVG silah siluetleri ve sınıf/rütbe rozetleri.
 */

export const WEAPON_SILHOUETTES = {
  mpt76: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M8 15h18l5-4h38l4 2h38v4H73v3h-6l-4 14h-7l3-14H46l-5 12h-7l3-12H24l-4 7H8z"/><rect x="44" y="6" width="16" height="4" rx="1"/></svg>`,
  utas53: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M8 16h24l6-4h72v4H78v4H44l-5 10h-8l4-10H24l-5 8H8z"/><rect x="52" y="20" width="24" height="5" rx="1"/></svg>`,
  knt76: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M4 17h20l6-3h44v2h42v3H74v3H61l-2 9h-7l2-9H41l-4 10h-7l3-10H20l-4 7H4z"/><rect x="38" y="6" width="32" height="5" rx="2"/><rect x="48" y="11" width="4" height="3"/><rect x="60" y="11" width="4" height="3"/></svg>`,
  sar109t: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M16 14h18l4-3h36l4 3h22v4H76v3H64l-4 15h-6l3-15H46l-4 11h-7l3-11H24l-4 6h-4z"/><rect x="46" y="7" width="12" height="3"/></svg>`,
  pmt76: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M6 15h22l5-4h44v3h37v4H77v3H68v13H46V21H34l-4 10h-7l3-10H18l-4 7H6z"/><rect x="49" y="23" width="16" height="9" fill="rgba(229,169,60,0.45)"/></svg>`,
  mgl40: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M12 16h24l4-4h16v-3h20v3h30v7H76v3H54v-3H40l-4 11h-7l3-11H22l-4 7h-6z"/><circle cx="64" cy="21" r="9" fill="rgba(72,220,120,0.42)" stroke="currentColor" stroke-width="2"/></svg>`,
  bora12: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M2 18h20l6-4h46v2h44v3H74v3H60l-2 9h-7l2-9H40l-4 10h-7l3-10H18l-4 7H2z"/><rect x="34" y="5" width="38" height="6" rx="2"/><rect x="46" y="11" width="4" height="3"/><rect x="60" y="11" width="4" height="3"/><rect x="112" y="14" width="6" height="7"/></svg>`,
  sar9: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M32 10h54v10H60l-3 5H50l-6 13H32l6-17h-6z"/></svg>`,
  deagle50: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M26 8h68v12H62l-3 5h-8l-6 13H31l7-18h-12z"/></svg>`,
  knife: `<svg viewBox="0 0 120 40" fill="currentColor"><path d="M18 18h28v6H18zM46 13h5v16h-5zM51 15h42l16 5-16 4H51z"/></svg>`,
  grenade: `<svg viewBox="0 0 120 40" fill="currentColor"><rect x="55" y="6" width="10" height="5"/><circle cx="48" cy="9" r="4" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="60" cy="24" rx="13" ry="13"/><path d="M65 9l8 7-3 10" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>`,
};

export const ROLE_RANK_ICONS = {
  demir: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 15l7-6 7 6M5 10l7-6 7 6"/><circle cx="12" cy="18.5" r="1.5" fill="currentColor"/></svg>`,
  kaya: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>`,
  kartal: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  sahin: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z"/></svg>`,
  polat: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>`,
};

export const ABILITY_ICONS = {
  overdrive: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/></svg>`,
  shockwave: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3.2" fill="currentColor"/><circle cx="12" cy="12" r="7" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="10.2" opacity="0.65"/></svg>`,
  thermal_scan: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
  tactical_flare: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v3M6.3 5.3l2.1 2.1M17.7 5.3l-2.1 2.1M4 11h3M17 11h3"/><circle cx="12" cy="10" r="2.2" fill="currentColor"/><rect x="9.5" y="13.5" width="5" height="7.5" rx="1"/></svg>`,
  sentry_turret: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="9" height="6" rx="1"/><path d="M15 8h6M15 10h5M10.5 12v4M10.5 16l-5 5M10.5 16l5 5M10.5 16v5"/></svg>`,
};

export const COMPASS_LANDMARKS = [
  { id: 'karakol', label: 'KARAKOL', x: 0, z: 0, color: '#e5a93c' },
  { id: 'altgecit', label: 'ALTGEÇİT', x: 0, z: -3.8, color: '#5cc8ff' },
  { id: 'kemer', label: 'KEMER', x: -24, z: 32, color: '#d8b878' },
  { id: 'kule', label: 'CAM KULE', x: 40, z: 34, color: '#6be39a' },
];
