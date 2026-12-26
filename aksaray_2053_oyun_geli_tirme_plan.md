# Aksaray 2053: Son Karakol — Oyun Geliştirme Planı (GDD & Yol Haritası)

> **Durum:** Güncellendi — v2.3 (Faz 1, 2, 2.6 ve 3 Tamamlandı / **Faz 4 Başlıyor!**)  
> **Gerçek Konum:** `38.3685132, 34.0297531` — Aksaray Merkez, **Atatürk Bulvarı & Bediüzzaman Caddesi Kavşağı**  
> **Geliştirme Yöntemi:** Google Antigravity ile Vibe Coding (Kod bilgisi gerektirmeyen, yapay zeka destekli iteratif geliştirme)  
> **Görsel Tarz:** Stilize / Düşük-Orta Poligon Gerçekçilik (PBR dokular, seçici Bloom, 60 FPS kilitli)  
> **Platform:** Önce PC Tarayıcı Tabanlı (WebGL / Link & Oda Kodu ile anında erişim), finalde isteğe bağlı `.exe` paketleme  
> **Modlar:** Tek Kişilik (Solo) & Arkadaşlarla Co-op (**2–5 Oyuncu**)

---

## 1. Oyun Konsepti ve Hikâye

* **Yıl & Atmosfer:** 2053. Küresel bir zombi salgını dünyayı harabeye çevirmiştir. Gökyüzü puslu, ufukta **Hasan Dağı** silueti görünür, binalar yıpranmış, kavşak terk edilmiş araçlar ve askeri barikatlarla doludur.
* **Karakterler:** Aksaray şehrindeki son sivil yerleşimi ve hayatta kalanları korumakla görevlendirilmiş, her biri farklı isim, 3D görünüm, uzmanlık silahı ve **taktik sınıf yeteneğine** sahip **5 kişilik Uzman Çavuş timi**.
* **Ana Görev:** **Atatürk Bulvarı** ile **Bediüzzaman Caddesi**'nin kesiştiği kavşağın tam ortasındaki yuvarlak adaya kurulmuş ileri karakolu korumak. Dört ana caddeden, güneydeki Selçuklu taş kemerinden ve tam ayaklarımızın altından geçen **Atatürk Bulvarı altgeçidinden** akın akın gelen zombi sürülerini ve her 5. dalgada ortaya çıkan **Bölge Liderlerini (Boss)** püskürtmek.

---

## 2. Teknoloji ve Altyapı Seçimi

| Özellik | Seçilen Mimari |
| :--- | :--- |
| **Görüntü Motoru (`Three.js` + `Vite`)** | Prosedürel PBR dokular, `ACESFilmic` renk tonu, seçici `UnrealBloomPass` ve `Düşük/Orta/Yüksek` grafik ayarlarıyla her bilgisayarda 60+ FPS. |
| **Ses Altyapısı** | Freesound.org CC0 gerçek kayıtlı silah/efekt sesleri + Web Audio API altgeçit yankısı + dinamik ortam sesleri + Türkçe askeri telsiz. |
| **Çok Oyunculu (Co-op) Altyapısı (Faz 5)** | `WebSockets` (**PartyKit** / **Colyseus** / **Socket.io**). En fazla **5 arkadaşın**, hiçbir şey indirmeden tarayıcı linki ve 4 haneli **Oda Kodu** ile saniyeler içinde aynı karakolda buluşabilir. |
| **Bilgisayara Kurulum (`.exe`) (Faz 6)** | Tarayıcı sürümü tamamen bittikten sonra isteğe bağlı **Electron** veya **Tauri** ile tek paket Windows `.exe` programı. |

---

## 3. Gerçek Harita ve Mimari Yapı (Tamamlandı)

