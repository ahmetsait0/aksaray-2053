# AGENTS.md — Aksaray 2053: Son Karakol (Geliştirme Kuralları)

Bu dosya, Google Antigravity ajanlarının proje boyunca tutarlı, hatasız ve düşük token maliyetiyle çalışması için zorunlu mimari ve iş akışı kurallarını tanımlar.

---

## 1. Proje Özeti ve Kilitli Kararlar
* **Oyun:** Aksaray 2053: Son Karakol (Tarayıcı tabanlı 3D FPS Zombi Savunma — Solo & 2-5 Oyuncu Co-op)
* **Gerçek Konum:** `38.3685132, 34.0297531` — Aksaray Atatürk Bulvarı & Bediüzzaman Caddesi Kavşağı
* **Yığın (Stack):** `Vite` + `Three.js` (WebGL) — Faz 5'te `PartyKit` / `WebSocket` Co-op eklenecek.
* **Sanat Yönü:** Stilize / Düşük-Orta Poligon Gerçekçilik (Temiz mimari formlar, puslu 2053 atmosferi, sabit 60 FPS hedefi).
* **Kritik Harita Özellikleri:**
  * Üst kavşak (`Y = 0`) + Atatürk Bulvarı 2+2 şeritli altgeçit (`Y = -5.5m`) ve nervürlü tavanlı tünel.
  * Merkez adada 2 katlı Uzman Çavuş Karakolu (`0, 0, 0`).
  * Karakol zemin katından doğrudan altgeçit tüneline inen açılır/kapanır **gizli bakım bölmesi ve merdiveni**.
* **Detaylı Tasarım:** Mimari ve mekanik detaylar için `aksaray_2053_oyun_plani.md` dosyasına ve `references/` klasörüne bak.

---

## 2. Mimari ve Modülerlik Kuralları (Token & Hata Tasarrufu)
1. **Dosyaları Küçük ve Modüler Tut:** Tüm oyunu tek bir büyük `main.js` dosyasına yazma. Her sistem kendi dosyasında olsun (mümkünse dosya başına ~250–300 satırı geçme):
   * `src/core/` — Oyun döngüsü, sahne, ışıklandırma, performans ve durum yönetimi
   * `src/world/` — Kavşak yolları, altgeçit rampaları/tüneli, çevre binalar, karakol, gizli bakım bölmesi
   * `src/player/` — FPS kamera, hareket, çarpışma (collision), fener, merdiven/rampa geçişi
   * `src/weapons/` — Silahlar (MPT-76, SAR-9 vb.), ateş, geri tepme, şarjör (Faz 2+)
   * `src/enemies/` — Zombi modelleri, dalga yöneticisi, yol bulma (Faz 2+)
   * `src/ui/` — HUD, nişangâh, ana menü, oda/lobi ekranları
   * `src/net/` — İlerideki 5 kişilik Co-op senkronizasyon katmanı (Faz 5)
2. **Co-op'a Hazır Veri Yapısı:** Oyuncu durumu (konum, bakış yönü, can, aktif silah) ve dünya etkileşimleri (gizli bakım kapağı açık/kapalı, barikat canları) tek bir temiz durum nesnesi (`gameState`) üzerinden yönetilsin ki Faz 5'te çok oyunculu ağ senkronizasyonu kolayca bağlanabilsin.
3. **Referans Görselleri Sadece Gerektiğinde Oku:** `references/` içindeki görselleri yalnızca harita/mimari tasarım ve görsel iyileştirme görevlerinde incele; kod/mantık görevlerinde tekrar yükleyerek bağlamı şişirme.

---

## 3. 3D Performans ve Fizik Kuralları (Tarayıcı İçin Kritik)
1. **60 FPS Önceliği:** Tarayıcıda akıcı çalışma önceliklidir. Tekrarlayan nesneler (sarı korkuluk direkleri, tünel nervür kirişleri, sokak lambaları, kum torbaları) mümkün olduğunca `InstancedMesh` veya paylaşılan `Geometry` + `Material` ile oluşturulsun.
2. **Sağlam Çarpışma (Collision) & Yükseklik Sistemi:**
   * Oyuncu asla altgeçit rampasından aşağı düşmemeli, duvarların içinden geçmemeli ve merdivenlerde takılmamalıdır.
   * Rampa, tünel tabanı, üst kavşak, karakol çatısı ve gizli bakım bölmesi merdiveni için net, öngörülebilir çarpışma hacimleri (AABB / raycast / yükseklik bölgeleri) kullan.
3. **Aydınlatma Bütçesi:** Sahneye onlarca dinamik gölge atan `PointLight` doldurma. Yönlü ana güneş/gökyüzü ışığı, ortam ışığı (`HemisphereLight`), oyuncunun feneri ve tünelde kontrollü/emissive destekli ışıklar kullanarak hem atmosferi hem FPS'i koru.

---

## 4. Kullanıcıyla İletişim ve Vibe Coding İş Akışı
1. **Kullanıcı Kod Bilmiyor:** Açıklamaları her zaman **Türkçe**, sade, kısa ve teknik jargona boğmadan yaz.
2. **Önce Kısa Plan, Sonra Kod:** Her yeni özellikten önce 4–6 maddelik kısa bir uygulama planı sun ve onay iste.
3. **Çalışan Özellikleri Bozma:** Yeni bir özellik eklerken mevcut çalışan sistemleri (FPS kontrolleri, fener, çarpışmalar vb.) test et ve bozmadığından emin ol.
4. **Sadece İstenen Adımı Yap:** Kullanıcı Faz 1.1 isterken Faz 2'deki zombileri eklemeye çalışma; her adımı temiz, eksiksiz ve test edilebilir şekilde teslim et.
5. **Doğrulama:** Her değişiklikten sonra geliştirme sunucusunun hatasız derlendiğini kontrol et ve kullanıcıya tarayıcıda tam olarak neyi test etmesi gerektiğini madde madde söyle.
6. **Otomatik GitHub Kaydı:** Her ara faz düzenlemesi doğrulandıktan sonra değişiklikleri anlamlı Türkçe commit mesajıyla `origin` (`https://github.com/ahmetsait0/aksaray-2053.git`) deposuna commit ve push et (`.env` ve gizli anahtarları asla ekleme).