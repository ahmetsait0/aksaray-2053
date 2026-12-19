import * as THREE from 'three';

/**
 * Aksaray Kavşağı 5 gerçek doğma bölgesi (Faz 2 – Adım 4).
 */
export const SPAWN_POINTS = [
  {
    id: 'nw_bazaar',
    label: 'Bediüzzaman Cd. (Kuzeybatı Çarşı)',
    nodeId: 'sp_nw_bazaar',
    weight: 1.0,
    typeWeights: { walker: 0.62, runner: 0.24, armored: 0.14 },
  },
  {
    id: 'se_tower',
    label: 'Güneydoğu Cadde (Cam Kule Yanı)',
    nodeId: 'sp_se_tower',
    weight: 1.0,
    typeWeights: { walker: 0.58, runner: 0.22, armored: 0.2 },
  },
  {
    id: 'selcuklu_arch',
    label: 'Selçuklu Taş Kemeri Altı',
    nodeId: 'sp_selcuklu',
    weight: 1.15,
    typeWeights: { walker: 0.55, runner: 0.25, armored: 0.2 },
  },
  {
    id: 'ne_alleys_756',
    label: 'Kuzeydoğu 756. Sk.',
    nodeId: 'sp_756',
    weight: 0.65,
    typeWeights: { walker: 0.45, runner: 0.45, armored: 0.1 },
  },
  {
    id: 'ne_alleys_758',
    label: 'Kuzeydoğu 758. Sk.',
    nodeId: 'sp_758',
    weight: 0.65,
    typeWeights: { walker: 0.45, runner: 0.45, armored: 0.1 },
  },
  {
    id: 'underpass_sw',
    label: 'Atatürk Blv. Altgeçidi (Güneybatı)',
    nodeId: 'sp_tunnel_sw',
    weight: 0.9,
    typeWeights: { walker: 0.22, runner: 0.68, armored: 0.1 },
  },
  {
    id: 'underpass_ne',
    label: 'Atatürk Blv. Altgeçidi (Kuzeydoğu)',
    nodeId: 'sp_tunnel_ne',
    weight: 0.9,
    typeWeights: { walker: 0.22, runner: 0.68, armored: 0.1 },
  },
];