* **Atatürk Bulvarı Altgeçidi:** 2+2 şeritli, dikey oluklu beton duvarlı, turkuaz Aksaray Belediyesi armalı, sarı direkli korkuluklu, nervürlü beyaz kiriş tavanlı, titreyen LED'li ve 2053 karantina alınlıklı tünel.
* **Merkez Ada Karakolu (`38.3685132, 34.0297531`):** 2 katlı beton/HESCO/kum torbalı ileri karakol, 4 projektörlü ve Türk bayraklı çatı mevziisi, içeride taktik masa, ikmal sandıkları, Cephanelik Terminali ve **gizli altgeçit bakım bölmesi**.
* **İkonik Çevre Nirengi Noktaları:** Güneydoğuda **Silindirik Cam Kule**, güneyde **Selçuklu Taç Kapısı** ve ufukta **Hasan Dağı**, kuzeybatıda bayraklı **Bediüzzaman Caddesi** çarşısı ve sarı **"AKSARAY BELEDİYESİ"** asfalt yazısı, kavşakta terk edilmiş 112 ambulansı/araçlar, yanan variller ve Konya/Ihlara/Ankara tabelaları.

---

## 4. 5 Uzman Çavuş Kadrosu, Silahlar ve Faz 4 Taktik Yetenekleri

Her karakter **4 slot** (`[1]` Ana Silah, `[2]` Tabanca, `[3]` Komando Bıçağı, `[4/G]` El Bombası) + **`[Q]` Sınıf Aktif Yeteneği** ile savaşır:

| Karakter & Uzmanlık | `[1]` Ana Silah | `[2]` Tabanca | Pasif Özellik | `[Q]` Aktif Taktik Yetenek (Faz 4) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Uzm. Çvş. Demir** *(Taarruz)* | **MPT-76** | **SAR-9** | +%20 hızlı şarjör değişimi | **Taarruz Dopingi (10 sn):** Sınırsız anlık cephane akışı + %25 daha hızlı ateş & az geri tepme |
| **2. Uzm. Çvş. Kaya** *(Yakın Muharebe)* | **UTAS-53 Pompalı** | **Desert Eagle .50** | Yakın mesafe zombi hasarına %25 direnç | **Şok Darbesi (Flaş/İtme):** 7m yarıçaptaki tüm zombileri 3 sn sersemletir ve sertçe geri savurur |
| **3. Uzm. Çvş. Kartal** *(Keskin Nişancı)* | **KNT-76 Sniper** | **SAR-9** | +%25 ekstra kafa vuruşu (Headshot) hasarı | **Taktik Tarama (12 sn):** Duvar/sis arkasından (altgeçit dahil) tüm zombi ve Boss'ları kızıl konturla işaretler, işaretli düşmanlar +%30 hasar alır |
| **4. Uzm. Çvş. Şahin** *(Keşif)* | **SAR-109T SMG** | **Desert Eagle .50** | +%10 koşu hızı | **Taktik İşaret Fişeği (12 sn):** Atıldığı noktayı (özellikle karanlık altgeçidi) parlak kırmızı aydınlatır, çevredeki zombilerin dikkatini üstüne çeker ve yavaşlatır |
| **5. Uzm. Çvş. Polat** *(Ağır Destek)* | **PMT-76 LMG** | **SAR-9** | +25 ekstra Zırh & +%60 hızlı barikat/kapak tamiri | **Otomatik Nöbetçi Taret (25 sn):** Önüne 3D askeri mini-taret kurar; 18m menzildeki zombilere otomatik ateş eder! |

---

## 5. Aşamalı Geliştirme Yol Haritası

### Faz 0: Hazırlık ve Referans Paketi *(TAMAMLANDI!)*
* [x] Koordinatlar (`38.3685132, 34.0297531`), uydu + 9 adet 360° altgeçit/kavşak görseli ve proje kararları.

### Faz 1: Gri Kutu (Greybox) Prototip *(TAMAMLANDI!)*
* [x] `Vite + Three.js` proje iskeleti, FPS kontrolleri, Aksaray kavşağı, altgeçit, 2 katlı karakol ve gizli bakım bölmesi.

