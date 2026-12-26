import * as THREE from 'three';
import { WEAPONS } from '../data/weapons.js';
import {
  addBox,
  addCyl,
  createMuzzleFlash,
  createTacticalArms,
  createWeaponMaterials,
} from './viewmodelHelpers.js';

function buildMpt76(root, m) {
  // Üst & alt gövde + çentikli Picatinny taktik ray
  addBox(root, 0.052, 0.072, 0.28, m.darkMetal, 0, 0.026, -0.02);
  addBox(root, 0.036, 0.014, 0.34, m.gunmetal, 0, 0.068, -0.05);
  for (let rz = -0.2; rz <= 0.1; rz += 0.024) {
    addBox(root, 0.038, 0.005, 0.01, m.titaniumDark, 0, 0.075, rz);
  }
  // El kundağı (quad-rail), yivli namlu, alev gizleyen + namlu içi
  addBox(root, 0.056, 0.058, 0.22, m.tanPolymer, 0, 0.032, -0.26);
  addBox(root, 0.062, 0.018, 0.18, m.darkMetal, 0, 0.032, -0.26);
  // Sağ yan taktik fener modülü
  addBox(root, 0.014, 0.022, 0.052, m.titaniumDark, 0.034, 0.032, -0.26);
  addCyl(root, 0.013, 0.011, 0.068, 10, m.darkMetal, 0.044, 0.032, -0.27);
  addCyl(root, 0.01, 0.01, 0.004, 10, m.opticGlass, 0.044, 0.032, -0.305);

  addCyl(root, 0.011, 0.012, 0.24, 10, m.gunmetal, 0, 0.032, -0.45);
  addCyl(root, 0.016, 0.014, 0.045, 8, m.darkMetal, 0, 0.032, -0.56);
  addCyl(root, 0.009, 0.009, 0.006, 8, m.boreDark, 0, 0.032, -0.583);
  // Kabza ve ayarlanabilir dipçik
  addBox(root, 0.034, 0.1, 0.042, m.polymer, 0, -0.045, 0.065, -0.28, 0, 0);
  addBox(root, 0.038, 0.046, 0.17, m.tanPolymer, 0, 0.022, 0.19);
  addBox(root, 0.042, 0.105, 0.034, m.polymer, 0, -0.002, 0.265);
  // Çıkarılabilir nervürlü ergonomik şarjör
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.068, -0.065);
  addBox(magazine, 0.032, 0.145, 0.062, m.tanPolymer, 0, 0, 0, 0.16, 0, 0);
  for (let my = -0.035; my <= 0.035; my += 0.024) {
    addBox(magazine, 0.035, 0.008, 0.064, m.polymer, 0, my, my * 0.16, 0.16, 0, 0);
  }
  addBox(magazine, 0.036, 0.016, 0.066, m.darkMetal, 0, -0.072, -0.012, 0.16, 0, 0);
  root.add(magazine);
  // Holografik Red-Dot nişangâh (ray üstü y = 0.075, nişan merkezi y = 0.111)
  addBox(root, 0.044, 0.014, 0.075, m.darkMetal, 0, 0.082, -0.02);
  addBox(root, 0.007, 0.044, 0.056, m.darkMetal, -0.0205, 0.111, -0.02);
  addBox(root, 0.007, 0.044, 0.056, m.darkMetal, 0.0205, 0.111, -0.02);
  addBox(root, 0.048, 0.006, 0.056, m.darkMetal, 0, 0.133, -0.02);
  addBox(root, 0.034, 0.038, 0.004, m.opticGlass, 0, 0.111, -0.02);
  addBox(root, 0.0032, 0.0032, 0.0032, m.redDot, 0, 0.111, -0.02);
  return { magazine };
}

