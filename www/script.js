// Yeni ve temiz hamburger menü sistemi
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM yüklendi, yeni hamburger menü başlatılıyor...');
    
    // DOM elementlerini bul
    const menuBtn = document.getElementById('menuBtn');
    const dropdownMenu = document.getElementById('dropdownMenu');
    
    console.log('Menu button bulundu:', menuBtn);
    console.log('Dropdown menu bulundu:', dropdownMenu);
    
    // Elementler bulunamadıysa hata ver
    if (!menuBtn) {
        console.error('Menu button bulunamadı!');
        return;
    }
    
    if (!dropdownMenu) {
        console.error('Dropdown menu bulunamadı!');
        return;
    }
    
    // Menü durumu
    let isMenuOpen = false;
    
    // Hamburger butonuna tıklama olayı
    menuBtn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Hamburger butonuna tıklandı!');
        
        // Menü durumunu değiştir
        isMenuOpen = !isMenuOpen;
        
        if (isMenuOpen) {
            // Menüyü aç
            dropdownMenu.classList.add('active');
            console.log('Dropdown açıldı');
            
            // Buton animasyonu
            menuBtn.style.transform = 'rotate(90deg)';
        } else {
            // Menüyü kapat
            dropdownMenu.classList.remove('active');
            console.log('Dropdown kapatıldı');
            
            // Buton animasyonu
            menuBtn.style.transform = 'rotate(0deg)';
        }
    });
    
    // Dropdown dışına tıklayınca kapat
    document.addEventListener('click', function(e) {
        if (isMenuOpen && !menuBtn.contains(e.target) && !dropdownMenu.contains(e.target)) {
            dropdownMenu.classList.remove('active');
            isMenuOpen = false;
            menuBtn.style.transform = 'rotate(0deg)';
            console.log('Dropdown dışına tıklandı, kapatıldı');
        }
    });
    
    // ESC tuşuna basınca kapat
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && isMenuOpen) {
            dropdownMenu.classList.remove('active');
            isMenuOpen = false;
            menuBtn.style.transform = 'rotate(0deg)';
            console.log('ESC tuşuna basıldı, dropdown kapatıldı');
        }
    });
    
    // Dropdown öğelerine tıklama
    const dropdownItems = dropdownMenu.querySelectorAll('.dropdown-item');
    dropdownItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.stopPropagation();
            
            const text = this.querySelector('span').textContent;
            console.log('Dropdown öğesi tıklandı:', text);
            
            // Toast mesajı göster
            showToast(`${text} seçildi`);
            
            // Dropdown'u kapat
            dropdownMenu.classList.remove('active');
            isMenuOpen = false;
            menuBtn.style.transform = 'rotate(0deg)';
        });
    });
    
    console.log('Yeni hamburger menü sistemi başlatıldı!');
});

