import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns';
import https from 'node:https';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const AUDIO_DIR = path.join(ROOT_DIR, 'public', 'audio');
const CANDIDATES_DIR = path.join(AUDIO_DIR, 'candidates');
const MANIFEST_PATH = path.join(CANDIDATES_DIR, 'manifest.json');
const CREDITS_PATH = path.join(AUDIO_DIR, 'CREDITS.txt');
const README_PATH = path.join(AUDIO_DIR, 'README.txt');
const ENV_PATH = path.join(ROOT_DIR, '.env');

const FORCE = process.argv.includes('--force');
const FORCE_WEAPONS = process.argv.includes('--force-weapons');

const NEGATIVE_QUERY_TERMS =
  '-burst -auto -automatic -loop -ambience -distant -song -music -reload';

// Windows ortamında getaddrinfo / IPv6 takılmasını önlemek için tek seferlik IPv4 DNS önbelleği
const dnsCache = new Map();
function cachedLookup(hostname, options, callback) {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }
  const hit = dnsCache.get(hostname);
  if (hit) {
    if (options?.all) {
      callback(null, [{ address: hit, family: 4 }]);
    } else {
      callback(null, hit, 4);
    }
    return;
  }
  dns.lookup(hostname, { family: 4 }, (err, address, family) => {
    if (!err && address) {
      dnsCache.set(hostname, address);
    }
    if (options?.all) {
      callback(err, err ? [] : [{ address, family: family || 4 }]);
    } else {
      callback(err, address, family || 4);
    }
  });
}

const httpsAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 4,
  lookup: cachedLookup,
});

function httpGetBuffer(url, headers = {}, redirectsLeft = 4) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        agent: httpsAgent,
        headers: {
          'User-Agent': 'Aksaray2053-SoundFetcher/2.0',
          ...headers,
        },
        timeout: 25000,
      },
      (res) => {
        if (
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          httpGetBuffer(nextUrl, headers, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode || 0,
            body: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('İstek zaman aşımına uğradı'));
    });
    req.on('error', reject);
  });
}

const BAD_WORDS = [
  'laser',
  'scifi',
  'sci-fi',
  'pew',
  'blaster',
  'toy',
  'nerf',
  '8bit',
  '8-bit',
  'cartoon',
  'retro',
  'synth',
  'music',
  'song',
  'loop',
  'flashbang',
  'stun',
  'cts',
  'firework',
  'rocket',
  'menu',
  'interface',
  'ui',
  'burst',
  'automatic',
  'ambience',
  'ambient',
  'distant',
  'reload',
  'multiple',
  'rapid',
  'volley',
  'continuous',
  'spray',
  'suppressed',
  'silenced',
  'silencer',
  'machinegun fire',
  'full auto',
  'zoom',
  'scope',
  'frog',
  'lighter',
  'ouch',
  'paper',
  'hihat',
  'hhat',
  'cymbal',
  'drum',
  'voice',
  'grunt',
  'groan',
  'footstep',
  'identify',
  'cocking',
  'handling',
  'dry fire',
  'slide release',
  'casing',
  'shell drop',
  'door slam',
];

const GUN_REQUIRED_REGEX =
  /\b(gunshot|gun|shot|fire|firing|rifle|pistol|shotgun|sniper|smg|firearm|weapon|bang|blast|caliber|magnum|revolver|handgun|carbine|ak47|ak-47|ar15|ar-15|m16|mp5|dshk|9mm|deagle)\b|desert eagle|50 cal/;

