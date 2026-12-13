Faz 1: Google Antigravity Başlangıç & Vibe Coding Prompt Rehberi

Bu rehber, hiç kod yazmadan Google Antigravity kullanarak Aksaray 2053: Son Karakol oyununun Faz 1 (Oynanabilir 3D Kavşak, Altgeçit, Karakol ve Gizli Bölme Prototipi) aşamasını adım adım kurman için hazırlanmıştır.

Altın Kural: Aşağıdaki promptları tek seferde birleştirip verme! Her bir promptu sırayla ver, oyunu tarayıcı önizlemesinde açıp kendin yürü, sorunsuz çalıştığını gördükten sonra bir sonraki prompta geç.

Adım 0: Proje Klasörünü ve Referansları Hazırlama (5 Dakika)

Antigravity'ye ilk komutu vermeden önce bilgisayarında temiz bir başlangıç ortamı oluştur:

Bilgisayarında aksaray-2053 adında boş bir klasör oluştur ve Google Antigravity içinde bu klasörü aç.

Klasörün içine şu iki alt klasörü/dosyayı yerleştir:

aksaray_2053_oyun_plani.md (Az önce kesinleştirdiğimiz v2.0 plan dosyasını doğrudan proje klasörünün içine kaydet.)

references/ klasörü oluştur ve bana gönderdiğin tüm uydu & Street View fotoğraflarını anlaşılır isimlerle içine koy:

references/uydu_harita.jpg (Kavşağın uydu görüntüsü)

references/kavsak_merkez_1.jpg (Silindirik kule ve merkez ada görünen 360° görsel)

references/kavsak_merkez_2.jpg (Bediüzzaman Cd. bayrakları ve Aksaray Belediyesi yazısı)

references/kavsak_merkez_3.jpg (Merkez ada yakın görünüm)

references/selcuklu_kemer_park.jpg (Selçuklu taş kemeri ve park)

references/altgecit_rampa_ust.jpg (Altgeçide üstten bakan korkuluklu görsel)

references/altgecit_rampa_ici_1.jpg (Altgeçit rampası ve turuncu-sarı apartmanlar)

references/altgecit_rampa_ici_2.jpg (Altgeçit duvarları ve Aksaray Belediyesi arması)

references/altgecit_tunel_ici.jpg (Nervürlü beyaz kirişli tünel içi)

Prompt 1.1: Proje İskeleti ve Akıcı FPS Kontrolcüsü

Antigravity sohbet ekranını aç, varsa Planning Mode (Planlama Modu) açık olsun ve aşağıdaki metni aynen kopyalayıp gönder:

Bu projede "Aksaray 2053: Son Karakol" adlı tarayıcı tabanlı 3D FPS zombi savunma oyununu geliştiriyoruz. Önce proje klasöründeki `aksaray_2053_oyun_plani.md` dosyasını oku.

Görsel tarzımız: Stilize / Düşük-Orta Poligon Gerçekçilik (yüksek FPS, temiz mimari formlar, atmosferik ışık ve sis).

FAZ 1 - ADIM 1 olarak bana şimdilik sadece çalışan temel proje iskeletini ve FPS kontrolcüsünü kur:
1. Vite + Three.js (vanilla JavaScript veya TypeScript) ile temiz, modüler bir proje yapısı oluştur (`src/world`, `src/player`, `src/ui` klasörleri gibi).
2. Basit bir test zemini ve gökyüzü üzerinde kusursuz çalışan First-Person (FPS) kontrolcü yap:
   - Ekrana tıklayınca fareyi kilitle (Pointer Lock API), ESC ile serbest bırak.
   - W, A, S, D ile hareket; Shift ile koşma; Ctrl veya C ile çömelme (kamera yüksekliği yumuşakça alçalsın); Space ile zıplama; yerçekimi olsun.
   - T tuşuyla açılıp kapanan bir taktik fener (SpotLight) ekle.
3. Ekranda sade, askeri tarzda bir geçici HUD olsun: ortada nişangâh (crosshair), sol üstte FPS sayacı ve anlık oyuncu koordinatları (X, Y, Z), sağ altta kısa tuş rehberi.

Kodlamaya başlamadan önce kısaca yapacağın dosya yapısını plan olarak sun, onayımdan sonra oluştur ve geliştirme sunucusunu başlat.