// Arama ve Araç Çağırma Sistemi
document.addEventListener('DOMContentLoaded', function() {
    console.log('Arama ve araç çağırma sistemi başlatılıyor...');
    
    // DOM elementleri
    const searchInput = document.getElementById('searchInput');
    const searchSuggestions = document.getElementById('searchSuggestions');
    const callVehicleBtn = document.getElementById('callVehicleBtn');
    const vehicleModal = document.getElementById('vehicleModal');
    const modalClose = document.getElementById('modalClose');
    const cancelBtn = document.getElementById('cancelBtn');
    const confirmBtn = document.getElementById('confirmBtn');
    const vehicleOptions = document.querySelectorAll('.vehicle-option');
    
    // Seçili araç
    let selectedVehicle = null;
    
    // Genişletilmiş adres veritabanı
    const addresses = [
        // Antalya Plajları
        { title: 'Konyaaltı Plajı', subtitle: 'Antalya, Türkiye', lat: 36.8969, lng: 30.7133, category: 'plaj' },
        { title: 'Lara Plajı', subtitle: 'Antalya, Türkiye', lat: 36.8519, lng: 30.6375, category: 'plaj' },
        { title: 'Kleopatra Plajı', subtitle: 'Alanya, Antalya', lat: 36.5441, lng: 31.9997, category: 'plaj' },
        { title: 'Kaputaş Plajı', subtitle: 'Kaş, Antalya', lat: 36.2500, lng: 29.3500, category: 'plaj' },
        
        // Antalya İlçeleri
        { title: 'Muratpaşa', subtitle: 'Antalya, Türkiye', lat: 36.8841, lng: 30.7056, category: 'ilçe' },
        { title: 'Kepez', subtitle: 'Antalya, Türkiye', lat: 36.9000, lng: 30.7000, category: 'ilçe' },
        { title: 'Döşemealtı', subtitle: 'Antalya, Türkiye', lat: 36.8500, lng: 30.6500, category: 'ilçe' },
        { title: 'Aksu', subtitle: 'Antalya, Türkiye', lat: 36.9500, lng: 30.8500, category: 'ilçe' },
        { title: 'Kemer', subtitle: 'Antalya, Türkiye', lat: 36.5971, lng: 30.5604, category: 'ilçe' },
        { title: 'Alanya', subtitle: 'Antalya, Türkiye', lat: 36.5441, lng: 31.9997, category: 'ilçe' },
        { title: 'Manavgat', subtitle: 'Antalya, Türkiye', lat: 36.7867, lng: 31.4433, category: 'ilçe' },
        { title: 'Serik', subtitle: 'Antalya, Türkiye', lat: 36.9167, lng: 31.1000, category: 'ilçe' },
        { title: 'Kaş', subtitle: 'Antalya, Türkiye', lat: 36.2000, lng: 29.6333, category: 'ilçe' },
        { title: 'Finike', subtitle: 'Antalya, Türkiye', lat: 36.3000, lng: 30.1500, category: 'ilçe' },
        
        // Alışveriş Merkezleri
        { title: 'TerraCity AVM', subtitle: 'Muratpaşa, Antalya', lat: 36.8841, lng: 30.7056, category: 'avm' },
        { title: 'MarkAntalya AVM', subtitle: 'Muratpaşa, Antalya', lat: 36.8841, lng: 30.7056, category: 'avm' },
        { title: 'Antalya AVM', subtitle: 'Kepez, Antalya', lat: 36.9000, lng: 30.7000, category: 'avm' },
        { title: 'Mall of Antalya', subtitle: 'Döşemealtı, Antalya', lat: 36.8500, lng: 30.6500, category: 'avm' },
        
        // Hastaneler
        { title: 'Antalya Eğitim ve Araştırma Hastanesi', subtitle: 'Muratpaşa, Antalya', lat: 36.8841, lng: 30.7056, category: 'hastane' },
        { title: 'Akdeniz Üniversitesi Hastanesi', subtitle: 'Kepez, Antalya', lat: 36.9000, lng: 30.7000, category: 'hastane' },
        { title: 'Antalya Anadolu Hastanesi', subtitle: 'Muratpaşa, Antalya', lat: 36.8841, lng: 30.7056, category: 'hastane' },
        
        // Üniversiteler
        { title: 'Akdeniz Üniversitesi', subtitle: 'Kepez, Antalya', lat: 36.9000, lng: 30.7000, category: 'üniversite' },
        { title: 'Antalya Bilim Üniversitesi', subtitle: 'Döşemealtı, Antalya', lat: 36.8500, lng: 30.6500, category: 'üniversite' },
        
        // Oteller
        { title: 'Calista Luxury Resort', subtitle: 'Belek, Antalya', lat: 36.8500, lng: 30.6500, category: 'otel' },
        { title: 'Rixos Downtown Antalya', subtitle: 'Muratpaşa, Antalya', lat: 36.8841, lng: 30.7056, category: 'otel' },
        { title: 'Mardan Palace', subtitle: 'Lara, Antalya', lat: 36.8519, lng: 30.6375, category: 'otel' },
        
        // Restoranlar
        { title: 'Vanilla Restaurant', subtitle: 'Kaleiçi, Antalya', lat: 36.8841, lng: 30.7056, category: 'restoran' },
        { title: 'Pasa Bey Kebap', subtitle: 'Muratpaşa, Antalya', lat: 36.8841, lng: 30.7056, category: 'restoran' },
        { title: 'Kaleiçi Meyhanesi', subtitle: 'Kaleiçi, Antalya', lat: 36.8841, lng: 30.7056, category: 'restoran' },
        
        // Havaalanı
        { title: 'Antalya Havalimanı', subtitle: 'Aksu, Antalya', lat: 36.9500, lng: 30.8500, category: 'havaalanı' },
        
        // Otogar
        { title: 'Antalya Otogarı', subtitle: 'Muratpaşa, Antalya', lat: 36.8841, lng: 30.7056, category: 'otogar' }
    ];
    
    // Gelişmiş arama fonksiyonu - OpenStreetMap Nominatim API ile
    async function searchAddresses(query) {
        if (!query.trim() || query.length < 3) {
            return [];
        }
        
        try {
            // OpenStreetMap Nominatim API'si
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=tr&limit=10&addressdetails=1&viewbox=30.0,37.0,32.0,36.0&bounded=1`
            );
            
            if (!response.ok) {
                throw new Error('API yanıt vermedi');
            }
            
            const data = await response.json();
            
            // Sonuçları işle ve kategorilere ayır
            const processedResults = data.map(item => {
                const address = item.address || {};
                
                // Kategori belirleme
                let category = 'genel';
                let icon = 'fas fa-map-marker-alt';
                
                if (address.shop) {
                    category = 'mağaza';
                    icon = 'fas fa-shopping-bag';
                } else if (address.restaurant || address.cafe) {
                    category = 'restoran';
                    icon = 'fas fa-utensils';
                } else if (address.hotel || address.hostel) {
                    category = 'otel';
                    icon = 'fas fa-bed';
                } else if (address.hospital || address.clinic) {
                    category = 'hastane';
                    icon = 'fas fa-hospital';
                } else if (address.school || address.university) {
                    category = 'eğitim';
                    icon = 'fas fa-graduation-cap';
                } else if (address.bus_station || address.railway) {
                    category = 'ulaşım';
                    icon = 'fas fa-bus';
                } else if (address.amenity === 'beach') {
                    category = 'plaj';
                    icon = 'fas fa-umbrella-beach';
                }
                
                // Adres başlığını oluştur
                let title = item.display_name.split(',')[0];
                if (title.length > 50) {
                    title = title.substring(0, 50) + '...';
                }
                
                // Alt başlık oluştur
                let subtitle = '';
                if (address.city || address.town) {
                    subtitle = address.city || address.town;
                } else if (address.county) {
                    subtitle = address.county;
                } else if (address.state) {
                    subtitle = address.state;
                }
                
                return {
                    title: title,
                    subtitle: subtitle,
                    lat: parseFloat(item.lat),
                    lng: parseFloat(item.lon),
                    category: category,
                    icon: icon,
                    fullAddress: item.display_name,
                    osmId: item.place_id
                };
            });
            
            // Kategorilere göre sırala
            const categoryOrder = ['genel', 'mağaza', 'restoran', 'otel', 'hastane', 'eğitim', 'ulaşım', 'plaj'];
            processedResults.sort((a, b) => {
                const aIndex = categoryOrder.indexOf(a.category);
                const bIndex = categoryOrder.indexOf(b.category);
                return aIndex - bIndex;
            });
            
            return processedResults;
            
        } catch (error) {
            console.error('Adres arama hatası:', error);
            
            // Hata durumunda statik verileri kullan
            return searchStaticAddresses(query);
        }
    }
    
    // Statik adres arama (yedek)
    function searchStaticAddresses(query) {
        const searchTerm = query.toLowerCase();
        
        const staticAddresses = [
            { title: 'Konyaaltı Plajı', subtitle: 'Antalya', lat: 36.8841, lng: 30.7056, category: 'plaj', icon: 'fas fa-umbrella-beach' },
            { title: 'Lara Plajı', subtitle: 'Antalya', lat: 36.8519, lng: 30.6372, category: 'plaj', icon: 'fas fa-umbrella-beach' },
            { title: 'Antalya Havalimanı', subtitle: 'Antalya', lat: 36.8981, lng: 30.8003, category: 'ulaşım', icon: 'fas fa-plane' },
            { title: 'Antalya Otogarı', subtitle: 'Antalya', lat: 36.8841, lng: 30.7056, category: 'ulaşım', icon: 'fas fa-bus' },
            { title: 'Akdeniz Üniversitesi', subtitle: 'Antalya', lat: 36.8841, lng: 30.7056, category: 'eğitim', icon: 'fas fa-graduation-cap' },
            { title: 'Antalya Devlet Hastanesi', subtitle: 'Antalya', lat: 36.8841, lng: 30.7056, category: 'hastane', icon: 'fas fa-hospital' },
            { title: 'Mark Antalya AVM', subtitle: 'Antalya', lat: 36.8841, lng: 30.7056, category: 'mağaza', icon: 'fas fa-shopping-bag' },
            { title: 'TerraCity AVM', subtitle: 'Antalya', lat: 36.8841, lng: 30.7056, category: 'mağaza', icon: 'fas fa-shopping-bag' }
        ];
        
        return staticAddresses.filter(address => 
            address.title.toLowerCase().includes(searchTerm) ||
            address.subtitle.toLowerCase().includes(searchTerm) ||
            address.category.toLowerCase().includes(searchTerm)
        );
    }
    
    // Önerileri göster
    function showSuggestions(results) {
        searchSuggestions.innerHTML = '';
        
        if (results.length === 0) {
            searchSuggestions.innerHTML = `
                <div class="suggestion-item">
                    <i class="fas fa-search"></i>
                    <div class="suggestion-text">
                        <div class="suggestion-title">Sonuç bulunamadı</div>
                        <div class="suggestion-subtitle">Farklı bir arama yapmayı deneyin</div>
                    </div>
                </div>
            `;
        } else {
            // Kategorilere göre grupla
            const grouped = {};
            results.forEach(result => {
                if (!grouped[result.category]) {
                    grouped[result.category] = [];
                }
                grouped[result.category].push(result);
            });
            
            // Her kategori için başlık ve sonuçları göster
            Object.keys(grouped).forEach(category => {
                const categoryResults = grouped[category];
                
                // Kategori başlığı
                const categoryTitle = document.createElement('div');
                categoryTitle.className = 'category-title';
                categoryTitle.innerHTML = `
                    <i class="fas fa-tag"></i>
                    <span>${getCategoryName(category)}</span>
                `;
                searchSuggestions.appendChild(categoryTitle);
                
                // Kategori sonuçları
                categoryResults.forEach(result => {
                    const item = document.createElement('div');
                    item.className = 'suggestion-item';
                    item.innerHTML = `
                        <i class="${result.icon}"></i>
                        <div class="suggestion-text">
                            <div class="suggestion-title">${result.title}</div>
                            <div class="suggestion-subtitle">${result.subtitle}</div>
                        </div>
                    `;
                    
                    item.addEventListener('click', () => {
                        selectAddress(result);
                    });
                    
                    searchSuggestions.appendChild(item);
                });
            });
        }
        
        searchSuggestions.classList.add('active');
    }
    
    // Kategori adını Türkçe'ye çevir
    function getCategoryName(category) {
        const categoryNames = {
            'plaj': 'Plajlar',
            'ilçe': 'İlçeler',
            'avm': 'Alışveriş Merkezleri',
            'hastane': 'Hastaneler',
            'üniversite': 'Üniversiteler',
            'otel': 'Oteller',
            'restoran': 'Restoranlar',
            'havaalanı': 'Havaalanı',
            'otogar': 'Otogar'
        };
        
        return categoryNames[category] || category;
    }
    
    // Adres seç
    function selectAddress(address) {
        searchInput.value = address.title;
        searchSuggestions.classList.remove('active');
        
        // Seçilen adresi global olarak sakla
        window.selectedAddress = address;
        
        // Haritayı seçilen konuma taşı
        if (map && address.lat && address.lng) {
            map.setView([address.lat, address.lng], 16);
            
            // Eski marker'ı kaldır
            if (selectedMarker) {
                map.removeLayer(selectedMarker);
            }
            
            // Yeni marker ekle
            const markerIcon = L.divIcon({
                className: 'selected-location-icon',
                html: `<i class="${address.icon}"></i>`,
                iconSize: [40, 40],
                iconAnchor: [20, 20]
            });
            
            selectedMarker = L.marker([address.lat, address.lng], { icon: markerIcon }).addTo(map);
            
            // Popup içeriği
            const popupContent = `
                <div style="text-align: center; min-width: 200px;">
                    <div style="font-weight: bold; margin-bottom: 5px; color: #333;">
                        <i class="${address.icon}" style="margin-right: 5px;"></i>
                        ${address.title}
                    </div>
                    <div style="color: #666; font-size: 12px; margin-bottom: 10px;">
                        ${address.subtitle}
                    </div>
                    <div style="font-size: 11px; color: #999;">
                        ${address.fullAddress || ''}
                    </div>
                </div>
            `;
            
            selectedMarker.bindPopup(popupContent).openPopup();
            
            // Mesafe hesapla (kullanıcı konumu varsa)
            if (window.userPosition) {
                calculateDistance(window.userPosition, { lat: address.lat, lng: address.lng });
            }
        }
        
        showToast(`${address.title} seçildi`);
    }
    
    // Arama input event listener - Debounced async search
    let searchTimeout;
    searchInput.addEventListener('input', function() {
        const query = this.value;
        
        // Önceki timeout'u temizle
        clearTimeout(searchTimeout);
        
        // Loading göster
        if (query.length >= 3) {
            searchSuggestions.innerHTML = `
                <div class="suggestion-item">
                    <i class="fas fa-spinner fa-spin"></i>
                    <div class="suggestion-text">
                        <div class="suggestion-title">Aranıyor...</div>
                        <div class="suggestion-subtitle">${query}</div>
                    </div>
                </div>
            `;
            searchSuggestions.classList.add('active');
        } else {
            searchSuggestions.classList.remove('active');
            return;
        }
        
        // 500ms sonra arama yap (debounce)
        searchTimeout = setTimeout(async () => {
            try {
                const results = await searchAddresses(query);
                showSuggestions(results);
            } catch (error) {
                console.error('Arama hatası:', error);
                searchSuggestions.innerHTML = `
                    <div class="suggestion-item">
                        <i class="fas fa-exclamation-triangle"></i>
                        <div class="suggestion-text">
                            <div class="suggestion-title">Arama hatası</div>
                            <div class="suggestion-subtitle">Lütfen tekrar deneyin</div>
                        </div>
                    </div>
                `;
            }
        }, 500);
    });
    
    // Arama dışına tıklayınca önerileri kapat
    document.addEventListener('click', function(e) {
        if (!searchInput.contains(e.target) && !searchSuggestions.contains(e.target)) {
            searchSuggestions.classList.remove('active');
        }
    });
    
    // Araç çağırma butonu
    callVehicleBtn.addEventListener('click', function() {
        // Kullanıcı giriş kontrolü
        if (!window.currentUser) {
            showToast('Lütfen önce giriş yapın');
            openLoginModal();
            return;
        }
        
        vehicleModal.classList.add('active');
        selectedVehicle = null;
        updateConfirmButton();
    });
    
    // Modal kapatma
    function closeModal() {
        vehicleModal.classList.remove('active');
        selectedVehicle = null;
        vehicleOptions.forEach(option => option.classList.remove('selected'));
        updateConfirmButton(); // Buton durumunu sıfırla
    }
    
    modalClose.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    
    // Modal dışına tıklayınca kapat
    vehicleModal.addEventListener('click', function(e) {
        if (e.target === vehicleModal) {
            closeModal();
        }
    });
    
    // Araç seçimi
    vehicleOptions.forEach(option => {
        option.addEventListener('click', function() {
            vehicleOptions.forEach(opt => opt.classList.remove('selected'));
            this.classList.add('selected');
            selectedVehicle = this.dataset.vehicle;
            console.log('Seçilen araç:', selectedVehicle); // Debug için
            updateConfirmButton();
        });
    });
    
    // Onay butonunu güncelle
    function updateConfirmButton() {
        if (selectedVehicle && selectedVehicle.trim() !== '') {
            confirmBtn.disabled = false;
            confirmBtn.textContent = `${selectedVehicle.toUpperCase()} Çağır`;
        } else {
            confirmBtn.disabled = true;
            confirmBtn.textContent = 'Araç Çağır';
        }
    }
    
    // Araç çağırma onayı
    confirmBtn.addEventListener('click', async function() {
        if (!selectedVehicle) {
            showToast('Lütfen bir araç tipi seçin');
            return;
        }
        
        const vehicleNames = {
            kamyonet: 'Kamyonet',
            kamyon: 'Kamyon',
            tir: 'TIR'
        };
        
        const selectedVehicleName = vehicleNames[selectedVehicle];
        
        if (!selectedVehicleName) {
            showToast('Geçersiz araç tipi');
            return;
        }
        
        // Konum kontrolü
        if (!window.userPosition) {
            showToast('Konumunuz alınamadı. Lütfen konum iznini verin.');
            closeModal();
            return;
        }

        // Kullanıcı giriş kontrolü
        if (!window.currentUser) {
            showToast('Lütfen önce giriş yapın');
            closeModal();
            return;
        }
        
        try {
            // Loading durumu
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> İşleniyor...';
            
            // Trip verisi oluştur
            const tripData = {
                vehicleType: selectedVehicle,
                pickup: {
                    coordinates: [window.userPosition.lng, window.userPosition.lat],
                    address: searchInput.value || 'Seçilen konum',
                    instructions: '',
                    contactPhone: window.currentUser.phone
                },
                destination: {
                    coordinates: [window.userPosition.lng + 0.01, window.userPosition.lat + 0.01], // Simulated destination
                    address: 'Varış noktası',
                    instructions: '',
                    contactPhone: window.currentUser.phone
                },
                cargo: 'yük',
                weight: 100, // kg
                dimensions: {
                    length: 1,
                    width: 1,
                    height: 1
                },
                specialRequirements: []
            };

            // Backend'e trip oluştur
            const response = await api.createTrip(tripData);
            
            if (response.success) {
                showToast(`${selectedVehicleName} çağrıldı! Trip ID: ${response.data.trip._id}`);
                
                // Buton durumunu güncelle
                updateCallButton(selectedVehicleName);
                
                // Modal'ı kapat
                closeModal();
                
                // Trip ID'yi sakla
                window.currentTripId = response.data.trip._id;
                
                // Simüle edilmiş araç çağırma
                setTimeout(() => {
                    showToast('Sürücü bulundu! Tahmini varış süresi: 5-10 dakika');
                }, 2000);
                
                // Haritada araç simülasyonu
                simulateVehicleComing();
            } else {
                showToast('Araç çağırma başarısız: ' + response.message);
            }
            
        } catch (error) {
            console.error('Trip creation error:', error);
            showToast('Araç çağırma sırasında hata oluştu');
        } finally {
            // Loading durumunu sıfırla
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = 'Araç Çağır';
        }
    });
    
    // Araç geliş simülasyonu
    function simulateVehicleComing() {
        if (!window.userPosition || !map) return;
        
        // Rastgele yakın konum (gerçek uygulamada sürücü konumu olacak)
        const offset = 0.01; // Yaklaşık 1km
        const vehicleLat = window.userPosition.lat + (Math.random() - 0.5) * offset;
        const vehicleLng = window.userPosition.lng + (Math.random() - 0.5) * offset;
        
        // Araç ikonu
        const vehicleIcon = L.divIcon({
            className: 'vehicle-coming-icon',
            html: '<i class="fas fa-truck"></i>',
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        });
        
        // Araç marker'ı
        const vehicleMarker = L.marker([vehicleLat, vehicleLng], { icon: vehicleIcon }).addTo(map);
        vehicleMarker.bindPopup('<b>🚛 Araç Yolda</b><br>Sürücü yakında gelecek').openPopup();
        
        // 10 saniye sonra araç marker'ını kaldır
        setTimeout(() => {
            map.removeLayer(vehicleMarker);
        }, 10000);
    }
    
    // Buton durumunu güncelle
    function updateCallButton(vehicleType) {
        const callVehicleBtn = document.getElementById('callVehicleBtn');
        if (callVehicleBtn && vehicleType) {
            callVehicleBtn.innerHTML = `
                <i class="fas fa-truck"></i>
                ${vehicleType} Çağrıldı!
            `;
            callVehicleBtn.classList.add('called');
            callVehicleBtn.disabled = true;
            
            // 10 saniye sonra butonu sıfırla
            setTimeout(() => {
                if (callVehicleBtn) {
                    callVehicleBtn.innerHTML = `
                        <i class="fas fa-truck"></i>
                        Ticari Araç Çağır!
                    `;
                    callVehicleBtn.classList.remove('called');
                    callVehicleBtn.disabled = false;
                }
            }, 10000);
        }
    }
    
    console.log('Arama ve araç çağırma sistemi başlatıldı!');
});

// Login/Register Modal System
document.addEventListener('DOMContentLoaded', function() {
    console.log('Login/Register modal sistemi başlatılıyor...');
    
    // DOM elementleri
    const loginModal = document.getElementById('loginModal');
    const registerModal = document.getElementById('registerModal');
    const loginModalClose = document.getElementById('loginModalClose');
    const registerModalClose = document.getElementById('registerModalClose');
    const showRegister = document.getElementById('showRegister');
    const showLogin = document.getElementById('showLogin');
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    
    // Modal açma/kapama fonksiyonları
    function openLoginModal() {
        loginModal.classList.add('active');
    }
    
    function closeLoginModal() {
        loginModal.classList.remove('active');
    }
    
    function openRegisterModal() {
        registerModal.classList.add('active');
    }
    
    function closeRegisterModal() {
        registerModal.classList.remove('active');
    }
    
    // Event listeners
    loginModalClose.addEventListener('click', closeLoginModal);
    registerModalClose.addEventListener('click', closeRegisterModal);
    
    showRegister.addEventListener('click', function(e) {
        e.preventDefault();
        closeLoginModal();
        openRegisterModal();
    });
    
    showLogin.addEventListener('click', function(e) {
        e.preventDefault();
        closeRegisterModal();
        openLoginModal();
    });
    
    // Modal dışına tıklayınca kapat
    loginModal.addEventListener('click', function(e) {
        if (e.target === loginModal) {
            closeLoginModal();
        }
    });
    
    registerModal.addEventListener('click', function(e) {
        if (e.target === registerModal) {
            closeRegisterModal();
        }
    });
    
    // Login işlemi
    loginBtn.addEventListener('click', async function() {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        
        if (!email || !password) {
            showToast('Lütfen tüm alanları doldurun');
            return;
        }
        
        try {
            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Giriş yapılıyor...';
            
            const response = await api.login({ email, password });
            
            if (response.success) {
                window.currentUser = response.data.user;
                showToast(`Hoş geldiniz, ${response.data.user.name}!`);
                closeLoginModal();
                
                // Kullanıcı bilgilerini güncelle
                updateUserInterface();
            } else {
                showToast(response.message || 'Giriş başarısız');
            }
            
        } catch (error) {
            console.error('Login error:', error);
            showToast('Giriş sırasında hata oluştu');
        } finally {
            loginBtn.disabled = false;
            loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Giriş Yap';
        }
    });
    
    // Register işlemi
    registerBtn.addEventListener('click', async function() {
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const phone = document.getElementById('registerPhone').value;
        const password = document.getElementById('registerPassword').value;
        
        if (!name || !email || !phone || !password) {
            showToast('Lütfen tüm alanları doldurun');
            return;
        }
        
        if (password.length < 6) {
            showToast('Şifre en az 6 karakter olmalıdır');
            return;
        }
        
        try {
            registerBtn.disabled = true;
            registerBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Kayıt yapılıyor...';
            
            const response = await api.register({ name, email, phone, password });
            
            if (response.success) {
                window.currentUser = response.data.user;
                showToast(`Kayıt başarılı! Hoş geldiniz, ${response.data.user.name}!`);
                closeRegisterModal();
                
                // Kullanıcı bilgilerini güncelle
                updateUserInterface();
            } else {
                showToast(response.message || 'Kayıt başarısız');
            }
            
        } catch (error) {
            console.error('Register error:', error);
            showToast('Kayıt sırasında hata oluştu');
        } finally {
            registerBtn.disabled = false;
            registerBtn.innerHTML = '<i class="fas fa-user-plus"></i> Kayıt Ol';
        }
    });
    
    // Kullanıcı arayüzünü güncelle
    function updateUserInterface() {
        if (window.currentUser) {
            // Kullanıcı giriş yapmış durumda
            console.log('Kullanıcı giriş yaptı:', window.currentUser.name);
        } else {
            // Kullanıcı giriş yapmamış durumda
            console.log('Kullanıcı giriş yapmadı');
        }
    }
    
    // Global fonksiyonlar
    window.openLoginModal = openLoginModal;
    window.closeLoginModal = closeLoginModal;
    window.openRegisterModal = openRegisterModal;
    window.closeRegisterModal = closeRegisterModal;
    
    console.log('Login/Register modal sistemi başlatıldı!');
});

// Toast mesajı gösterme fonksiyonu
function showToast(message) {
    // Eski toast'u kaldır
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    // Yeni toast oluştur
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
        <div class="toast-content">
            <span>${message}</span>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Toast'u göster
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    // Toast'u gizle
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.remove();
            }
        }, 300);
    }, 3000);
}

// Global variables
let map;
let selectedMarker;

// Harita başlatma
document.addEventListener('DOMContentLoaded', function() {
    if (typeof L !== 'undefined') {
        console.log('Leaflet yüklendi, harita başlatılıyor...');
        
        // Harita oluştur
        map = L.map('map').setView([36.8969, 30.7133], 13);
        
        // Harita katmanı ekle
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);
        
        // Kullanıcının konumunu al
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                function(position) {
                    const userLat = position.coords.latitude;
                    const userLng = position.coords.longitude;
                    
                    // Kullanıcının konumuna git
                    map.setView([userLat, userLng], 15);
                    
                    // Özel kullanıcı ikonu oluştur
                    const userIcon = L.divIcon({
                        className: 'user-location-icon',
                        html: '<i class="fas fa-crosshairs"></i>',
                        iconSize: [40, 40],
                        iconAnchor: [20, 20]
                    });
                    
                    // Kullanıcı marker'ı ekle
                    const userMarker = L.marker([userLat, userLng], { icon: userIcon }).addTo(map);
                    userMarker.bindPopup('<b>📍 Konumunuz</b><br>Buradan araç çağırabilirsiniz').openPopup();
                    
                    // Global değişkene ata
                    window.userMarker = userMarker;
                    window.userPosition = { lat: userLat, lng: userLng };
                    
                    console.log('Kullanıcı konumu alındı:', userLat, userLng);
                    
                    // Konum başarı mesajı
                    showToast('Konumunuz başarıyla alındı!');
                },
                function(error) {
                    console.log('Konum alınamadı:', error.message);
                    showToast('Konum alınamadı. Lütfen konum iznini verin.');
                    // Varsayılan konumda kal
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                }
            );
        } else {
            showToast('Tarayıcınız konum desteği sağlamıyor');
        }
        
        console.log('Harita başlatıldı');
    } else {
        console.log('Leaflet yüklenmedi');
    }
});

// Konum merkezleme
function centerOnUser() {
    if (navigator.geolocation) {
        // Loading animasyonu
        const locationBtn = document.querySelector('.location-center-btn');
        if (locationBtn) {
            locationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            locationBtn.style.pointerEvents = 'none';
        }
        
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                if (map) {
                    map.setView([lat, lng], 15);
                    
                    // Eğer kullanıcı marker'ı yoksa oluştur
                    if (!window.userMarker) {
                        const userIcon = L.divIcon({
                            className: 'user-location-icon',
                            html: '<i class="fas fa-crosshairs"></i>',
                            iconSize: [40, 40],
                            iconAnchor: [20, 20]
                        });
                        
                        window.userMarker = L.marker([lat, lng], { icon: userIcon }).addTo(map);
                        window.userMarker.bindPopup('<b>📍 Konumunuz</b><br>Buradan araç çağırabilirsiniz').openPopup();
                    } else {
                        // Mevcut marker'ı güncelle
                        window.userMarker.setLatLng([lat, lng]);
                        window.userMarker.openPopup();
                    }
                    
                    window.userPosition = { lat, lng };
                    showToast('Konumunuz merkezlendi!');
                }
                
                // Buton animasyonunu sıfırla
                if (locationBtn) {
                    locationBtn.innerHTML = '<i class="fas fa-crosshairs"></i>';
                    locationBtn.style.pointerEvents = 'auto';
                }
            },
            function(error) {
                console.log('Konum alınamadı:', error);
                showToast('Konum alınamadı. Lütfen konum iznini verin.');
                
                // Buton animasyonunu sıfırla
                if (locationBtn) {
                    locationBtn.innerHTML = '<i class="fas fa-crosshairs"></i>';
                    locationBtn.style.pointerEvents = 'auto';
                }
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            }
        );
    } else {
        showToast('Tarayıcınız konum desteği sağlamıyor');
    }
}

// Mesafe hesaplama fonksiyonu
function calculateDistance(point1, point2) {
    const R = 6371; // Dünya'nın yarıçapı (km)
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLng = (point2.lng - point1.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    // Mesafe bilgisini göster
    showToast(`Mesafe: ${distance.toFixed(1)} km`);
    
    // Rota çiz (basit çizgi)
    drawRoute(point1, point2, distance);
    
    return distance;
}

// Rota çizme fonksiyonu
function drawRoute(start, end, distance) {
    // Eski rotayı kaldır
    if (window.routeLine) {
        map.removeLayer(window.routeLine);
    }
    
    // Basit çizgi rota
    const routeCoordinates = [
        [start.lat, start.lng],
        [end.lat, end.lng]
    ];
    
    window.routeLine = L.polyline(routeCoordinates, {
        color: '#007bff',
        weight: 4,
        opacity: 0.7,
        dashArray: '10, 5'
    }).addTo(map);
    
    // Mesafe etiketi
    const midPoint = [
        (start.lat + end.lat) / 2,
        (start.lng + end.lng) / 2
    ];
    
    if (window.distanceLabel) {
        map.removeLayer(window.distanceLabel);
    }
    
    window.distanceLabel = L.marker(midPoint, {
        icon: L.divIcon({
            className: 'distance-label',
            html: `<div style="background: white; padding: 5px 10px; border-radius: 15px; border: 2px solid #007bff; font-weight: bold; color: #007bff; font-size: 12px;">${distance.toFixed(1)} km</div>`,
            iconSize: [80, 30],
            iconAnchor: [40, 15]
        })
    }).addTo(map);
}

// Kategori adlarını getir
function getCategoryName(category) {
    const categoryNames = {
        'plaj': 'Plajlar',
        'ilçe': 'İlçeler',
        'avm': 'Alışveriş Merkezleri',
        'hastane': 'Hastaneler',
        'üniversite': 'Üniversiteler',
        'otel': 'Oteller',
        'restoran': 'Restoranlar',
        'havaalanı': 'Havaalanı',
        'otogar': 'Otogar'
    };
    
    return categoryNames[category] || category;
}

// Diğer butonlar için basit olaylar
document.addEventListener('DOMContentLoaded', function() {
    // Konum butonları
    const locationBtns = document.querySelectorAll('.location-btn');
    locationBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const text = this.textContent.trim();
            const searchInput = document.querySelector('.search-input');
            if (searchInput) {
                searchInput.value = text;
            }
            showToast(`${text} seçildi`);
        });
    });
    
    // Ana aksiyon butonu - Düzeltilmiş versiyon
    const actionBtn = document.querySelector('.primary-btn');
    if (actionBtn) {
        actionBtn.addEventListener('click', function() {
            // Kullanıcı giriş kontrolü
            if (!window.currentUser) {
                showToast('Lütfen önce giriş yapın');
                openLoginModal();
                return;
            }
            
            // Konum kontrolü
            if (!window.userPosition) {
                showToast('Konumunuz alınamadı. Lütfen konum iznini verin.');
                return;
            }
            
            showToast('Araç seçim ekranı açılıyor...');
            
            // Burada araç seçim modal'ı açılabilir
            // Şimdilik basit bir simülasyon
            setTimeout(() => {
                showToast('Lütfen araç tipini seçin');
            }, 1000);
        });
    }
    
    // Alt navigasyon
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            const text = this.querySelector('span').textContent;
            showToast(`${text} seçildi`);
        });
    });
}); 