const NODES = {
  // 1. Üst Kavşak Halkası (Merkez Ada çevresi)
  ring_w: { x: -12.5, y: 0, z: 0, layer: 'upper' },
  ring_nw: { x: -12.5, y: 0, z: -12.5, layer: 'upper' },
  ring_n: { x: 0.6, y: 0, z: -12.5, layer: 'upper' },
  ring_ne: { x: 12.5, y: 0, z: -12.5, layer: 'upper' },
  ring_e: { x: 12.5, y: 0, z: 0, layer: 'upper' },
  ring_se: { x: 12.5, y: 0, z: 12.5, layer: 'upper' },
  ring_s: { x: 0, y: 0, z: 12.5, layer: 'upper' },
  ring_sw: { x: -12.5, y: 0, z: 12.5, layer: 'upper' },

  // 2. Kuzeybatı Bediüzzaman Cd. (Bayraklı Çarşı)
  road_n_near: { x: 0, y: 0, z: -22, layer: 'upper' },
  road_n_mid: { x: 0, y: 0, z: -45, layer: 'upper' },
  sp_nw_bazaar: { x: 0, y: 0, z: -76, layer: 'upper' },

  // 3. Güneydoğu Cadde (Silindirik Kule Yanı) & Güneydoğu Yan Yol
  road_s_near: { x: 2, y: 0, z: 22, layer: 'upper' },
  road_s_mid: { x: 2, y: 0, z: 44, layer: 'upper' },
  sp_se_tower: { x: 2, y: 0, z: 74, layer: 'upper' },
  side_se_near: { x: 24, y: 0, z: 11.5, layer: 'upper' },
  side_se_mid: { x: 56, y: 0, z: 11.5, layer: 'upper' },
  side_se_outer: { x: 86, y: 0, z: 11.5, layer: 'upper' },

  // 4. Selçuklu Taş Kemeri Altı (Güneybatı Park)
  arch_exit: { x: -16, y: 0, z: 22, layer: 'upper' },
  arch_center: { x: -24, y: 0, z: 32, layer: 'upper' },
  sp_selcuklu: { x: -33, y: 0, z: 43, layer: 'upper' },

  // 5. Kuzey / Kuzeydoğu (756. Sk., 758. Sk. & Üst Yan Yol)
  alley_756_mid: { x: 16, y: 0, z: -52.5, layer: 'upper' },
  sp_756: { x: 36, y: 0, z: -52.5, layer: 'upper' },
  alley_758_mid: { x: 51.5, y: 0, z: -26, layer: 'upper' },
  sp_758: { x: 51.5, y: 0, z: -41, layer: 'upper' },
  side_ne_near: { x: 24, y: 0, z: -13.5, layer: 'upper' },
  side_ne_mid: { x: 51.5, y: 0, z: -13.5, layer: 'upper' },
  side_ne_outer: { x: 86, y: 0, z: -13.5, layer: 'upper' },

  // 6. Güneybatı Üst Yan Yollar (rampa üstüne bağlantı)
  side_sw_n_near: { x: -24, y: 0, z: -11.2, layer: 'upper' },
  side_sw_n_mid: { x: -54, y: 0, z: -11.2, layer: 'upper' },
  side_sw_n_outer: { x: -86, y: 0, z: -11.2, layer: 'upper' },
  side_sw_s_near: { x: -24, y: 0, z: 13.5, layer: 'upper' },
  side_sw_s_mid: { x: -54, y: 0, z: 13.5, layer: 'upper' },
  side_sw_s_outer: { x: -86, y: 0, z: 13.5, layer: 'upper' },

  // 7. Karakol Kapıları, Mazgal Pencereleri & Zemin Kat
  k_door_w_out: { x: -7.2, y: 0.22, z: 0, layer: 'karakol' },
  k_door_w_in: { x: -3.2, y: 0.22, z: 0, layer: 'karakol' },
  k_door_n_out: { x: 0.6, y: 0.22, z: -7.2, layer: 'karakol' },
  k_door_n_in: { x: 0.6, y: 0.22, z: -3.2, layer: 'karakol' },
  k_win_e_out: { x: 6.2, y: 0.22, z: -1.75, layer: 'karakol' },
  k_win_e_in: { x: 3.8, y: 0.22, z: -3.45, layer: 'karakol' },
  k_win_s_out: { x: 1.85, y: 0.22, z: 6.2, layer: 'karakol' },
  k_win_s_in: { x: 1.85, y: 0.22, z: 3.8, layer: 'karakol' },
  k_center: { x: 0.6, y: 0.22, z: 0.4, layer: 'karakol' },
  k_shaft_near: { x: -2.3, y: 0.22, z: -1.6, layer: 'karakol' },
  shaft_top: { x: -2.3, y: 0.22, z: -3.5, layer: 'karakol' },

  // 8. Karakol İç Merdiveni & 2. Kat Çatı Mevziisi
  k_stair_entry: { x: 1.9, y: 0.22, z: 3.8, layer: 'karakol' },
  k_stair_bot: { x: 3.75, y: 0.22, z: 3.8, layer: 'karakol' },
  k_stair_mid: { x: 3.75, y: 2.02, z: 0.7, layer: 'roof' },
  k_stair_top: { x: 3.75, y: 3.82, z: -2.5, layer: 'roof' },
  roof_ne: { x: 3.5, y: 3.82, z: -3.9, layer: 'roof' },
  roof_n: { x: 0.0, y: 3.82, z: -3.6, layer: 'roof' },
  roof_c: { x: -1.2, y: 3.82, z: 0.0, layer: 'roof' },
  roof_s: { x: -1.2, y: 3.82, z: 3.2, layer: 'roof' },

  // 9. Atatürk Bulvarı Altgeçidi — Kuzey Şeridi (Z < -0.5) + Servis Kapısı
  ramp_sw_top_n: { x: -85, y: 0, z: -3.8, layer: 'underpass' },
  ramp_sw_mid_n: { x: -54, y: -2.75, z: -3.8, layer: 'underpass' },
  sp_tunnel_sw: { x: -27, y: -5.4, z: -3.8, layer: 'underpass' },
  t_n_w: { x: -10, y: -5.5, z: -3.8, layer: 'underpass' },
  t_n_w2: { x: -5.5, y: -5.5, z: -1.3, layer: 'underpass' },
  t_service: { x: -2.3, y: -5.5, z: -1.1, layer: 'underpass' },
  shaft_bot: { x: -2.3, y: -5.5, z: -3.5, layer: 'underpass' },
  t_n_e2: { x: 1.5, y: -5.5, z: -1.3, layer: 'underpass' },
  t_n_e: { x: 10, y: -5.5, z: -3.8, layer: 'underpass' },
  sp_tunnel_ne: { x: 27, y: -5.4, z: -3.8, layer: 'underpass' },
  ramp_ne_mid_n: { x: 54, y: -2.75, z: -3.8, layer: 'underpass' },
  ramp_ne_top_n: { x: 85, y: 0, z: -3.8, layer: 'underpass' },

  // 10. Atatürk Bulvarı Altgeçidi — Güney Şeridi (Z > +0.5)
  ramp_sw_top_s: { x: -85, y: 0, z: 3.8, layer: 'underpass' },
  ramp_sw_mid_s: { x: -54, y: -2.75, z: 3.8, layer: 'underpass' },
  t_s_w: { x: -27, y: -5.4, z: 3.8, layer: 'underpass' },
  t_s_c: { x: 0, y: -5.5, z: 3.8, layer: 'underpass' },
  t_s_e: { x: 27, y: -5.4, z: 3.8, layer: 'underpass' },
  ramp_ne_mid_s: { x: 54, y: -2.75, z: 3.8, layer: 'underpass' },
  ramp_ne_top_s: { x: 85, y: 0, z: 3.8, layer: 'underpass' },
};