function buildUtas53(root, m) {
  // Kalın çift tüp pompalı gövde & fişek atım penceresi
  addBox(root, 0.058, 0.076, 0.27, m.darkMetal, 0, 0.024, -0.02);
  addBox(root, 0.006, 0.024, 0.065, m.chrome, 0.029, 0.038, -0.03);
  // Sol gövde yanında 5 adet kırmızı yedek fişeklik (side-saddle)
  addBox(root, 0.008, 0.028, 0.135, m.polymer, -0.033, 0.024, -0.02);
  for (let i = -2; i <= 2; i += 1) {
    const sz = -0.02 + i * 0.026;
    addCyl(root, 0.0085, 0.0085, 0.036, 8, m.shellRed, -0.04, 0.025, sz, 0, 0, 0);
    addCyl(root, 0.009, 0.009, 0.011, 8, m.brass, -0.04, 0.046, sz, 0, 0, 0);
  }
  // Namlu, soğutucu delikli ceket ve alt boru şarjör
  addCyl(root, 0.015, 0.016, 0.44, 10, m.gunmetal, 0, 0.038, -0.34);
  addCyl(root, 0.012, 0.012, 0.006, 8, m.boreDark, 0, 0.038, -0.562);
  addBox(root, 0.036, 0.016, 0.24, m.darkMetal, 0, 0.05, -0.26);
  addCyl(root, 0.013, 0.013, 0.36, 10, m.titaniumDark, 0, 0.008, -0.31);
  // Kabza ve ağır dipçik
  addBox(root, 0.036, 0.098, 0.044, m.polymer, 0, -0.044, 0.075, -0.32, 0, 0);
  addBox(root, 0.042, 0.052, 0.18, m.polymer, 0, 0.016, 0.19);
  addBox(root, 0.044, 0.11, 0.032, m.darkMetal, 0, -0.006, 0.27);
  // Kabartmalı hareketli pompalama el kundağı
  const pumpForend = new THREE.Group();
  pumpForend.position.set(0, 0.008, -0.24);
  addBox(pumpForend, 0.056, 0.048, 0.16, m.polymer, 0, 0, 0);
  for (let i = -3; i <= 3; i += 1) {
    addBox(pumpForend, 0.061, 0.034, 0.009, m.oliveMetal, 0, -0.005, i * 0.02);
  }
  root.add(pumpForend);
  // Hayalet halka (gövde üstü y = 0.062) + namluya oturmuş arpacık (merkez y = 0.085)
  addBox(root, 0.036, 0.01, 0.028, m.darkMetal, 0, 0.067, 0.04);
  addBox(root, 0.006, 0.026, 0.014, m.darkMetal, -0.014, 0.085, 0.04);
  addBox(root, 0.006, 0.026, 0.014, m.darkMetal, 0.014, 0.085, 0.04);
  addBox(root, 0.034, 0.005, 0.014, m.darkMetal, 0, 0.098, 0.04);
  addBox(root, 0.022, 0.016, 0.022, m.darkMetal, 0, 0.056, -0.52);
  addBox(root, 0.006, 0.024, 0.014, m.darkMetal, 0, 0.072, -0.52);
  addBox(root, 0.0045, 0.0045, 0.006, m.greenPhosphor, 0, 0.085, -0.52);
  return { pumpForend };
}