### Faz 2 & 2.6: 5 Uzman Çavuş, Geniş Cephanelik, Gerçek Sesler ve Zombi Sürüsü *(TAMAMLANDI!)*
* [x] 5 Uzman Çavuş, 7 ateşli silah, bıçak kiting dengesi, fizikli el bombaları, Freesound CC0 sesleri, tok vuruş hissi ve kalabalık zombi dalgaları.

### Faz 3: Büyük Görsel Kalite Yükseltmesi ve Aksaray 2053 Atmosferi *(TAMAMLANDI!)*
* [x] `ACESFilmic`, 2053 gökyüzü, **Hasan Dağı**, seçici `Bloom`, grafik ayarları, PBR dokular, birebir altgeçit/binalar, askeri karakol, terk edilmiş araçlar, detaylı silah/karakter/zombi görselleri, ortam sesleri, Türkçe telsiz ve 60 FPS final denetimi.

### Faz 4: Taktik Derinlik, Savunma Mekaniği, Yetenekler & Boss *(AKTİF FAZ — `faz4_antigravity_promptlari.md`)*
* [x] **4.1:** Karakol kapı/pencere barikatlarını ve **gizli altgeçit bakım kapağı kilidini** inşa/tamir etme mekaniği (zombilerin barikatları kırması + `[F]` basılı tutarak tamir).
* [x] **4.2:** 5 Uzman Çavuş'un sınıf pasifleri ve `[Q]` aktif taktik yetenekleri (otomatik nöbetçi taret, taktik işaret fişeği, termal tarama, şok darbesi, taarruz dopingi).
* [x] **4.3:** Karakol **Cephanelik Marketi** (puan harcayarak silah yükseltme, ağır zırh/bomba alma ve 2 yeni özel ağır silah açma: **MGL-40 Bomba Atar** & **Bora-12 Ağır Sniper**).
* [ ] **4.4:** Her 5. Dalgada **Yoğun Kıyamet Sisi + Bölge Lideri Boss ("Aksaray Golyatı")** savaşı ve **Altgeçit İçi Riskli İkmal Sandığı** etkinliği.
* [ ] **4.5:** Faz 4 dengeleme, `gameState` Co-op uyumluluk denetimi ve 60 FPS final kilidi.

### Faz 5: 5 Kişilik Çok Oyunculu Co-op Modu (1–2 Hafta)
* [ ] **"Arkadaşlarla Oyna (2–5 Kişilik Oda Kur / Oda Koduyla Katıl)"** lobisi ve her oyuncunun farklı Uzman Çavuş seçebilmesi.
* [ ] Gerçek zamanlı sunucu senkronizasyonu (5 farklı 3D karakter modeli + animasyonlar, silah/bomba/taret efektleri, zombiler/Boss, barikat & gizli kapak).
* [ ] Yaralı Uzman Çavuş arkadaşını kaldırma (`F` ile revive) ve 5 kişilik takım HUD'u.

### Faz 6: Tarayıcı Yayını, Optimizasyon ve İsteğe Bağlı `.exe` (3–5 Gün)
* [ ] 5 kişiyle canlı tarayıcı stres testi, internete yayınlama ve isteğe bağlı Windows `.exe` paketleme.

---

## 6. Kesinleşen Proje Kararları (Kilitlendi)

| Karar Alanı | Kesinleşen Tercih |
| :--- | :--- |
| **1. Görsel Tarz** | **Stilize / Düşük-Orta Poligon Gerçekçilik** (PBR dokular + seçici Bloom + 60 FPS kilitli) |
| **2. Karakol ↔ Altgeçit Bağlantısı** | **Gizli Bakım Bölmesi Mevcut** (Kilitleme/tamir mekanikli çelik kapak & merdivenle doğrudan tünele iniş) |
| **3. Karakter & Co-op Yapısı** | **5 Özgün Uzman Çavuş Karakteri** (1–5 Oyuncu; her karakterde 4 silah slotu + `[Q]` taktik yetenek) |
| **4. Dağıtım Stratejisi** | **Önce Tarayıcı Sürümü** (WebGL + Oda Kodu ile hızlı paylaşım, ardından isteğe bağlı `.exe`) |