const SOUND_SPECS = [
  // 7 Ateşli Silah (her biri için sıkı tek atış filtresi + 3 aday)
  {
    key: 'mpt76',
    isWeapon: true,
    queries: ['"rifle single shot"', '"assault rifle"', '"ak47" shot', 'ar15 shot'],
    fallbackQueries: ['"rifle shot"', '"rifle gunshot"'],
    minDur: 0.12,
    maxDur: 0.95,
  },
  {
    key: 'shotgun',
    isWeapon: true,
    queries: ['"shotgun blast"', '"pump shotgun"', '"shotgun shot"', 'shotgun gunshot'],
    fallbackQueries: ['shotgun fire', '12 gauge gunshot'],
    minDur: 0.2,
    maxDur: 1.45,
  },
  {
    key: 'sniper',
    isWeapon: true,
    queries: ['"sniper shot"', '"sniper rifle" shot', '"high caliber" gunshot'],
    fallbackQueries: ['"rifle gunshot"', 'sniper fire'],
    minDur: 0.2,
    maxDur: 1.45,
  },
  {
    key: 'smg',
    isWeapon: true,
    queries: ['"mp5" gunshot', '"submachine gun" shot', '"smg" gunshot', '"9mm" gunshot'],
    fallbackQueries: ['"pistol gunshot"', '"gunshot" short'],
    minDur: 0.12,
    maxDur: 0.95,
  },
  {
    key: 'lmg',
    isWeapon: true,
    queries: ['"machine gun" shot', '"heavy rifle" shot', '"single gunshot"', 'dshk'],
    fallbackQueries: ['"heavy gunshot"', '"rifle gunshot"'],
    minDur: 0.12,
    maxDur: 0.95,
  },
  {
    key: 'deagle',
    isWeapon: true,
    queries: ['"magnum" gunshot', '"desert eagle"', '"357 magnum"', '"50 cal" pistol'],
    fallbackQueries: ['"revolver" gunshot', '"heavy pistol"'],
    minDur: 0.2,
    maxDur: 1.45,
  },
  {
    key: 'pistol',
    isWeapon: true,
    queries: ['"9mm" pistol shot', '"handgun" shot', '"pistol gunshot"'],
    fallbackQueries: ['"pistol shot"', '"gunshot"'],
    minDur: 0.12,
    maxDur: 0.95,
  },

  // Diğer 14 Mekanik / Ekipman / Vuruş / Zombi Efekti
  { key: 'shotgun_pump', query: 'shotgun pump', fallback: 'gun cock', minDur: 0.2, maxDur: 1.2 },
  { key: 'reload', query: 'gun reload', fallback: 'magazine reload', minDur: 0.35, maxDur: 2.5 },
  { key: 'empty_click', query: 'dry fire', fallback: 'gun click', minDur: 0.05, maxDur: 0.8 },
  { key: 'knife_swing', query: 'knife whoosh', fallback: 'swoosh', minDur: 0.1, maxDur: 0.9 },
  { key: 'knife_hit', query: 'stab hit', fallback: 'punch impact', minDur: 0.08, maxDur: 0.9 },
  { key: 'grenade_pin', query: 'metal click', fallback: 'key ring', minDur: 0.05, maxDur: 0.8 },
  { key: 'grenade_bounce', query: 'metal clink', fallback: 'coin drop', minDur: 0.05, maxDur: 0.7 },
  { key: 'explosion', query: 'bomb explosion', fallback: 'explosion blast', minDur: 0.9, maxDur: 3.5 },
  { key: 'hit_body', query: 'punch thud', fallback: 'body impact', minDur: 0.08, maxDur: 0.7 },
  { key: 'hit_headshot', query: 'bone crack', fallback: 'crunch snap', minDur: 0.06, maxDur: 0.75 },
  { key: 'hit_armor', query: 'metal clang', fallback: 'anvil hit', minDur: 0.1, maxDur: 1.2 },
  { key: 'zombie_groan', query: 'zombie groan', fallback: 'monster growl', minDur: 0.4, maxDur: 2.5 },
  { key: 'zombie_death', query: 'zombie death', fallback: 'monster roar', minDur: 0.4, maxDur: 2.5 },
  { key: 'shell_drop', query: 'coin clink', fallback: 'small metal drop', minDur: 0.08, maxDur: 1.0 },
  { key: 'ambient_wind', query: 'cold wind blowing', fallback: 'desert wind', minDur: 8.0, maxDur: 45.0 },
  { key: 'ambient_tunnel', query: 'subway tunnel drone', fallback: 'industrial hum drone', minDur: 8.0, maxDur: 45.0 },
];