function buildKnt76(root, m) {
  // Uzun keskin nişancı gövdesi & serbest salınımlı uzun namlu
  addBox(root, 0.05, 0.07, 0.31, m.oliveMetal, 0, 0.024, -0.02);
  addBox(root, 0.052, 0.054, 0.26, m.darkMetal, 0, 0.03, -0.28);
  addCyl(root, 0.011, 0.013, 0.36, 10, m.gunmetal, 0, 0.032, -0.52);
  // Yarık alev gizleyen (muzzle brake) + namlu içi
  addBox(root, 0.03, 0.026, 0.062, m.titaniumDark, 0, 0.032, -0.69);
  addBox(root, 0.033, 0.012, 0.012, m.boreDark, 0, 0.032, -0.68);
  addBox(root, 0.033, 0.012, 0.012, m.boreDark, 0, 0.032, -0.702);
  addCyl(root, 0.009, 0.009, 0.006, 8, m.boreDark, 0, 0.032, -0.723);
  // Katlı çatal ayak (bipod) + kauçuk ayaklar
  addCyl(root, 0.007, 0.007, 0.15, 6, m.gunmetal, -0.026, -0.004, -0.36);
  addCyl(root, 0.007, 0.007, 0.15, 6, m.gunmetal, 0.026, -0.004, -0.36);
  addCyl(root, 0.011, 0.011, 0.02, 8, m.polymer, -0.026, -0.004, -0.435);
  addCyl(root, 0.011, 0.011, 0.02, 8, m.polymer, 0.026, -0.004, -0.435);
  // Yanak destekli keskin nişancı dipçiği + kabza
  addBox(root, 0.034, 0.098, 0.04, m.polymer, 0, -0.044, 0.07, -0.25, 0, 0);
  addBox(root, 0.04, 0.052, 0.2, m.oliveMetal, 0, 0.022, 0.2);
  addBox(root, 0.042, 0.022, 0.11, m.polymer, 0, 0.055, 0.19);
  // 10'lu çıkarılabilir DMR şarjörü
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.055, -0.075);
  addBox(magazine, 0.032, 0.105, 0.068, m.darkMetal, 0, 0, 0, 0.1, 0, 0);
  root.add(magazine);
  // Büyük lensli dürbün tüpü, mavi cam parıltısı ve ayar taretleri (merkez y = 0.118)
  addBox(root, 0.022, 0.05, 0.022, m.darkMetal, 0, 0.084, 0.02);
  addBox(root, 0.022, 0.05, 0.022, m.darkMetal, 0, 0.084, -0.12);
  addCyl(root, 0.018, 0.018, 0.24, 12, m.titaniumDark, 0, 0.118, -0.05);
  addCyl(root, 0.025, 0.018, 0.07, 12, m.gunmetal, 0, 0.118, -0.175);
  addCyl(root, 0.022, 0.018, 0.052, 12, m.gunmetal, 0, 0.118, 0.08);
  addCyl(root, 0.018, 0.018, 0.006, 12, m.opticGlass, 0, 0.118, 0.106);
  addCyl(root, 0.021, 0.021, 0.006, 12, m.opticGlass, 0, 0.118, -0.208);
  addCyl(root, 0.009, 0.009, 0.014, 8, m.brass, 0, 0.141, -0.05, 0, 0, 0);
  addCyl(root, 0.009, 0.009, 0.014, 8, m.brass, 0.022, 0.118, -0.05, 0, 0, Math.PI / 2);
  return { magazine };
}

function buildSar109t(root, m) {
  // Kompakt SMG gövdesi & entegre el koruması
  addBox(root, 0.046, 0.064, 0.21, m.darkMetal, 0, 0.024, -0.01);
  addBox(root, 0.048, 0.05, 0.15, m.gunmetal, 0, 0.028, -0.18);
  addCyl(root, 0.011, 0.011, 0.16, 10, m.darkMetal, 0, 0.028, -0.33);
  addCyl(root, 0.017, 0.017, 0.05, 8, m.titaniumDark, 0, 0.028, -0.39);
  addCyl(root, 0.01, 0.01, 0.006, 8, m.boreDark, 0, 0.028, -0.416);
  // Açılı ön tutamak & tel dipçik
  addBox(root, 0.028, 0.075, 0.032, m.polymer, 0, -0.032, -0.19, 0.22, 0, 0);
  addBox(root, 0.032, 0.088, 0.038, m.polymer, 0, -0.038, 0.055, -0.26, 0, 0);
  addBox(root, 0.03, 0.012, 0.13, m.gunmetal, 0, 0.028, 0.15);
  addBox(root, 0.034, 0.082, 0.024, m.polymer, 0, 0.005, 0.21);
  // Uzun kavisli 32'li şarjör
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.068, -0.065);
  addBox(magazine, 0.024, 0.095, 0.038, m.polymer, 0, 0.01, 0, 0.1, 0, 0);
  addBox(magazine, 0.023, 0.09, 0.036, m.polymer, 0, -0.072, -0.022, 0.34, 0, 0);
  addBox(magazine, 0.026, 0.012, 0.04, m.darkMetal, 0, -0.114, -0.038, 0.34, 0, 0);
  root.add(magazine);
  // Yeşil trityum mikro reflex nişangâh (gövde üstü y = 0.056, nişan merkezi y = 0.084)
  addBox(root, 0.034, 0.012, 0.046, m.darkMetal, 0, 0.062, -0.02);
  addBox(root, 0.005, 0.032, 0.038, m.darkMetal, -0.0145, 0.084, -0.02);
  addBox(root, 0.005, 0.032, 0.038, m.darkMetal, 0.0145, 0.084, -0.02);
  addBox(root, 0.034, 0.005, 0.038, m.darkMetal, 0, 0.1, -0.02);
  addBox(root, 0.024, 0.028, 0.004, m.opticGlass, 0, 0.084, -0.02);
  addBox(root, 0.0036, 0.0036, 0.0036, m.greenPhosphor, 0, 0.084, -0.02);
  return { magazine };
}