Test Kontrolü (Prompt 1.2'ye geçmeden önce):

Oyun tarayıcıda açılıyor mu?

Tıklayınca etrafa bakabiliyor, WASD, Shift, C, Space ve T (fener) tuşlarını sorunsuz kullanabiliyor musun?

Her şey tamamsa Antigravity'ye "Harika çalışıyor, bunu Git'e commit et (Faz 1.1)" de ve sonraki adıma geç.

Prompt 1.2: Gerçek Ölçekli Aksaray Kavşağı, Atatürk Blv. Altgeçidi ve Çevre Binalar (Greybox)

Şimdi FAZ 1 - ADIM 2'ye geçiyoruz: Test zeminini kaldırıp yerine gerçek "Aksaray Atatürk Bulvarı & Bediüzzaman Caddesi Kavşağı"nın birebir oranlı, stilize düşük-orta poligon 3D gri kutu (greybox) haritasını inşa edeceğiz.

Lütfen `references/` klasöründeki uydu haritasına ve tüm Street View fotoğraflarına bakarak şu yapıları gerçek oranlarda ve temiz geometrilerle oluştur (`src/world/` altında modüler dosyalar hâlinde):

1. YOL AĞI VE YÜKSEKLİK SİSTEMİ:
   - Zemin kat (Y = 0): Kavşak asfaltı ve Bediüzzaman Caddesi (Kuzeybatı-Güneydoğu ekseni).
   - Atatürk Bulvarı Altgeçidi (Güneybatı-Kuzeydoğu ekseni): Kavşağın tam altından geçen, Y = 0'dan Y = -5.5 metreye yumuşak rampalarla inen 2+2 şeritli geniş altgeçit.
   - Altgeçit üst kenarlarında sarı direkli beyaz boru korkuluklar, tünel içinde iki yolu ayıran sarı direkli orta refüj, yanlarda dikey dokulu istinat duvarları ve tünel tavanında fotoğraflardaki gibi art arda dizilmiş geniş beyaz nervürlü beton kirişler + aralıklı tünel ışıkları olsun.
   - Oyuncu hem üst kavşakta yürüyebilmeli hem de rampalardan altgeçit tüneline kesintisiz inip tünelin içinden karşı tarafa geçebilmeli.

2. ÇEVREDEKİ İKONİK NİRENGİ NOKTALARI (STİLİZE DÜŞÜK POLİGON BLOKLAR):
   - Güneydoğu: 9-10 katlı mavi-turkuaz cam görünümlü silindirik yüksek kule ve bitişiğindeki ticari bina.
   - Güney/Güneybatı: Sarı-bej renkli anıtsal Selçuklu Taç Kapısı (taş kemer) ve arkasında basit ağaçların olduğu park alanı.
   - Kuzey/Kuzeydoğu: Koyu gri cam balkonlu modern bina, yanında kırmızı tuğla rengi bina ve kuzeydoğu rampası üstünde turuncu-sarı-beyaz apartman blokları (`756. Sk.` ve `758. Sk.` ara sokak boşlukları açık bırakılsın).
   - Kuzeybatı (Bediüzzaman Cd.): 2 katlı beyaz cepheli sıra dükkanlar ve caddenin üstünden geçen asılı kırmızı bayrak ipleri.

3. MERKEZ ADA (ŞİMDİLİK BOŞ PLATFORM):
   - Kavşağın tam ortasındaki (0, 0, 0) yuvarlak/kavisli kaldırım adasını ve etrafındaki birkaç kavisli yıldızlı sokak lambasını yerleştir (karakol binasını bir sonraki adımda bu adanın üstüne kuracağız).

4. ATMOSFER:
   - Hafif puslu 2053 gün batımı/kapalı gökyüzü, mesafeli sis (fog) ve yumuşak gölgeler ekle.

Önce planını kısaca paylaş, onayım sonrası haritayı oluştur.


Test Kontrolü (Prompt 1.3'e geçmeden önce):

Kavşağın ortasından bakınca Silindirik Kule, Selçuklu Kemeri ve altgeçit rampaları doğru yönlerde görünüyor mu?

Rampadan aşağı yürüyüp nervürlü tavanlı altgeçit tünelinin içinden geçebiliyor musun? (T ile feneri açıp tünel atmosferini kontrol et!)

Beğenmediğin bir bina boyutu veya rampa eğimi varsa doğrudan Antigravity'ye "Silindirik kuleyi biraz daha yükselt" veya "Altgeçit rampası biraz dik olmuş, daha yumuşak yap" diye söyle. Tamam olunca commit al.

Prompt 1.3: Merkez Ada Karakolu ve Gizli Altgeçit Bakım Bölmesi

Harita harika oldu! Şimdi FAZ 1 - ADIM 3: Kavşağın tam ortasındaki yuvarlak adaya (0, 0, 0) Uzman Çavuş Karakolunu ve doğrudan altgeçit tüneline inen gizli bakım bölmesini inşa edeceğiz.

Lütfen şu detayları eksiksiz yap:

1. KARAKOL BİNASI (2 KATLI ASKERİ İLERİ KARAKOL):
   - Zemin Kat: Beton duvarlı, etrafı askeri kum/HESCO bariyerleriyle çevrili komuta odası. 2 adet geniş giriş kapısı açıklığı ve 4 yöne bakan ateş mazgalları/pencereleri olsun (ileride barikat kuracağız).
   - Mevcut Anıt Entegrasyonu: Merkez adadaki 3 kollu ay-yıldızlı anıtın stilize hâli karakolun hemen önünde veya çatısına entegre şekilde korunsun.
   - Üst Kat / Çatı Mevziisi: Karakol içinden sağlam bir merdivenle çıkılan, etrafı bel hizasında kum torbalarıyla çevrili 360 derece görüşlü savunma çatısı. Çatıda bir Türk bayrağı direği olsun.

2. GİZLİ ALTGEÇİT BAKIM BÖLMESİ (KARAKOL ↔ TÜNEL BAĞLANTISI):
   - Karakolun zemin katının içinde, yerde belirgin sarı-siyah şeritli ağır bir çelik bakım kapağı (hatch) olsun.
   - Kapağa bakınca ekranda "[F] Bakım Kapağını Aç / Kapat" yazısı çıksın ve F tuşuna basınca kapak animasyonla açılsın/kapansın.
   - Kapak açıldığında aşağıya doğru inen bir bakım şaftı/merdiveni görünsün ve bu şaft tam alttaki Atatürk Bulvarı altgeçit tünelinin kenarındaki korumalı bir servis kapısına / nişine açılsın.
   - Oyuncu bu merdivenden (veya kompakt sarmal/dik merdivenden) hem karakoldan altgeçit tüneline rahatça inebilsin hem de tünelden tekrar karakolun içine çıkabilsin.

3. ÇARPIŞMA FİZİĞİ (COLLISION):
   - Oyuncu hiçbir karakol duvarından, kum torbasından, altgeçit istinat duvarından veya çevre binasından içinden geçemesin.
   - Zemin, rampalar, çatı merdiveni ve gizli bakım bölmesi geçişleri takılmadan akıcı çalışsın.

Planını sun, onaylayınca geliştirmeye başla.


Prompt 1.4: Faz 1 Son Cilası ve Performans Kontrolü

Faz 1'i tamamlamak için son bir kontrol ve iyileştirme yapalım:
1. Haritada oyuncunun dışarı düşebileceği veya sıkışabileceği herhangi bir çarpışma boşluğu (gap) var mı kontrol et ve harita sınırlarını (4 caddenin uzak uçlarını) yol barikatları/enkaz araçlarla doğal şekilde kapat.
2. Tünel içindeki nervürlü kirişlerin ve LED ışıkların yarattığı atmosferi hafifçe iyileştir (birkaç lamba hafifçe titreyerek yanıp sönsün).
3. Performansın tarayıcıda 60 FPS sabit kaldığından emin ol.
4. Tüm kodu temizle ve Git commit hazırlığı yap (Faz 1 Tamamlandı).


Vibe Coding Hata Çözme İpuçları (Kod Bilmeden Sorun Giderme)

Faz 1 boyunca tarayıcıda bir şey tuhaf görünürse hiç panik yapma; Antigravity'ye tıpkı bir takım arkadaşına anlatır gibi yaz:

Zeminden aşağı düşersen: "Oyuncu altgeçit rampasında yürürken zeminin altına düşüyor. Çarpışma yüksekliği hesaplamasını kontrol edip düzelt."

Merdivenden çıkamıyorsan: "Karakolun çatı merdiveninde veya gizli altgeçit bölmesi merdiveninde karakter takılıyor. Merdiven çıkış mekaniğini daha akıcı ve kolay hâle getir."

Harita çok karanlık veya çok parlaksa: "Tünel içi çok karanlık, hiçbir şey görünmüyor; hafif ortam ışığı ekle ama fenerin hâlâ anlamlı olacağı gerilimli bir denge kur."

Antigravity hata verirse: Tarayıcıdaki veya terminaldeki kırmızı hata yazısını kopyalayıp doğrudan "Şu hatayı aldım, inceleyip düzelt:" diyerek yapıştır.

Faz 1 Bittiğinde Ne Yapacağız?

Kavşakta yürüyüp çatıya çıkabildiğin ve gizli bölmeden Atatürk Bulvarı altgeçidine inebildiğin an bana geri dön (hatta 1–2 ekran görüntüsü at!). Birlikte Faz 2 (MPT-76 Silah Mekaniği & Zombi Dalgaları) prompt paketini hazırlayacağız.