function loadEnvKey() {
  if (process.env.FREESOUND_API_KEY) {
    return process.env.FREESOUND_API_KEY.trim();
  }
  if (!fs.existsSync(ENV_PATH)) return '';
  const raw = fs.readFileSync(ENV_PATH, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const name = trimmed.slice(0, eq).trim();
    if (name === 'FREESOUND_API_KEY') {
      return trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

function writeReadme() {
  const lines = [
    'Aksaray 2053: Son Karakol — Gerçek Ses Dosyaları (public/audio/)',
    '',
    'Bu klasördeki ses dosyaları otomatik olarak algılanır (.wav, .ogg veya .mp3).',
    'Kendi seçtiğin bir sesi koyarsan "npm run fetch-sounds" onun üzerine yazmaz (--force verilmedikçe).',
    'Yalnızca 7 ateşli silahı ve 3er adayını yenilemek için: npm run fetch-sounds -- --force-weapons',
    '',
    'Desteklenen 21 dosya adı:',
    ...SOUND_SPECS.map((s) => `- ${s.key}.mp3 (veya .wav / .ogg)`),
    '',
  ];
  fs.writeFileSync(README_PATH, lines.join('\n'), 'utf8');
}

function findExistingAudio(key) {
  for (const ext of ['.wav', '.ogg', '.mp3']) {
    const p = path.join(AUDIO_DIR, `${key}${ext}`);
    if (fs.existsSync(p)) return `${key}${ext}`;
  }
  return null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isBadCandidate(item, isWeapon = false) {
  const text = `${item.name || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
  if (BAD_WORDS.some((w) => text.includes(w))) return true;
  if (isWeapon) {
    if (/\b(auto|burst|shots|loop|distant|far|dry)\b/.test(text)) return true;
    if (!GUN_REQUIRED_REGEX.test(text)) return true;
  }
  return false;
}

function scoreCandidate(item, preferSingle = false) {
  const rating = item.avg_rating || 3.4;
  const dlScore = Math.min(24, Math.log10((item.num_downloads || 1) + 1) * 7);
  let bonus = 0;
  if (preferSingle) {
    const text = `${item.name || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
    if (text.includes('single')) bonus += 6;
    if (item.duration <= 0.75) bonus += 2.5;
  }
  return rating * 10 + dlScore + bonus;
}

async function searchFreesoundPool(apiKey, queryText, minDur, maxDur, isWeapon = false) {
  const effectiveQuery = isWeapon ? `${queryText} ${NEGATIVE_QUERY_TERMS}` : queryText;
  const params = new URLSearchParams({
    query: effectiveQuery,
    filter: `license:"Creative Commons 0" duration:[${minDur} TO ${maxDur}]`,
    fields: 'id,name,username,url,duration,num_downloads,avg_rating,tags,previews',
    sort: 'downloads_desc',
    page_size: '25',
  });

  const res = await httpGetBuffer(
    `https://freesound.org/apiv2/search/text/?${params.toString()}`,
    { Authorization: `Token ${apiKey}` }
  );
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Freesound API HTTP ${res.status}`);
  }
  const data = JSON.parse(res.body.toString('utf8'));
  return (data.results || []).filter(
    (item) =>
      item?.previews &&
      item.previews['preview-hq-mp3'] &&
      !isBadCandidate(item, isWeapon)
  );
}

async function downloadWeaponCandidates(spec, apiKey, usedIds) {
  const byId = new Map();

  for (const q of spec.queries) {
    const hits = await searchFreesoundPool(apiKey, q, spec.minDur, spec.maxDur, true);
    for (const item of hits) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    await sleep(220);
  }

  let pool = [...byId.values()].filter((item) => !usedIds.has(item.id));
  if (pool.length < 3 && spec.fallbackQueries) {
    for (const fq of spec.fallbackQueries) {
      const hits = await searchFreesoundPool(
        apiKey,
        fq,
        Math.max(0.1, spec.minDur),
        spec.maxDur + 0.35,
        true
      );
      for (const item of hits) {
        if (!byId.has(item.id) && !usedIds.has(item.id)) {
          byId.set(item.id, item);
        }
      }
      await sleep(220);
    }
    pool = [...byId.values()].filter((item) => !usedIds.has(item.id));
  }

  if (pool.length === 0) {
    pool = [...byId.values()];
  }

  const popular = pool.filter((item) => (item.num_downloads || 0) >= 10);
  const ranked = (popular.length >= 3 ? popular : pool).sort(
    (a, b) => scoreCandidate(b, true) - scoreCandidate(a, true)
  );

  const chosen = ranked.slice(0, 3);
  if (chosen.length === 0) return [];

  const candidateRecords = [];
  for (let i = 0; i < chosen.length; i += 1) {
    const hit = chosen[i];
    usedIds.add(hit.id);
    const candIdx = i + 1;
    const candFile = `${spec.key}_${candIdx}.mp3`;
    const candPath = path.join(CANDIDATES_DIR, candFile);

    const mp3Url = hit.previews['preview-hq-mp3'];
    const fileRes = await httpGetBuffer(mp3Url);
    if (fileRes.status < 200 || fileRes.status >= 300) {
      throw new Error(`İndirme hatası HTTP ${fileRes.status}`);
    }
    fs.writeFileSync(candPath, fileRes.body);

    // 1. adayı aktif ana silah dosyası yap
    if (candIdx === 1) {
      fs.writeFileSync(path.join(AUDIO_DIR, `${spec.key}.mp3`), fileRes.body);
    }

    candidateRecords.push({
      index: candIdx,
      file: candFile,
      id: hit.id,
      name: hit.name,
      author: hit.username,
      url: hit.url,
      duration: Number(hit.duration?.toFixed(3) || 0),
    });
    await sleep(160);
  }

  return candidateRecords;
}

async function downloadSingleEffect(spec, apiKey, usedIds) {
  let pool = await searchFreesoundPool(apiKey, spec.query, spec.minDur, spec.maxDur, false);
  if (pool.filter((h) => !usedIds.has(h.id)).length === 0 && spec.fallback) {
    await sleep(220);
    pool = await searchFreesoundPool(
      apiKey,
      spec.fallback,
      Math.max(0.05, spec.minDur * 0.6),
      spec.maxDur + 1.0,
      false
    );
  }
  const unused = pool.filter((h) => !usedIds.has(h.id));
  const sorted = (unused.length > 0 ? unused : pool).sort(
    (a, b) => scoreCandidate(b, false) - scoreCandidate(a, false)
  );
  const hit = sorted[0];
  if (!hit) return null;
  usedIds.add(hit.id);

  const mp3Url = hit.previews['preview-hq-mp3'];
  const fileRes = await httpGetBuffer(mp3Url);
  if (fileRes.status < 200 || fileRes.status >= 300) {
    throw new Error(`İndirme hatası HTTP ${fileRes.status}`);
  }
  const outPath = path.join(AUDIO_DIR, `${spec.key}.mp3`);
  fs.writeFileSync(outPath, fileRes.body);
  return {
    file: `${spec.key}.mp3`,
    name: hit.name,
    author: hit.username,
    url: hit.url,
    duration: hit.duration,
  };
}

function loadExistingManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  } catch {
    return {};
  }
}

async function main() {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(CANDIDATES_DIR, { recursive: true });
  writeReadme();

  const apiKey = loadEnvKey();
  if (!apiKey) {
    console.log(
      'Freesound API anahtarı bulunamadı. Ücretsiz anahtar almak için: https://freesound.org/apiv2/apply/'
    );
    console.log(
      'Aldığın anahtarı proje kökündeki .env dosyasına "FREESOUND_API_KEY=..." olarak yazıp komutu tekrar çalıştır.'
    );
    process.exit(0);
  }

  const creditLines = [
    'Aksaray 2053: Son Karakol — CC0 Ses Kaynakları (Freesound.org)',
    `Güncelleme: ${new Date().toISOString()}`,
    '',
  ];

  const manifest = loadExistingManifest();
  const usedIds = new Set();
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;

  for (const spec of SOUND_SPECS) {
    const shouldForceThis = FORCE || (FORCE_WEAPONS && spec.isWeapon);
    const existing = findExistingAudio(spec.key);
    const hasCandidates =
      !spec.isWeapon || (Array.isArray(manifest[spec.key]) && manifest[spec.key].length >= 3);

    if (existing && hasCandidates && !shouldForceThis) {
      skipped += 1;
      console.log(`[KORUNDU] ${existing} zaten mevcut.`);
      creditLines.push(`${existing} | Mevcut dosya korundu`);
      continue;
    }

    try {
      if (spec.isWeapon) {
        const candidates = await downloadWeaponCandidates(spec, apiKey, usedIds);
        if (candidates.length > 0) {
          manifest[spec.key] = candidates;
          downloaded += candidates.length;
          console.log(
            `[SİLAH YENİLENDİ] ${spec.key}.mp3 (${candidates.length} aday):`
          );
          for (const c of candidates) {
            console.log(`   #${c.index}: "${c.name}" (${c.author}, ${c.duration}s)`);
            creditLines.push(
              `${spec.key} Aday ${c.index} (${c.file}) | ${c.name} | Yazar: ${c.author} | Süre: ${c.duration}s | Lisans: CC0 | ${c.url}`
            );
          }
        } else {
          failed += 1;
          console.warn(`[BULUNAMADI] ${spec.key} için uygun CC0 tek-atış adayı bulunamadı.`);
          creditLines.push(`${spec.key}.mp3 | Bulunamadı (yedek sentez aktif)`);
        }
      } else {
        const result = await downloadSingleEffect(spec, apiKey, usedIds);
        if (result) {
          downloaded += 1;
          console.log(
            `[İNDİRİLDİ] ${result.file} <- "${result.name}" (${result.author}, ${result.duration.toFixed(2)}s)`
          );
          creditLines.push(
            `${result.file} | ${result.name} | Yazar: ${result.author} | Lisans: CC0 | ${result.url}`
          );
        } else {
          failed += 1;
          console.warn(`[BULUNAMADI] ${spec.key} için uygun CC0 ses bulunamadı.`);
          creditLines.push(`${spec.key}.mp3 | Bulunamadı (yedek sentez aktif)`);
        }
      }
    } catch (err) {
      failed += 1;
      console.warn(`[HATA] ${spec.key}: ${err.message}`);
      creditLines.push(`${spec.key}.mp3 | Hata: ${err.message}`);
    }

    await sleep(220);
  }

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  fs.writeFileSync(CREDITS_PATH, creditLines.join('\n') + '\n', 'utf8');
  httpsAgent.destroy();
  console.log(
    `\nTamamlandı -> İndirilen dosya: ${downloaded}, Korunan: ${skipped}, Başarısız: ${failed}`
  );
  console.log('Aday manifest: public/audio/candidates/manifest.json');
  console.log('Kaynak listesi: public/audio/CREDITS.txt');
}

main();