function buildPmt76(root, m) {
  // Ağır LMG gövde, üst besleme kapağı ve taşıma kolu
  addBox(root, 0.068, 0.086, 0.34, m.darkMetal, 0, 0.026, -0.03);
  addBox(root, 0.062, 0.022, 0.22, m.gunmetal, 0, 0.078, -0.01);
  addBox(root, 0.016, 0.014, 0.14, m.polymer, 0.038, 0.095, -0.14);
  // Delikli namlu soğutma ceketi + ağır namlu + katlı bipod
  addBox(root, 0.058, 0.06, 0.23, m.titaniumDark, 0, 0.032, -0.3);
  for (let hz = -0.22; hz >= -0.38; hz -= 0.036) {
    addBox(root, 0.061, 0.022, 0.014, m.boreDark, 0, 0.036, hz);
  }
  addCyl(root, 0.014, 0.016, 0.32, 10, m.darkMetal, 0, 0.035, -0.5);
  addCyl(root, 0.018, 0.014, 0.05, 8, m.gunmetal, 0, 0.035, -0.64);
  addCyl(root, 0.011, 0.011, 0.006, 8, m.boreDark, 0, 0.035, -0.666);
  addCyl(root, 0.009, 0.009, 0.19, 6, m.gunmetal, -0.036, -0.008, -0.4);
  addCyl(root, 0.009, 0.009, 0.19, 6, m.gunmetal, 0.036, -0.008, -0.4);
  // Kabza & ağır dipçik
  addBox(root, 0.038, 0.105, 0.044, m.polymer, 0, -0.048, 0.085, -0.26, 0, 0);
  addBox(root, 0.046, 0.058, 0.19, m.polymer, 0, 0.018, 0.21);
  // 75 mermilik şablon yazılı kutu şarjör + üst beslemeli pirinç mermi şeridi
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.065, -0.11);
  addBox(magazine, 0.106, 0.116, 0.122, m.ammoBox, 0, 0, 0);
  addBox(magazine, 0.112, 0.018, 0.126, m.darkMetal, 0, -0.048, 0);
  for (let i = 0; i < 6; i += 1) {
    const t = i / 5;
    addCyl(
      magazine,
      0.0048,
      0.0052,
      0.036,
      6,
      m.brass,
      -0.046 + t * 0.022,
      0.064 + t * 0.072,
      -0.025 + (i % 2) * 0.008,
      0,
      0,
      Math.PI / 2 - t * 0.35
    );
    addCyl(
      magazine,
      0.0038,
      0.001,
      0.012,
      6,
      m.brass,
      -0.046 + t * 0.022,
      0.064 + t * 0.072,
      -0.046 + (i % 2) * 0.008,
      Math.PI / 2,
      0,
      0
    );
  }
  root.add(magazine);
  // Gövdeye ve namluya oturmuş mekanik gez & arpacık (merkez y = 0.114)
  addBox(root, 0.028, 0.012, 0.022, m.darkMetal, 0, 0.095, 0.04);
  addBox(root, 0.007, 0.024, 0.012, m.darkMetal, -0.011, 0.113, 0.04);
  addBox(root, 0.007, 0.024, 0.012, m.darkMetal, 0.011, 0.113, 0.04);
  addBox(root, 0.008, 0.064, 0.014, m.darkMetal, 0, 0.082, -0.58);
  addBox(root, 0.004, 0.004, 0.006, m.greenPhosphor, 0, 0.114, -0.58);
  return { magazine };
}