const EDGE_DEFS = [
  // Halka bağlantıları
  ['ring_w', 'ring_nw'],
  ['ring_nw', 'ring_n'],
  ['ring_n', 'ring_ne'],
  ['ring_ne', 'ring_e'],
  ['ring_e', 'ring_se'],
  ['ring_se', 'ring_s'],
  ['ring_s', 'ring_sw'],
  ['ring_sw', 'ring_w'],

  // Kuzeybatı Bediüzzaman Cd.
  ['sp_nw_bazaar', 'road_n_mid'],
  ['road_n_mid', 'road_n_near'],
  ['road_n_near', 'ring_nw'],
  ['road_n_near', 'ring_n'],
  ['road_n_near', 'ring_ne'],

  // Güneydoğu Cadde + yan yol
  ['sp_se_tower', 'road_s_mid'],
  ['road_s_mid', 'road_s_near'],
  ['road_s_near', 'ring_sw'],
  ['road_s_near', 'ring_s'],
  ['road_s_near', 'ring_se'],
  ['side_se_outer', 'side_se_mid'],
  ['side_se_mid', 'side_se_near'],
  ['side_se_near', 'ring_e'],
  ['side_se_near', 'ring_se'],

  // Selçuklu Taş Kemeri Altı
  ['sp_selcuklu', 'arch_center'],
  ['arch_center', 'arch_exit'],
  ['arch_exit', 'ring_sw'],
  ['arch_exit', 'road_s_near'],
  ['arch_exit', 'side_sw_s_near'],

  // Kuzeydoğu 756. Sk. / 758. Sk. / Üst Yol
  ['sp_756', 'alley_756_mid'],
  ['alley_756_mid', 'road_n_mid'],
  ['sp_758', 'alley_758_mid'],
  ['alley_758_mid', 'side_ne_mid'],
  ['side_ne_outer', 'side_ne_mid'],
  ['side_ne_mid', 'side_ne_near'],
  ['side_ne_near', 'ring_ne'],
  ['side_ne_near', 'ring_e'],

  // Güneybatı Üst Yan Yollar
  ['side_sw_n_outer', 'side_sw_n_mid'],
  ['side_sw_n_mid', 'side_sw_n_near'],
  ['side_sw_n_near', 'ring_nw'],
  ['side_sw_n_near', 'ring_w'],
  ['side_sw_s_outer', 'side_sw_s_mid'],
  ['side_sw_s_mid', 'side_sw_s_near'],
  ['side_sw_s_near', 'ring_sw'],
  ['side_sw_s_near', 'ring_w'],

  // Karakol Kapıları, Mazgal Pencereleri, Zemin Kat & Çatı Merdiveni
  ['ring_w', 'k_door_w_out'],
  { from: 'k_door_w_out', to: 'k_door_w_in', barricadeId: 'door_west' },
  ['k_door_w_in', 'k_center'],
  ['ring_n', 'k_door_n_out'],
  { from: 'k_door_n_out', to: 'k_door_n_in', barricadeId: 'door_north' },
  ['k_door_n_in', 'k_center'],
  ['ring_e', 'k_win_e_out'],
  { from: 'k_win_e_out', to: 'k_win_e_in', barricadeId: 'window_east' },
  ['k_win_e_in', 'k_door_n_in'],
  ['ring_s', 'k_win_s_out'],
  ['ring_se', 'k_win_s_out'],
  { from: 'k_win_s_out', to: 'k_win_s_in', barricadeId: 'window_south' },
  ['k_win_s_in', 'k_stair_entry'],
  ['k_center', 'k_shaft_near'],
  ['k_center', 'k_stair_entry'],
  ['k_stair_entry', 'k_stair_bot'],
  ['k_stair_bot', 'k_stair_mid'],
  ['k_stair_mid', 'k_stair_top'],
  ['k_stair_top', 'roof_ne'],
  ['roof_ne', 'roof_n'],
  ['roof_n', 'roof_c'],
  ['roof_c', 'roof_s'],

  // Altgeçit Kuzey Şeridi
  ['ramp_sw_top_n', 'ramp_sw_mid_n'],
  ['ramp_sw_mid_n', 'sp_tunnel_sw'],
  ['sp_tunnel_sw', 't_n_w'],
  ['t_n_w', 't_n_w2'],
  ['t_n_w2', 't_service'],
  ['t_service', 't_n_e2'],
  ['t_n_e2', 't_n_e'],
  ['t_n_e', 'sp_tunnel_ne'],
  ['sp_tunnel_ne', 'ramp_ne_mid_n'],
  ['ramp_ne_mid_n', 'ramp_ne_top_n'],

  // Altgeçit Güney Şeridi
  ['ramp_sw_top_s', 'ramp_sw_mid_s'],
  ['ramp_sw_mid_s', 't_s_w'],
  ['t_s_w', 't_s_c'],
  ['t_s_c', 't_s_e'],
  ['t_s_e', 'ramp_ne_mid_s'],
  ['ramp_ne_mid_s', 'ramp_ne_top_s'],

  // Rampa Dışı Üst Yol Geçişleri (orta refüj dışı)
  ['ramp_sw_top_n', 'ramp_sw_top_s'],
  ['ramp_sw_top_n', 'side_sw_n_outer'],
  ['ramp_sw_top_s', 'side_sw_s_outer'],
  ['ramp_ne_top_n', 'ramp_ne_top_s'],
  ['ramp_ne_top_n', 'side_ne_outer'],
  ['ramp_ne_top_s', 'side_se_outer'],

  // Gizli Bakım Şaftı (yalnızca kapak açıkken aktif!)
  ['t_service', 'shaft_bot'],
  { from: 'shaft_bot', to: 'shaft_top', requiresHatchOpen: true, isShaft: true },
  { from: 'shaft_top', to: 'k_shaft_near', requiresHatchOpen: true },
];

