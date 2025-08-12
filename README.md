# Taksi App - Ticari Araç Çağırma Uygulaması

Bu proje, ticari araç çağırma ve yük verme işlemleri için geliştirilmiş bir Progressive Web App (PWA) uygulamasıdır.

## 🚀 APK'ya Dönüştürme Yöntemleri

### Yöntem 1: PWA Builder (En Kolay) ⭐

1. **PWA Builder'a Git**: https://www.pwabuilder.com/
2. **URL Gir**: `http://localhost:8000` (uygulama çalışırken)
3. **Build My PWA** butonuna tıkla
4. **Android Package** seçeneğini seç
5. **Download** butonuna tıkla
6. APK dosyası indirilecek!

### Yöntem 2: Capacitor (Gelişmiş)

#### Gereksinimler:
- Node.js
- Java JDK 11+
- Android Studio
- Android SDK

#### Kurulum:
```bash
# Bağımlılıkları yükle
npm install

# Android platformunu ekle
npx cap add android

# Projeyi senkronize et
npx cap sync

# Android Studio'da aç
npx cap open android

# APK oluştur
npx cap build android
```

### Yöntem 3: Bubblewrap (Google)

```bash
# Bubblewrap kur
npm install -g @bubblewrap/cli

# Projeyi başlat
bubblewrap init --manifest https://your-domain.com/manifest.json

# APK oluştur
bubblewrap build
```

## 📱 Özellikler

### ✅ Mevcut Özellikler:
- 🗺️ Gerçek zamanlı harita entegrasyonu
- 🔍 OpenStreetMap API ile adres arama
- 🚛 Araç çağırma sistemi (Kamyonet, Kamyon, TIR)
- 👤 Kullanıcı kimlik doğrulama
- 📊 Trip geçmişi
- 🎁 Davet sistemi
- ❓ SSS bölümü
- ⚙️ Ayarlar paneli
- 📍 GPS konum takibi
- 🔔 Push bildirimleri (hazır)

### 🚀 Android'e Özel Avantajlar:
- Ana ekranda ikon
- Offline çalışma
- Native performans
- Kamera erişimi
- Dosya sistemi erişimi
- Bluetooth entegrasyonu

## 🛠️ Geliştirme

### Başlatma:
```bash
# Sunucuyu başlat
npm start

# Veya
python -m http.server 8000
```

### Backend:
```bash
cd backend
npm install
npm run dev
```

## 📁 Proje Yapısı

```
taksi-app/
├── index.html          # Ana sayfa
├── script.js           # JavaScript kodları
├── style.css           # CSS stilleri
├── api.js              # Backend API entegrasyonu
├── manifest.json       # PWA manifest
├── sw.js              # Service Worker
├── www/               # Android için web dosyaları
├── android/           # Android projesi
└── backend/           # Node.js backend
```

## 🔧 Konfigürasyon

### Capacitor Config:
```json
{
  "appId": "com.taksiapp.app",
  "appName": "Taksi App",
  "webDir": "www",
  "plugins": {
    "Geolocation": {
      "permissions": ["android.permission.ACCESS_COARSE_LOCATION"]
    }
  }
}
```

### PWA Manifest:
```json
{
  "name": "Taksi App - Ticari Araç Çağır",
  "short_name": "Taksi App",
  "display": "standalone",
  "theme_color": "#007bff"
}
```

## 📦 APK Oluşturma Adımları

### 1. PWA Builder ile (Önerilen):
1. Uygulamayı çalıştır: `npm start`
2. https://www.pwabuilder.com/ adresine git
3. URL'yi gir: `http://localhost:8000`
4. Build My PWA → Android Package → Download

### 2. Manuel APK:
1. Android Studio'yu yükle
2. Java JDK'yı yükle
3. `npx cap open android` komutunu çalıştır
4. Build → Build Bundle(s) / APK(s) → Build APK(s)

## 🎯 Sonraki Adımlar

### Kısa Vadeli:
- [ ] Push bildirimleri aktifleştir
- [ ] Offline cache iyileştir
- [ ] Kamera entegrasyonu ekle
- [ ] QR kod okuma özelliği

### Orta Vadeli:
- [ ] iOS uygulaması
- [ ] Sürücü uygulaması
- [ ] Admin paneli
- [ ] Ödeme sistemi

### Uzun Vadeli:
- [ ] AI destekli rota optimizasyonu
- [ ] Gerçek zamanlı takip
- [ ] Çoklu dil desteği
- [ ] Gelişmiş analitikler

## 📞 Destek

Herhangi bir sorun yaşarsanız:
- GitHub Issues açın
- Dokümantasyonu kontrol edin
- PWA Builder forumlarını ziyaret edin

## 📄 Lisans

MIT License - Detaylar için LICENSE dosyasına bakın.

---

**Not**: Bu proje PWA olarak tasarlanmıştır ve Android APK'ya kolayca dönüştürülebilir. En kolay yöntem PWA Builder kullanmaktır. 