function buildSar9(root, m) {
  // Polimer alt gövde, taktik ray, tetik korkuluğu ve kabza
  addBox(root, 0.032, 0.022, 0.19, m.polymer, 0, 0.016, -0.08);
  addBox(root, 0.024, 0.006, 0.05, m.darkMetal, 0, 0.004, -0.145);
  addBox(root, 0.014, 0.028, 0.048, m.polymer, 0, -0.004, -0.03);
  addBox(root, 0.031, 0.092, 0.042, m.polymer, 0, -0.038, 0.018, -0.24, 0, 0);
  // Çıkarılabilir tabanca şarjörü
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.056, 0.022);
  addBox(magazine, 0.022, 0.085, 0.03, m.darkMetal, 0, 0, 0, -0.24, 0, 0);
  addBox(magazine, 0.028, 0.012, 0.038, m.polymer, 0, -0.044, 0.01);
  root.add(magazine);
  // Hareketli mat siyah tırtıklı sürgü + parlayan yeşil 3 noktalı fosforlu gez-arpacık
  const slide = new THREE.Group();
  slide.position.set(0, 0.044, -0.085);
  addBox(slide, 0.034, 0.034, 0.21, m.darkMetal, 0, 0, 0);
  for (let sz = 0.05; sz <= 0.09; sz += 0.01) {
    addBox(slide, 0.036, 0.024, 0.004, m.polymer, 0, 0, sz);
  }
  addCyl(slide, 0.0085, 0.0085, 0.03, 8, m.chrome, 0, 0, -0.106);
  addCyl(slide, 0.006, 0.006, 0.004, 8, m.boreDark, 0, 0, -0.121);
  // Gez ve arpacık doğrudan sürgü üstüne oturur (slide-yerel üst = 0.017, nişan = 0.024 -> root = 0.068)
  addBox(slide, 0.008, 0.011, 0.012, m.darkMetal, -0.008, 0.0225, 0.088);
  addBox(slide, 0.008, 0.011, 0.012, m.darkMetal, 0.008, 0.0225, 0.088);
  addBox(slide, 0.0035, 0.0035, 0.004, m.greenPhosphor, -0.008, 0.024, 0.095);
  addBox(slide, 0.0035, 0.0035, 0.004, m.greenPhosphor, 0.008, 0.024, 0.095);
  addBox(slide, 0.0045, 0.011, 0.012, m.darkMetal, 0, 0.0225, -0.092);
  addBox(slide, 0.0035, 0.0035, 0.004, m.greenPhosphor, 0, 0.024, -0.086);
  root.add(slide);
  return { magazine, slide, slideRestZ: -0.085 };
}

function buildDeagle50(root, m) {
  // İri metalik Desert Eagle alt çerçevesi & kalın pütürlü kabza
  addBox(root, 0.038, 0.026, 0.23, m.titaniumDark, 0, 0.018, -0.1);
  addBox(root, 0.016, 0.03, 0.052, m.darkMetal, 0, -0.005, -0.032);
  addBox(root, 0.036, 0.1, 0.048, m.polymer, 0, -0.042, 0.02, -0.22, 0, 0);
  addBox(root, 0.04, 0.072, 0.034, m.polymer, 0, -0.042, 0.022, -0.22, 0, 0);
  // 7 mermilik iri şarjör
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.058, 0.024);
  addBox(magazine, 0.026, 0.09, 0.036, m.chrome, 0, 0, 0, -0.22, 0, 0);
  addBox(magazine, 0.034, 0.014, 0.044, m.darkMetal, 0, -0.046, 0.01);
  root.add(magazine);
  // İkonik fırçalanmış krom/titanyum iri sürgü ve havalandırmalı namlu
  const slide = new THREE.Group();
  slide.position.set(0, 0.048, -0.105);
  addBox(slide, 0.04, 0.04, 0.24, m.chrome, 0, 0, 0);
  addBox(slide, 0.03, 0.01, 0.16, m.gunmetal, 0, 0.025, -0.04);
  addBox(slide, 0.024, 0.004, 0.012, m.boreDark, 0, 0.03, -0.09);
  addCyl(slide, 0.011, 0.011, 0.04, 8, m.titaniumDark, 0, 0, -0.126);
  addCyl(slide, 0.008, 0.008, 0.005, 8, m.boreDark, 0, 0, -0.146);
  // Sürgü üstüne tam oturan gez & arpacık (slide-yerel üst = 0.020, nişan = 0.036 -> root = 0.084)
  addBox(slide, 0.028, 0.01, 0.014, m.darkMetal, 0, 0.025, 0.1);
  addBox(slide, 0.009, 0.012, 0.014, m.darkMetal, -0.0095, 0.035, 0.1);
  addBox(slide, 0.009, 0.012, 0.014, m.darkMetal, 0.0095, 0.035, 0.1);
  addBox(slide, 0.0035, 0.0035, 0.004, m.redDot, -0.0095, 0.036, 0.108);
  addBox(slide, 0.0035, 0.0035, 0.004, m.redDot, 0.0095, 0.036, 0.108);
  addBox(slide, 0.005, 0.012, 0.014, m.darkMetal, 0, 0.035, -0.106);
  addBox(slide, 0.0035, 0.0035, 0.004, m.greenPhosphor, 0, 0.036, -0.099);
  root.add(slide);
  return { magazine, slide, slideRestZ: -0.105 };
}