function nodeDist(a, b) {
  return Math.hypot(a.x - b.x, (a.y - b.y) * 1.4, a.z - b.z);
}

/**
 * Aksaray 2053 iki katmanlı rota düğüm ağı (A* yol bulma + [B] görselleştirme).
 */
export function createNavigation(scene) {
  const adjacency = {};
  for (const id of Object.keys(NODES)) {
    adjacency[id] = [];
  }

  const staticLines = [];
  let shaftEdgeLine = null;

  for (const def of EDGE_DEFS) {
    const from = Array.isArray(def) ? def[0] : def.from;
    const to = Array.isArray(def) ? def[1] : def.to;
    const requiresHatchOpen = Array.isArray(def) ? false : Boolean(def.requiresHatchOpen);
    const isShaft = Array.isArray(def) ? false : Boolean(def.isShaft);
    const barricadeId = Array.isArray(def) ? null : def.barricadeId || null;

    const a = NODES[from];
    const b = NODES[to];
    if (!a || !b) continue;
    const cost = nodeDist(a, b) + (isShaft ? 1.5 : 0);

    adjacency[from].push({ to, cost, requiresHatchOpen, isShaft, barricadeId });
    adjacency[to].push({ to: from, cost, requiresHatchOpen, isShaft, barricadeId });
    staticLines.push({ from: a, to: b, isShaft });
  }

  const UPPER_ALLOWED_EXTRA = new Set([
    'k_door_w_out',
    'k_door_n_out',
    'k_win_e_out',
    'k_win_s_out',
    'ramp_sw_top_n',
    'ramp_sw_top_s',
    'ramp_ne_top_n',
    'ramp_ne_top_s',
  ]);

  function findNearestNode(pos, { hatchOpen = false, allowHatchBreach = false } = {}) {
    let bestId = null;
    let bestDist = Infinity;

    const inShaft =
      (hatchOpen || allowHatchBreach) &&
      pos.x >= -3.4 &&
      pos.x <= -1.2 &&
      pos.z >= -4.6 &&
      pos.z <= -2.4 &&
      pos.y > -5.2 &&
      pos.y < -0.15;

    if (inShaft) {
      return hatchOpen && pos.y >= -2.6 ? 'shaft_top' : 'shaft_bot';
    }

    const inUnderpass = pos.y < -0.35;
    const onRoof =
      pos.y >= 2.5 ||
      (pos.y >= 1.8 && pos.x >= 2.5 && pos.x <= 4.95 && pos.z >= -3.0 && pos.z <= 3.7);
    const insideKarakol =
      !inUnderpass &&
      !onRoof &&
      Math.abs(pos.x) < 4.95 &&
      Math.abs(pos.z) < 4.95;

    for (const [id, n] of Object.entries(NODES)) {
      if (id === 'shaft_top' && !hatchOpen) continue;

      if (inUnderpass) {
        // Altgeçit veya rampa çukurundaki zombi/oyuncu asla istinat duvarı arkasındaki üst düğüme atlamasın
        if (n.layer !== 'underpass') continue;
      } else if (onRoof) {
        if (n.layer !== 'roof') continue;
      } else if (insideKarakol) {
        if (n.layer !== 'karakol' && !(id === 'k_stair_mid' && pos.y > 0.7)) continue;
      } else {
        // Üst kavşak / dış meydan: karakol içi duvar arkasına veya derin tünele atlama
        if (n.layer !== 'upper' && !UPPER_ALLOWED_EXTRA.has(id)) continue;
      }

      const d = nodeDist(pos, n);
      if (d < bestDist) {
        bestDist = d;
        bestId = id;
      }
    }

    if (!bestId) {
      for (const [id, n] of Object.entries(NODES)) {
        const d = nodeDist(pos, n);
        if (d < bestDist) {
          bestDist = d;
          bestId = id;
        }
      }
    }
    return bestId;
  }

  function findPath(
    startPos,
    goalPos,
    hatchOpen = false,
    { allowHatchBreach = false, barricades = null } = {}
  ) {
    const startId = findNearestNode(startPos, { hatchOpen, allowHatchBreach });
    const goalId = findNearestNode(goalPos, { hatchOpen });
    if (!startId || !goalId) return [];
    if (startId === goalId) return [goalId];

    const openSet = new Set([startId]);
    const cameFrom = {};
    const gScore = { [startId]: 0 };
    const fScore = { [startId]: nodeDist(NODES[startId], NODES[goalId]) };

    while (openSet.size > 0) {
      let current = null;
      let lowestF = Infinity;
      for (const id of openSet) {
        const f = fScore[id] ?? Infinity;
        if (f < lowestF) {
          lowestF = f;
          current = id;
        }
      }

      if (!current) break;
      if (current === goalId) {
        const path = [current];
        while (cameFrom[current]) {
          current = cameFrom[current];
          path.unshift(current);
        }
        return path;
      }

      openSet.delete(current);
      for (const edge of adjacency[current]) {
        if (edge.requiresHatchOpen && !hatchOpen && !allowHatchBreach) continue;
        let extraCost = 0;
        if (edge.requiresHatchOpen && !hatchOpen && allowHatchBreach) {
          extraCost += 4.0;
        }
        if (edge.barricadeId && barricades) {
          const bst = barricades[edge.barricadeId];
          if (bst && bst.hp > 0) {
            extraCost += bst.kind === 'window' ? 4.5 : 3.0;
          }
        }
        const tentativeG = (gScore[current] ?? Infinity) + edge.cost + extraCost;
        if (tentativeG < (gScore[edge.to] ?? Infinity)) {
          cameFrom[edge.to] = current;
          gScore[edge.to] = tentativeG;
          fScore[edge.to] = tentativeG + nodeDist(NODES[edge.to], NODES[goalId]);
          openSet.add(edge.to);
        }
      }
    }

    return [goalId];
  }

  // [B] Rota Düğümleri & Çizgileri Hata Ayıklama Görseli (varsayılan kapalı)
  const debugGroup = new THREE.Group();
  debugGroup.userData.ignoreRaycast = true;
  debugGroup.visible = false;

  const nodeGeo = new THREE.SphereGeometry(0.24, 8, 8);
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0x35ff7a });
  const lineMat = new THREE.LineBasicMaterial({ color: 0x35ff7a });
  const shaftOpenMat = new THREE.LineBasicMaterial({ color: 0x35ff7a });
  const shaftClosedMat = new THREE.LineBasicMaterial({ color: 0xff4038 });

  for (const n of Object.values(NODES)) {
    const marker = new THREE.Mesh(nodeGeo, nodeMat);
    marker.position.set(n.x, n.y + 0.35, n.z);
    debugGroup.add(marker);
  }

  const staticPositions = [];
  for (const l of staticLines) {
    if (l.isShaft) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(l.from.x, l.from.y + 0.35, l.from.z),
        new THREE.Vector3(l.to.x, l.to.y + 0.35, l.to.z),
      ]);
      shaftEdgeLine = new THREE.Line(geo, shaftClosedMat);
      debugGroup.add(shaftEdgeLine);
    } else {
      staticPositions.push(
        l.from.x,
        l.from.y + 0.35,
        l.from.z,
        l.to.x,
        l.to.y + 0.35,
        l.to.z
      );
    }
  }

  const staticGeo = new THREE.BufferGeometry();
  staticGeo.setAttribute('position', new THREE.Float32BufferAttribute(staticPositions, 3));
  debugGroup.add(new THREE.LineSegments(staticGeo, lineMat));
  scene.add(debugGroup);

  function toggleDebug() {
    debugGroup.visible = !debugGroup.visible;
    return debugGroup.visible;
  }

  function updateDebug(hatchOpen) {
    if (shaftEdgeLine && debugGroup.visible) {
      shaftEdgeLine.material = hatchOpen ? shaftOpenMat : shaftClosedMat;
    }
  }

  function getNode(id) {
    return NODES[id] || null;
  }

  function dispose() {
    nodeGeo.dispose();
    nodeMat.dispose();
    lineMat.dispose();
    shaftOpenMat.dispose();
    shaftClosedMat.dispose();
    staticGeo.dispose();
    shaftEdgeLine?.geometry.dispose();
    scene.remove(debugGroup);
  }

  return {
    getNode,
    findNearestNode,
    findPath,
    toggleDebug,
    updateDebug,
    isDebugVisible: () => debugGroup.visible,
    dispose,
  };
}