function buildKnife(root, m) {
  const knife = new THREE.Group();
  knife.position.set(0, -0.01, -0.02);
  knife.rotation.set(-0.34, 0.14, 0.16);
  // Tırtıklı kauçuk taktik kabza ve balçak
  addCyl(knife, 0.014, 0.016, 0.115, 8, m.polymer, 0, -0.01, 0, 0, 0, 0);
  for (let gy = -0.045; gy <= 0.025; gy += 0.018) {
    addCyl(knife, 0.0165, 0.0165, 0.006, 8, m.darkMetal, 0, gy, 0, 0, 0, 0);
  }
  addBox(knife, 0.032, 0.014, 0.034, m.titaniumDark, 0, -0.068, 0);
  addBox(knife, 0.02, 0.012, 0.058, m.gunmetal, 0, 0.05, -0.006);
  // Koyu titanyum kaplı namlu + parlak keskin ağız + 6 dişli testere sırtı
  addBox(knife, 0.0065, 0.155, 0.032, m.titaniumDark, 0, 0.132, -0.004);
  addBox(knife, 0.003, 0.148, 0.009, m.chrome, 0, 0.134, -0.021);
  addBox(knife, 0.004, 0.044, 0.016, m.chrome, 0, 0.214, -0.01, 0.42, 0, 0);
  for (let i = 0; i < 6; i += 1) {
    addBox(knife, 0.007, 0.009, 0.0065, m.darkMetal, 0, 0.072 + i * 0.016, 0.013);
  }
  root.add(knife);
  return {};
}

function buildGrenade(root, m) {
  const nade = new THREE.Group();
  nade.position.set(0, 0.01, -0.035);
  // Zeytin yeşili parçalı gövde & yatay-dikey segment olukları
  addCyl(nade, 0.036, 0.033, 0.072, 12, m.oliveMetal, 0, 0, 0, 0, 0, 0);
  addCyl(nade, 0.028, 0.036, 0.022, 12, m.oliveMetal, 0, 0.046, 0, 0, 0, 0);
  addCyl(nade, 0.033, 0.024, 0.02, 12, m.oliveMetal, 0, -0.045, 0, 0, 0, 0);
  addBox(nade, 0.075, 0.008, 0.075, m.darkMetal, 0, 0.012, 0);
  addBox(nade, 0.075, 0.008, 0.075, m.darkMetal, 0, -0.014, 0);
  addBox(nade, 0.007, 0.072, 0.075, m.darkMetal, 0, 0, 0);
  addBox(nade, 0.075, 0.072, 0.007, m.darkMetal, 0, 0, 0);
  // Fünye başlığı, metal kaşık kolu ve sarı çekme halkalı pim
  addCyl(nade, 0.014, 0.016, 0.026, 8, m.gunmetal, 0, 0.068, 0, 0, 0, 0);
  addBox(nade, 0.012, 0.065, 0.008, m.chrome, 0.032, 0.038, 0, 0, 0, -0.2);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.014, 0.0028, 6, 14),
    m.pinYellow
  );
  ring.position.set(-0.022, 0.068, 0);
  ring.rotation.y = Math.PI / 2;
  nade.add(ring);
  root.add(nade);
  return {};
}

function buildMgl40(root, m) {
  // Mat siyah + askeri yeşil 6'lı tamburlu 40mm bomba atar
  addBox(root, 0.056, 0.042, 0.24, m.darkMetal, 0, 0.064, -0.08);
  addBox(root, 0.052, 0.036, 0.18, m.oliveMetal, 0, 0.018, 0.06);
  // 6 odacıklı dönen tambur (magazine + drum referansı)
  const magazine = new THREE.Group();
  magazine.position.set(0, 0.015, -0.11);
  addCyl(magazine, 0.064, 0.064, 0.135, 12, m.darkMetal, 0, 0, 0);
  addCyl(magazine, 0.067, 0.067, 0.016, 12, m.oliveMetal, 0, 0, -0.055);
  addCyl(magazine, 0.067, 0.067, 0.016, 12, m.oliveMetal, 0, 0, 0.055);
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI * 2) / 6;
    const rx = Math.cos(a) * 0.038;
    const ry = Math.sin(a) * 0.038;
    addCyl(magazine, 0.018, 0.018, 0.142, 8, m.titaniumDark, rx, ry, 0);
    addCyl(magazine, 0.014, 0.014, 0.012, 8, m.brass, rx, ry, 0.068);
    addCyl(magazine, 0.014, 0.014, 0.012, 8, m.pinYellow, rx, ry, -0.068);
  }
  root.add(magazine);

  // Kalın 40mm namlu + yeşil taktik el kundağı + ön dikey tutamak
  addCyl(root, 0.025, 0.027, 0.3, 12, m.gunmetal, 0, 0.036, -0.35);
  addCyl(root, 0.02, 0.02, 0.008, 12, m.boreDark, 0, 0.036, -0.502);
  addBox(root, 0.058, 0.044, 0.17, m.oliveMetal, 0, 0.032, -0.31);
  addBox(root, 0.028, 0.095, 0.032, m.polymer, 0, -0.032, -0.32, 0.14, 0, 0);

  // Kabza ve teleskopik dipçik
  addBox(root, 0.036, 0.105, 0.044, m.polymer, 0, -0.046, 0.08, -0.25, 0, 0);
  addBox(root, 0.034, 0.024, 0.18, m.darkMetal, 0, 0.028, 0.2);
  addBox(root, 0.042, 0.11, 0.03, m.oliveMetal, 0, 0.004, 0.285);

  // Yeşil fosforlu geniş reflex bomba nişangâhı (merkez y = 0.108)
  addBox(root, 0.046, 0.014, 0.08, m.darkMetal, 0, 0.088, -0.06);
  addBox(root, 0.006, 0.036, 0.055, m.darkMetal, -0.02, 0.108, -0.06);
  addBox(root, 0.006, 0.036, 0.055, m.darkMetal, 0.02, 0.108, -0.06);
  addBox(root, 0.046, 0.006, 0.055, m.darkMetal, 0, 0.126, -0.06);
  addBox(root, 0.034, 0.032, 0.004, m.opticGlass, 0, 0.108, -0.06);
  addBox(root, 0.0042, 0.0042, 0.0042, m.greenPhosphor, 0, 0.108, -0.06);
  return { magazine, drum: magazine };
}

function buildBora12(root, m) {
  // Kum/haki Türk yapımı ağır sürgülü keskin nişancı gövdesi
  addBox(root, 0.054, 0.074, 0.34, m.tanPolymer, 0, 0.024, -0.02);
  addBox(root, 0.056, 0.058, 0.29, m.oliveMetal, 0, 0.03, -0.31);
  // Sağ sürgü kolu (bolt action)
  addBox(root, 0.044, 0.012, 0.016, m.chrome, 0.042, 0.04, 0.045, 0, 0, -0.3);
  addCyl(root, 0.012, 0.012, 0.02, 8, m.darkMetal, 0.064, 0.032, 0.045, 0, 0, Math.PI / 2);

  // Çok uzun ağır yivli namlu + iri çift odalı namlu freni
  addCyl(root, 0.013, 0.016, 0.44, 10, m.titaniumDark, 0, 0.034, -0.56);
  addBox(root, 0.038, 0.032, 0.078, m.darkMetal, 0, 0.034, -0.76);
  addBox(root, 0.041, 0.015, 0.014, m.boreDark, 0, 0.034, -0.745);
  addBox(root, 0.041, 0.015, 0.014, m.boreDark, 0, 0.034, -0.772);
  addCyl(root, 0.011, 0.011, 0.006, 8, m.boreDark, 0, 0.034, -0.8);

  // Ağır katlı bipod
  addCyl(root, 0.0085, 0.0085, 0.18, 6, m.gunmetal, -0.032, -0.008, -0.4);
  addCyl(root, 0.0085, 0.0085, 0.18, 6, m.gunmetal, 0.032, -0.008, -0.4);
  addCyl(root, 0.012, 0.012, 0.022, 8, m.polymer, -0.032, -0.008, -0.49);
  addCyl(root, 0.012, 0.012, 0.022, 8, m.polymer, 0.032, -0.008, -0.49);

  // Kum rengi ayarlanabilir yanaklı ağır dipçik + kabza
  addBox(root, 0.036, 0.102, 0.044, m.polymer, 0, -0.046, 0.075, -0.24, 0, 0);
  addBox(root, 0.044, 0.056, 0.22, m.tanPolymer, 0, 0.02, 0.21);
  addBox(root, 0.046, 0.024, 0.12, m.polymer, 0, 0.058, 0.2);
  addBox(root, 0.046, 0.115, 0.032, m.darkMetal, 0, -0.002, 0.315);

  // 5'li ağır kutu şarjör
  const magazine = new THREE.Group();
  magazine.position.set(0, -0.058, -0.08);
  addBox(magazine, 0.036, 0.105, 0.078, m.darkMetal, 0, 0, 0, 0.06, 0, 0);
  addBox(magazine, 0.04, 0.016, 0.082, m.tanPolymer, 0, -0.05, 0);
  root.add(magazine);

  // Gelişmiş uzun menzil balistik dürbün + lazer mesafe ölçer modülü (merkez y = 0.122)
  addBox(root, 0.024, 0.052, 0.024, m.darkMetal, 0, 0.086, 0.03);
  addBox(root, 0.024, 0.052, 0.024, m.darkMetal, 0, 0.086, -0.14);
  addCyl(root, 0.02, 0.02, 0.28, 12, m.darkMetal, 0, 0.122, -0.06);
  addCyl(root, 0.028, 0.02, 0.085, 12, m.tanPolymer, 0, 0.122, -0.215);
  addCyl(root, 0.024, 0.02, 0.058, 12, m.gunmetal, 0, 0.122, 0.095);
  addCyl(root, 0.02, 0.02, 0.006, 12, m.opticGlass, 0, 0.122, 0.124);
  addCyl(root, 0.024, 0.024, 0.006, 12, m.opticGlass, 0, 0.122, -0.258);
  addBox(root, 0.022, 0.018, 0.058, m.oliveMetal, 0, 0.148, -0.14);
  addBox(root, 0.005, 0.005, 0.004, m.greenPhosphor, 0, 0.148, -0.17);
  return { magazine };
}

const BUILDERS = {
  mpt76: buildMpt76,
  utas53: buildUtas53,
  knt76: buildKnt76,
  sar109t: buildSar109t,
  pmt76: buildPmt76,
  mgl40: buildMgl40,
  bora12: buildBora12,
  sar9: buildSar9,
  deagle50: buildDeagle50,
  knife: buildKnife,
  grenade: buildGrenade,
};

/**
 * Karakter önizlemesi ve Co-op tam boy modeller için kolsuz 3D silah prop'u üretir.
 */
export function buildWorldWeaponProp(weaponId) {
  const root = new THREE.Group();
  const materials = createWeaponMaterials();
  const builder = BUILDERS[weaponId] || buildMpt76;
  builder(root, materials);
  return root;
}

/**
 * Silah tanımına ve seçili karaktere göre parçalı 3D FPS viewmodel üretir.
 */
export function buildWeaponModel(weaponDef, characterDef) {
  const root = new THREE.Group();
  const materials = createWeaponMaterials();
  const builder = BUILDERS[weaponDef.id] || buildMpt76;
  const parts = builder(root, materials);

  const arms = createTacticalArms(
    characterDef,
    weaponDef.armStyle,
    parts.pumpForend || null
  );
  root.add(arms);

  const muzzleLocalPos = new THREE.Vector3(...(weaponDef.muzzleOffset || [0, 0, -0.3]));
  const muzzleFlash = createMuzzleFlash(weaponDef.tracerColor || 0xffbe55);
  muzzleFlash.position.copy(muzzleLocalPos);
  root.add(muzzleFlash);

  return {
    root,
    magazine: parts.magazine || null,
    magRestPos: parts.magazine ? parts.magazine.position.clone() : null,
    drum: parts.drum || null,
    slide: parts.slide || null,
    slideRestZ: parts.slideRestZ ?? 0,
    pumpForend: parts.pumpForend || null,
    pumpRestZ: parts.pumpForend ? parts.pumpForend.position.z : 0,
    muzzleFlash,
    muzzleLocalPos,
  };
}
