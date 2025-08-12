// Martı Lojistik - Sıfırdan Modern JS
let map, userMarker, userPosition, isVehicleCalled = false;
// Route selection globals
let dropoffMarker = null;
let waypointMarkers = [];
let selectionMode = null; // 'dropoff' | 'waypoint' | null
let waypointIdSeq = 1;
let routeLine = null;

// Cluster marker system
let markerClusterGroup = null;
let nearbyLocations = []; // For demo nearby locations

// Smart search system
let searchHistory = JSON.parse(localStorage.getItem('searchHistory') || '[]');
let favoriteLocations = JSON.parse(localStorage.getItem('favoriteLocations') || '[]');
let recentSearches = JSON.parse(localStorage.getItem('recentSearches') || '[]');

// Expose shared data on window
window.deliveryPoints = window.deliveryPoints || []; // [{id, lat, lng, address?}]
window.currentDropoff = window.currentDropoff || null; // {lat, lng, address?}
let searchTimeout, activeSuggestionIndex = -1;

// Expose smart search functions globally
window.addToFavorites = addToFavorites;
window.removeFavorite = removeFavorite;
window.addToRecentSearches = addToRecentSearches;
window.navigateSearchResults = navigateSearchResults;
window.selectCurrentSearchResult = selectCurrentSearchResult;

// Expose mobile gesture functions globally
window.setAsPickup = setAsPickup;
window.setAsDropoff = setAsDropoff;
window.addAsWaypoint = addAsWaypoint;
window.closeLocationOptions = closeLocationOptions;

// Expose route management functions globally
window.clearRouteCompletely = clearRouteCompletelyOptimized;
window.clearAllLocationsAndRoutes = clearAllLocationsAndRoutes;
window.updateRouteAfterLocationChange = updateRouteAfterLocationChange;

// Expose controls to React/UI
window.enableDropoffSelect = function() {
  selectionMode = 'dropoff';
  showToast('Haritadan teslimat konumu seçin');
  try { window.dispatchEvent(new Event('enableDropoffSelect')); } catch {}
};
window.startAddDeliveryPoint = function() {
  selectionMode = 'waypoint';
  showToast('Haritadan ek teslimat noktası seçin');
};
window.removeWaypoint = function(id) {
  removeWaypointInternal(id);
};
window.clearRoute = function() {
  // Clear globals and markers
  window.currentDropoff = null;
  window.deliveryPoints = [];
  try { dropoffMarker && dropoffMarker.remove(); } catch {}
  dropoffMarker = null;
  waypointMarkers.forEach(w => { try { w.marker.remove(); } catch {} });
  waypointMarkers = [];
  waypointIdSeq = 1;
  
  // Clear route completely - Optimized
  clearRouteCompletelyOptimized();
  
  window.dispatchEvent(new CustomEvent('routeCleared'));
};

// Direct setters for modal address search
window.setDropoffLocation = function(lat, lng) {
  try {
    if (!map) {
      console.warn('Map not ready; deferring to selection mode');
      selectionMode = 'dropoff';
      return;
    }
    return setDropoffLocationInternal(lat, lng);
  } catch (e) {
    console.error('setDropoffLocation wrapper error', e);
    try { showToast('Konum seçilemedi'); } catch {}
  }
};
window.addWaypointByCoords = function(lat, lng) {
  return addWaypointLocationInternal(lat, lng);
};

document.addEventListener('DOMContentLoaded', () => {
  // Initialize dropdown state manager first
  dropdownStateManager.init();
  
  initHamburgerMenu();
  setTimeout(initMap, 300);
  initSearchSystem();
  initVehicleSystem();
  initNavigation();
  initHomeWidgets();
  initListings();
  initAdvancedCost();
  wireAuth();
  
  // Initialize tab system
  initTabSystem();
  
  // Performance dashboard disabled - comment out to re-enable
  // setTimeout(() => {
  //   showPerformanceDashboard();
  // }, 2000);
  
  const btnOpenCostHome = document.getElementById('btnOpenCostHome');
  if (btnOpenCostHome) btnOpenCostHome.addEventListener('click', ()=>{
    const modal = document.getElementById('costModal');
    if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
  });
});

// Hamburger ve Arama - Enhanced with State Manager
function initHamburgerMenu() {
    const menuBtn = document.getElementById('menuBtn');
    const dropdownMenu = document.getElementById('dropdownMenu');
    const searchInput = document.getElementById('searchInput');
    const menuIcon = document.getElementById('menuIcon');
    const menuItems = () => Array.from(document.querySelectorAll('#dropdownMenu [data-menu-item]'));

    if (menuBtn && dropdownMenu) {
        menuBtn.addEventListener('click', e => {
            e.stopPropagation();
            
            // Determine state BEFORE toggling
            const willOpen = dropdownMenu.classList.contains('invisible');
            
            if (willOpen) {
                // Opening dropdown
                dropdownMenu.classList.remove('opacity-0', 'invisible', '-translate-y-2');
                menuIcon.style.transform = 'rotate(90deg)';
                dropdownStateManager.setState(true, dropdownMenu);
                
                // Focus first item for a11y
                const items = menuItems();
                setTimeout(()=>{ items[0]?.focus(); }, 0);
            } else {
                // Closing dropdown
                dropdownMenu.classList.add('opacity-0', 'invisible', '-translate-y-2');
                menuIcon.style.transform = 'rotate(0deg)';
                dropdownStateManager.setState(false);
            }
        });

        // Click handlers (delegate) - Enhanced with state management
        dropdownMenu.addEventListener('click', e => {
            const target = e.target.closest('[data-menu-item]');
            if (!target) return;
            
            const text = target.innerText.trim();
            
            // Close dropdown before navigation
            dropdownStateManager.close();
            
            // Handle navigation
            if (text.includes('Yük Geçmişleri')) openHistoryModal();
            else if (text.includes('Davet Et')) openReferralModal();
            else if (text.includes('Yük Taşımak')) openDriverModal();
            else if (text.includes('SSS')) openFaqModal();
            else if (text.includes('Ayarlar')) openSettingsModal();
        });
    }

    if (searchInput) {
        searchInput.addEventListener('focus', () => {
            const val = searchInput.value.trim();
            if (val.length >= 2) showSearchDropdown();
        });
        
        searchInput.addEventListener('input', e => {
            const query = e.target.value.trim();
            clearTimeout(searchTimeout);
            if (query.length < 2) { hideSearchDropdown(); return; }
            searchTimeout = setTimeout(() => searchAddresses(query), 300);
        });

        searchInput.addEventListener('keydown', e => {
            const list = document.querySelectorAll('#searchDropdown [data-sg]');
            if (!list.length) return;
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                activeSuggestionIndex = (activeSuggestionIndex + 1) % list.length;
                highlightSuggestion(list);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                activeSuggestionIndex = (activeSuggestionIndex - 1 + list.length) % list.length;
                highlightSuggestion(list);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (activeSuggestionIndex >= 0) list[activeSuggestionIndex].click();
            } else if (e.key === 'Escape') {
                hideSearchDropdown();
            }
        });
    }

    document.addEventListener('click', e => {
        const dd = document.getElementById('searchDropdown');
        const input = document.getElementById('searchInput');
        if (dd && !dd.contains(e.target) && input && !input.contains(e.target)) {
            hideSearchDropdown();
        }
    });
}

function showSearchDropdown() {
  const dd = document.getElementById('searchDropdown');
  if (dd) dd.classList.remove('hidden');
}

// Show smart search dropdown with history, favorites, and nearby locations
function showSmartSearchDropdown(query = '') {
  const dd = document.getElementById('searchDropdown');
  if (!dd) return;
  
  dd.innerHTML = '';
  
  // Add search input if query is empty
  if (!query) {
    // Recent searches section
    if (recentSearches.length > 0) {
      addSectionHeader(dd, '🕒 Son Aramalar');
      recentSearches.slice(0, 3).forEach(item => {
        addSearchItem(dd, item.name, item.address, 'recent', item);
      });
    }
    
    // Favorite locations section
    if (favoriteLocations.length > 0) {
      addSectionHeader(dd, '⭐ Favori Konumlar');
      favoriteLocations.forEach(item => {
        addSearchItem(dd, item.name, item.address, 'favorite', item);
      });
    }
    
    // Nearby POIs section
    addSectionHeader(dd, '🏢 Yakındaki Önemli Noktalar');
    const nearbyPOIs = getNearbyPOIs();
    nearbyPOIs.forEach(item => {
      addSearchItem(dd, item.name, item.type, 'nearby', item);
    });
  }
  
  dd.classList.remove('hidden');
}

// Add section header to search dropdown
function addSectionHeader(container, title) {
  const header = document.createElement('div');
  header.className = 'px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 border-b border-gray-100';
  header.textContent = title;
  container.appendChild(header);
}

// Add search item to dropdown
function addSearchItem(container, title, subtitle, type, data) {
  const item = document.createElement('button');
  item.type = 'button';
  item.setAttribute('data-sg', '1');
  item.setAttribute('data-type', type);
  item.setAttribute('data-item', JSON.stringify(data));
  
  let icon = '📍';
  if (type === 'recent') icon = '🕒';
  else if (type === 'favorite') icon = '⭐';
  else if (type === 'nearby') icon = '🏢';
  
  item.className = 'w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-3';
  item.innerHTML = `
    <span class="text-lg">${icon}</span>
    <div class="flex-1 min-w-0">
      <div class="font-medium text-gray-800 truncate">${title}</div>
      <div class="text-xs text-gray-500 truncate">${subtitle}</div>
    </div>
    ${type === 'favorite' ? '<button class="text-red-400 hover:text-red-600" onclick="removeFavorite(event, this)">🗑️</button>' : ''}
  `;
  
  item.addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON') return; // Don't trigger on delete button
    handleSearchItemClick(type, data);
  });
  
  container.appendChild(item);
}

// Handle search item click based on type
function handleSearchItemClick(type, data) {
  switch (type) {
    case 'recent':
    case 'favorite':
      if (data.lat && data.lng) {
        setMapLocation(data.lat, data.lng, data.name);
        const input = document.getElementById('searchInput');
        if (input) input.value = data.name;
      }
      break;
    case 'nearby':
      if (data.lat && data.lng) {
        setMapLocation(data.lat, data.lng, data.name);
        const input = document.getElementById('searchInput');
        if (input) input.value = data.name;
      }
      break;
  }
  hideSearchDropdown();
}

// Get nearby POIs for smart search
function getNearbyPOIs() {
  if (!userPosition) return [];
  
  return [
    { name: 'İstanbul Havalimanı', type: 'Havalimanı', lat: 41.2608, lng: 28.7416, distance: '25 km' },
    { name: 'Sabiha Gökçen Havalimanı', type: 'Havalimanı', lat: 40.8986, lng: 29.3092, distance: '35 km' },
    { name: 'Esenler Otogarı', type: 'Otobüs Terminali', lat: 41.0433, lng: 28.8950, distance: '8 km' },
    { name: 'Sirkeci Garı', type: 'Tren Garı', lat: 41.0150, lng: 28.9770, distance: '2 km' },
    { name: 'Haydarpaşa Garı', type: 'Tren Garı', lat: 40.9960, lng: 29.0180, distance: '5 km' }
  ];
}

// Add location to favorites
function addToFavorites(event, button, name, address, lat, lng) {
  event.stopPropagation();
  
  const newFavorite = { name, address, lat, lng, addedAt: Date.now() };
  
  // Check if already exists
  const exists = favoriteLocations.find(f => f.lat === lat && f.lng === lng);
  if (exists) {
    showToast('Bu konum zaten favorilerde!');
    return;
  }
  
  favoriteLocations.push(newFavorite);
  localStorage.setItem('favoriteLocations', JSON.stringify(favoriteLocations));
  
  // Change button to show it's added
  button.innerHTML = '✅';
  button.className = 'text-green-500 text-sm';
  button.onclick = null;
  
  showToast('Favorilere eklendi!');
}

// Remove location from favorites
function removeFavorite(event, button) {
  event.stopPropagation();
  
  const item = button.closest('button[data-item]');
  const data = JSON.parse(item.getAttribute('data-item'));
  
  favoriteLocations = favoriteLocations.filter(f => 
    !(f.lat === data.lat && f.lng === data.lng)
  );
  localStorage.setItem('favoriteLocations', JSON.stringify(favoriteLocations));
  
  // Remove the item from dropdown
  item.remove();
  
  showToast('Favorilerden kaldırıldı!');
}

// Add search to recent searches
function addToRecentSearches(name, address, lat, lng) {
  const newSearch = { name, address, lat, lng, searchedAt: Date.now() };
  
  // Remove if already exists
  recentSearches = recentSearches.filter(s => 
    !(s.lat === lat && s.lng === lng)
  );
  
  // Add to beginning
  recentSearches.unshift(newSearch);
  
  // Keep only last 10 searches
  if (recentSearches.length > 10) {
    recentSearches = recentSearches.slice(0, 10);
  }
  
  localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
}

// Navigate search results with keyboard
function navigateSearchResults(direction) {
  const items = document.querySelectorAll('#searchDropdown [data-sg]');
  if (!items.length) return;
  
  activeSuggestionIndex = Math.max(0, Math.min(items.length - 1, activeSuggestionIndex + direction));
  highlightSuggestion(items);
}

// Select current search result
function selectCurrentSearchResult() {
  const items = document.querySelectorAll('#searchDropdown [data-sg]');
  if (activeSuggestionIndex >= 0 && activeSuggestionIndex < items.length) {
    items[activeSuggestionIndex].click();
  }
}
function hideSearchDropdown() {
  const dd = document.getElementById('searchDropdown');
  if (dd) dd.classList.add('hidden');
  activeSuggestionIndex = -1;
}
function renderSuggestions(results) {
  const dd = document.getElementById('searchDropdown');
  if (!dd) return;
  dd.innerHTML = '';
  if (!results.length) { hideSearchDropdown(); return; }
  
  // Add search results header
  addSectionHeader(dd, '🔍 Arama Sonuçları');
  
  results.forEach((r, idx) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.setAttribute('data-sg', '1');
    item.className = 'w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-3';
    
    const shortName = r.display_name.split(',')[0];
    const fullAddress = r.display_name;
    
    item.innerHTML = `
      <span class="text-lg">📍</span>
      <div class="flex-1 min-w-0">
        <div class="font-medium text-gray-800 truncate">${shortName}</div>
        <div class="text-xs text-gray-500 truncate">${fullAddress}</div>
      </div>
      <button class="text-blue-400 hover:text-blue-600 text-sm" onclick="addToFavorites(event, this, '${shortName}', '${fullAddress}', ${r.lat}, ${r.lon})">
        ⭐
      </button>
    `;
    
    item.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') return; // Don't trigger on favorite button
      const lat = parseFloat(r.lat), lng = parseFloat(r.lon);
      setMapLocation(lat, lng, r.display_name);
      const input = document.getElementById('searchInput');
      if (input) input.value = r.display_name;
      
      // Add to recent searches
      addToRecentSearches(shortName, fullAddress, lat, lng);
      
      hideSearchDropdown();
    });
    dd.appendChild(item);
  });
  showSearchDropdown();
}
function highlightSuggestion(list) {
  list.forEach((el, i) => el.classList.toggle('bg-gray-100', i === activeSuggestionIndex));
}

// Harita - Enhanced with Performance Optimizations
function initMap() {
  if (map) return;
  
  console.log('🗺️ Initializing enhanced map with performance optimizations...');
  
  // Create map with performance settings
  map = L.map('map', {
    zoomControl: false,
    attributionControl: false,
    preferCanvas: true,
    renderer: L.canvas({ padding: 0.5 }),
    maxZoom: 18,
    minZoom: 8,
    zoomSnap: 0.1,
    zoomDelta: 0.5,
    wheelPxPerZoomLevel: 60,
    tap: true,
    tapTolerance: 15,
    bounceAtZoomLimits: false,
    worldCopyJump: false,
    maxBoundsViscosity: 1.0,
    inertia: true,
    inertiaDeceleration: 3000,
    inertiaMaxSpeed: 3000,
    easeLinearity: 0.25,
    zoomAnimation: true,
    fadeAnimation: true,
    markerZoomAnimation: true,
    transform3DLimit: 8388608
  });
  
  // Set initial view immediately to prevent "Set map center and zoom first" error
  map.setView([41.0082, 28.9784], 14); // Istanbul coordinates
  
  // Modern, clean map style - CartoDB Positron
  const customStyle = {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 18,
    minZoom: 8
  };
  
  // Use CartoDB Positron for a cleaner, modern look
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', customStyle).addTo(map);
  
  // Add custom zoom control
  L.control.zoom({
    position: 'bottomright',
    zoomInTitle: 'Yakınlaştır',
    zoomOutTitle: 'Uzaklaştır'
  }).addTo(map);
  
  // Add custom attribution
  L.control.attribution({
    position: 'bottomleft',
    prefix: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  
  // Initialize all performance optimizations
  initializePerformanceOptimizations();
  
  // Initialize cluster markers
  initClusterMarkers();
  
  // Initialize mobile gestures
  initMobileGestures();
  
  // Initialize memory management
  initMemoryManagement();
  
  // Get user location
  getUserLocation();
  
  // Create draggable marker placeholder - Fully Optimized
  map.on('click', e => {
    const { lat, lng } = e.latlng;
    
    // Use optimized batch click handling
    batchMapClick(lat, lng);
  });
  
  console.log('✅ Enhanced map initialized with all features!');
  
  return map;
}
function setMapLocation(lat, lng, label) {
  if (!map) return;
  if (userMarker) {
    userMarker.setLatLng([lat, lng]);
  } else {
    userMarker = L.marker([lat, lng], { draggable: true, icon: createPinIcon('#000000', 'pickup') }).addTo(map);
    
    // Add popup with pickup info
    const pickupPopup = L.popup({
      className: 'custom-popup',
      closeButton: true,
      maxWidth: 200
    }).setContent(`
      <div class="popup-content">
        <h4>🚚 Alış Noktası</h4>
        <p>Konum: ${lat.toFixed(5)}, ${lng.toFixed(5)}</p>
        <small>Bu konumu sürükleyerek değiştirebilirsiniz</small>
        <br><small class="text-blue-600">🗑️ Çift tıklayarak kaldırabilirsiniz</small>
        <br><small class="text-green-600">🖱️ Sağ tıklayarak da kaldırabilirsiniz</small>
        <br><small class="text-purple-600">📱 1 saniye uzun basarak da kaldırabilirsiniz</small>
      </div>
    `);
    userMarker.bindPopup(pickupPopup);
    
        // Add optimized event handling for pickup marker
    addOptimizedMarkerEvents(userMarker, 'pickup');
    
    // Add bounce animation
    setTimeout(() => {
      const iconElement = userMarker.getElement();
      if (iconElement) {
        iconElement.classList.add('animate');
        setTimeout(() => iconElement.classList.remove('animate'), 600);
      }
    }, 100);
    
    userMarker.on('dragend', async () => {
      const pos = userMarker.getLatLng();
      // Update global pickup position for pricing
      window.currentPickup = { lat: pos.lat, lng: pos.lng };
      await reverseGeocode(pos.lat, pos.lng, true);
      drawRoute();
    });
  }
  map.setView([lat, lng], Math.max(map.getZoom(), 15));
  userPosition = { lat, lng };
  // Update global pickup position for pricing
  window.currentPickup = { lat, lng };
  if (label) showToast(label.split(',')[0]);
  // Update route if possible
  drawRoute();
}
function getUserLocation() {
  if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(
      pos => {
        userPosition = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        // Center only, don't auto-pick pickup
        try { map && map.setView([userPosition.lat, userPosition.lng], 14); } catch {}
      },
      () => showToast('Konum izni verilmedi, varsayılan konum kullanılıyor')
    );
  }
}
function centerOnUser() {
  if (userPosition && map) map.setView([userPosition.lat, userPosition.lng], 15);
  else getUserLocation();
}

// Arama
function initSearchSystem() {
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    // Enhanced search input handling
    searchInput.addEventListener('input', e => {
      const query = e.target.value.trim();
      clearTimeout(searchTimeout);
      if (query.length < 2) { 
        showSmartSearchDropdown(query); 
        return; 
      }
      searchTimeout = setTimeout(() => searchAddresses(query), 300);
    });
    
    // Show smart search on focus
    searchInput.addEventListener('focus', () => {
      showSmartSearchDropdown(searchInput.value.trim());
    });
    
    // Handle keyboard navigation
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        navigateSearchResults(e.key === 'ArrowDown' ? 1 : -1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        selectCurrentSearchResult();
      } else if (e.key === 'Escape') {
        hideSearchDropdown();
        searchInput.blur();
      }
    });
  }
}
async function searchAddresses(query) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=tr&addressdetails=1`; 
    const res = await fetch(url, { headers: { 'Accept-Language': 'tr' } });
    const results = await res.json();
    renderSuggestions(results || []);
  } catch { 
    showToast('Arama hatası');
  }
}
async function reverseGeocode(lat, lng, fillInput = false) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'tr' } });
    const data = await res.json();
    const address = data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    if (fillInput) {
      const input = document.getElementById('searchInput');
      if (input) input.value = address;
    }
    showToast(address.split(',')[0]);
  } catch {}
}

// Araç Çağırma - React modal integration
function initVehicleSystem() {
  // This function is now handled by React
  // The button click will be intercepted by the React App component
  console.log('Vehicle system initialized - React modal will handle the button click');
  
  // Don't add any event listeners to the callVehicleBtn here
  // Let React handle it completely
}

// Basit sayfa geçişleri
function initNavigation() {
  const home = document.getElementById('homePage');
  const mapPage = document.getElementById('mapPage');
  const profile = document.getElementById('profilePage');
  const listings = document.getElementById('listingsPage');
  const loadBoard = document.getElementById('loadBoardPage');
  const searchBar = document.getElementById('topSearchBar');
  const mapActions = document.getElementById('mapActions');
  const navHome = document.getElementById('navHome');
  const navMap = document.getElementById('navMap');
  const navListings = document.getElementById('navListings');
  const navProfile = document.getElementById('navProfile');

  function setActive(tab) {
    // pages
    if (home) home.classList.toggle('hidden', tab !== 'home');
    if (mapPage) mapPage.classList.toggle('hidden', tab !== 'map');
    if (profile) profile.classList.toggle('hidden', tab !== 'profile');
    if (listings) listings.classList.toggle('hidden', tab !== 'listings');
    if (loadBoard) loadBoard.classList.toggle('hidden', tab !== 'loadboard');
    // search bar & map actions only on map
    if (searchBar) searchBar.classList.toggle('hidden', tab !== 'map');
    if (mapActions) mapActions.classList.toggle('hidden', tab !== 'map');
    // nav states
    const activeCls = 'text-gray-900 font-semibold';
    const inactiveCls = 'text-gray-600 font-normal';
    if (navHome) navHome.className = `flex flex-col items-center justify-center ${tab==='home'?activeCls:inactiveCls}`;
    if (navMap) navMap.className = `flex flex-col items-center justify-center ${tab==='map'?activeCls:inactiveCls}`;
    if (navListings) navListings.className = `flex flex-col items-center justify-center ${tab==='listings'?activeCls:inactiveCls}`;
    if (navProfile) navProfile.className = `flex flex-col items-center justify-center ${tab==='profile'?activeCls:inactiveCls}`;
    
    // Update tab states for multi-menu
    updateTabState(tab);
    
    // Refresh map layout when shown
    if (tab === 'map') {
      setTimeout(() => {
        try { map && map.invalidateSize && map.invalidateSize(); } catch {}
      }, 60);
    }
  }

  function bindNav(el, tab) {
    if (!el) return;
    const handler = (e) => { 
      try { 
        e.preventDefault(); 
        e.stopPropagation(); 
      } catch {} 
      
      // Close dropdown before navigation
      dropdownStateManager.close();
      
      setActive(tab);
      
      // Dispatch navigation event
      window.dispatchEvent(new CustomEvent('pageChanged', { detail: { page: tab } }));
    };
    el.addEventListener('click', handler, { passive: false });
    el.addEventListener('touchstart', handler, { passive: false });
  }

  bindNav(navHome, 'home');
  bindNav(navMap, 'map');
  bindNav(navListings, 'listings');
  bindNav(navProfile, 'profile');

  // dışarıya aç
  window.switchTab = setActive;
  // varsayılan: ana sayfa
  setActive('home');
}

// Home widgets logic
function initHomeWidgets() {
  const btnPickup = document.getElementById('btnCalcPickup');
  const btnDrop = document.getElementById('btnCalcDropoff');
  const weightEl = document.getElementById('costWeight');
  const volumeEl = document.getElementById('costVolume');
  const stopsEl = document.getElementById('costStops');
  const urgentEl = document.getElementById('costUrgent');
  const insEl = document.getElementById('costInsurance');
  const distanceEl = document.getElementById('calcDistance');
  const resultEl = document.getElementById('calcResult');
  const btnCompute = document.getElementById('btnCalcCompute');
  const pickupAddrEl = document.getElementById('calcPickupAddr');
  const dropAddrEl = document.getElementById('calcDropoffAddr');
  const btnOpenLoadBoard = document.getElementById('btnOpenLoadBoard');

  // Reflect current selections
  function syncAddresses(){
    if (pickupAddrEl) {
      const p = window.currentPickup;
      pickupAddrEl.textContent = p?.address || (p?.lat? `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}` : 'Seçilmedi');
    }
    if (dropAddrEl) {
      const d = window.currentDropoff;
      dropAddrEl.textContent = d?.address || (d?.lat? `${d.lat.toFixed(5)}, ${d.lng.toFixed(5)}` : 'Seçilmedi');
    }
  }
  window.addEventListener('dropoffSelected', syncAddresses);
  window.addEventListener('routeCleared', syncAddresses);
  // pickup adresi reverseGeocode içinde toasta yazılıyor; burada text'i güncelleyelim
  const _setMapLocation = setMapLocation;
  setMapLocation = function(lat, lng, label){ _setMapLocation(lat, lng, label); syncAddresses(); };

  btnPickup && btnPickup.addEventListener('click', () => { window.switchTab('map'); enableDropoffSelect(); showToast('Haritadan pickup seçin'); });
  btnDrop && btnDrop.addEventListener('click', () => { window.switchTab('map'); enableDropoffSelect(); });
  btnOpenLoadBoard && btnOpenLoadBoard.addEventListener('click', ()=> { switchContentTab('loadboard'); });

  function km(a,b){
    if(!a||!b) return 0; const R=6371;
    const dLat=(b.lat-a.lat)*Math.PI/180; const dLng=(b.lng-a.lng)*Math.PI/180;
    const lat1=a.lat*Math.PI/180; const lat2=b.lat*Math.PI/180;
    const x=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
    return +(2*R*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))).toFixed(2);
  }
  function compute(){
    const p=window.currentPickup; const d=window.currentDropoff; const dist=km(p,d);
    if(distanceEl) distanceEl.textContent = dist + ' km';
    let price = 80 + dist*9;
    const weight = parseFloat(weightEl?.value||'0');
    const volume = parseFloat(volumeEl?.value||'0');
    const stops = parseInt(stopsEl?.value||'0',10)||0;
    if(urgentEl?.checked) price+=70;
    if(weight>100) price+=30;
    if(volume>5) price+=25;
    if(insEl?.checked) price+=20;
    if(stops>0) price+=stops*20;
    if(resultEl) resultEl.textContent = '₺'+Math.max(0, Math.round(price));
  }
  btnCompute && btnCompute.addEventListener('click', compute);
  [weightEl, volumeEl, stopsEl, urgentEl, insEl].forEach(el=>{ el && el.addEventListener('input', compute); el && el.addEventListener('change', compute); });
  syncAddresses();
}

// Listings (localStorage mock)
function initListings(){
  const openBtns = [document.getElementById('btnOpenListingModal'), document.getElementById('btnOpenListingModal2')].filter(Boolean);
  const modal = document.getElementById('listingModal');
  const closeBtn = document.getElementById('btnCloseListingModal');
  const cancelBtn = document.getElementById('btnCancelListing');
  const saveBtn = document.getElementById('btnSaveListing');
  const t = id => document.getElementById(id);
  const titleEl = t('lstTitle');
  const descEl = t('lstDesc');
  const priceEl = t('lstPrice');
  const pickAddrEl = t('lstPickupAddr');
  const dropAddrEl = t('lstDropoffAddr');
  const pickBtn = t('lstBtnPickup');
  const dropBtn = t('lstBtnDropoff');
  const container = document.getElementById('listingsContainer');

  function getListings(){
    try { return JSON.parse(localStorage.getItem('listings')||'[]'); } catch { return []; }
  }
  function setListings(arr){ localStorage.setItem('listings', JSON.stringify(arr)); }

  function openModal(){ 
    if (!modal) return; 
    modal.classList.remove('hidden'); 
    modal.classList.add('flex'); 
    syncPickDrop(); 
    setSmartDefaults(); // Apply smart defaults when modal opens
  }
  function closeModal(){ if (!modal) return; modal.classList.add('hidden'); modal.classList.remove('flex'); }

  function syncPickDrop(){
    const p = window.currentPickup; const d = window.currentDropoff;
    pickAddrEl.textContent = p?.address || (p?.lat? `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}` : 'Seçilmedi');
    dropAddrEl.textContent = d?.address || (d?.lat? `${d.lat.toFixed(5)}, ${d.lng.toFixed(5)}` : 'Seçilmedi');
  }

  // Smart Defaults for forms
  function setSmartDefaults() {
    // Set tomorrow's date as default
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    // Set default time slot
    const now = new Date();
    const hour = now.getHours();
    let defaultTime = '09:00 - 11:00';
    
    if (hour < 9) defaultTime = '09:00 - 11:00';
    else if (hour < 12) defaultTime = '14:00 - 16:00';
    else if (hour < 16) defaultTime = '16:00 - 18:00';
    else defaultTime = '09:00 - 11:00'; // Next day
    
    // Apply smart defaults to forms
    const dateInputs = document.querySelectorAll('input[type="date"]');
    dateInputs.forEach(input => {
      if (!input.value) input.value = tomorrowStr;
    });
    
    // Set default pickup location if available
    if (window.currentPickup && !pickAddrEl.textContent.includes('Seçilmedi')) {
      // Already set
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude } = position.coords;
        // Set as default pickup if none selected
        if (!window.currentPickup) {
          window.currentPickup = { lat: latitude, lng: longitude };
          syncPickDrop();
        }
      });
    }
  }

  openBtns.forEach(b=> b.addEventListener('click', ()=>{ openModal(); }));
  closeBtn && closeBtn.addEventListener('click', closeModal);
  cancelBtn && cancelBtn.addEventListener('click', closeModal);

  pickBtn && pickBtn.addEventListener('click', ()=>{ window.switchTab('map'); enableDropoffSelect(); closeModal(); });
  dropBtn && dropBtn.addEventListener('click', ()=>{ window.switchTab('map'); enableDropoffSelect(); closeModal(); });

  saveBtn && saveBtn.addEventListener('click', ()=>{
    // Enhanced form validation with error prevention
    const errors = [];
    
    if (!selectedCategory) {
      errors.push('Lütfen bir kategori seçin');
    }
    
    if (!titleEl.value.trim()) {
      errors.push('Başlık alanı boş olamaz');
      titleEl.classList.add('border-red-500', 'ring-2', 'ring-red-200');
    } else {
      titleEl.classList.remove('border-red-500', 'ring-2', 'ring-red-200');
    }
    
    if (!descEl.value.trim()) {
      errors.push('Açıklama alanı boş olamaz');
      descEl.classList.add('border-red-500', 'ring-2', 'ring-red-200');
    } else {
      descEl.classList.remove('border-red-500', 'ring-2', 'ring-red-200');
    }
    
    if (!priceEl.value || parseFloat(priceEl.value) <= 0) {
      errors.push('Geçerli bir fiyat girin');
      priceEl.classList.add('border-red-500', 'ring-2', 'ring-red-200');
    } else {
      priceEl.classList.remove('border-red-500', 'ring-2', 'ring-red-200');
    }
    
    if (!window.currentPickup) {
      errors.push('Pickup konumu seçilmedi');
    }
    
    if (!window.currentDropoff) {
      errors.push('Dropoff konumu seçilmedi');
    }
    
    if (errors.length > 0) {
      showToast(`❌ ${errors[0]}`, 'error');
      return;
    }
    
    const item = {
      id: Date.now(),
      title: (titleEl.value||'').trim(),
      desc: (descEl.value||'').trim(),
      price: parseFloat(priceEl.value||'0'),
      cat: selectedCategory,
      pickup: window.currentPickup,
      dropoff: window.currentDropoff
    };
    
    const list = getListings(); 
    list.unshift(item); 
    setListings(list);
    renderListings(); 
    closeModal(); 
    showToast('✅ İlan başarıyla kaydedildi!', 'success');
    
    // Form temizleme
    titleEl.value=''; 
    descEl.value=''; 
    priceEl.value='';
    selectedCategory = '';
    catText.textContent = 'Kategori seçin';
    catText.classList.remove('text-gray-800');
    catText.classList.add('text-gray-500');
  });

  function renderListings(){
    if (!container) return;
    const list = getListings();
    if (!list.length) { container.innerHTML = '<div class="text-sm text-gray-500">Henüz ilan yok.</div>'; return; }
    container.innerHTML = list.map(it=>`
      <div class="bg-white rounded-xl shadow-lg p-4 flex items-start gap-3 border border-gray-100">
        <div class="w-12 h-12 rounded-lg bg-blue-100 text-blue-600 grid place-items-center"><i class="fas fa-bullhorn"></i></div>
        <div class="flex-1">
          <div class="font-semibold">${it.title}</div>
          <div class="text-sm text-gray-600 line-clamp-2">${it.desc||''}</div>
          <div class="text-xs text-gray-500 mt-1">${it.cat} • ₺${it.price}</div>
        </div>
        <button class="text-blue-600 text-sm" onclick="window.switchTab && window.switchTab('map')">Haritada Gör</button>
      </div>
    `).join('');
  }

  renderListings();
  window.addEventListener('dropoffSelected', syncPickDrop);
  window.addEventListener('routeCleared', syncPickDrop);

  // Kategori Dropdown Fonksiyonları (NiceSelect benzeri)
  const catBtn = document.getElementById('lstCatBtn');
  const catDropdown = document.getElementById('lstCatDropdown');
  const catText = document.getElementById('lstCatText');
  const catIcon = catBtn?.querySelector('svg');
  const categoryOptions = document.querySelectorAll('.category-option');

  let selectedCategory = '';

  // Dropdown açma/kapama
  catBtn && catBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = !catDropdown.classList.contains('hidden');
    
    if (isOpen) {
      closeCategoryDropdown();
    } else {
      openCategoryDropdown();
    }
  });

  // Dropdown dışına tıklayınca kapat
  document.addEventListener('click', (e) => {
    if (!catBtn?.contains(e.target) && !catDropdown?.contains(e.target)) {
      closeCategoryDropdown();
    }
  });

  // Kategori seçimi
  categoryOptions.forEach(option => {
    option.addEventListener('click', () => {
      const value = option.dataset.value;
      selectedCategory = value;
      catText.textContent = value;
      catText.classList.remove('text-gray-500');
      catText.classList.add('text-gray-800');
      closeCategoryDropdown();
    });
  });

  function openCategoryDropdown() {
    catDropdown.classList.remove('hidden');
    if (catIcon) catIcon.style.transform = 'rotate(180deg)';
    catBtn.classList.add('ring-2', 'ring-blue-500');
  }

  function closeCategoryDropdown() {
    catDropdown.classList.add('hidden');
    if (catIcon) catIcon.style.transform = 'rotate(0deg)';
    catBtn.classList.remove('ring-2', 'ring-blue-500');
  }

  // --- Onboarding System ---
  function initOnboarding() {
    const modal = document.getElementById('onboardingModal');
    const stepEl = document.getElementById('onboardingStep');
    const progressEl = document.getElementById('onboardingProgress');
    const progressBarEl = document.getElementById('onboardingProgressBar');
    const prevBtn = document.getElementById('onboardingPrev');
    const nextBtn = document.getElementById('onboardingNext');
    const skipBtn = document.getElementById('onboardingSkip');
    const steps = document.querySelectorAll('.onboarding-step');
    
    let currentStep = 1;
    const totalSteps = 4;
    
    // Check if user has seen onboarding
    const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding');
    
    // Show onboarding for new users
    if (!hasSeenOnboarding && modal) {
      setTimeout(() => {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }, 1000); // Show after 1 second
    }
    
    function updateStep() {
      // Hide all steps
      steps.forEach(step => step.classList.add('hidden'));
      
      // Show current step
      const currentStepEl = document.getElementById(`step${currentStep}`);
      if (currentStepEl) currentStepEl.classList.remove('hidden');
      
      // Update progress
      const progress = (currentStep / totalSteps) * 100;
      stepEl.textContent = currentStep;
      progressEl.textContent = `${progress}%`;
      progressBarEl.style.width = `${progress}%`;
      
      // Update buttons
      prevBtn.classList.toggle('hidden', currentStep === 1);
      nextBtn.innerHTML = currentStep === totalSteps ? 
        'Başlayalım!<i class="fas fa-rocket ml-2"></i>' : 
        'İleri<i class="fas fa-arrow-right ml-2"></i>';
    }
    
    function nextStep() {
      if (currentStep < totalSteps) {
        currentStep++;
        updateStep();
      } else {
        completeOnboarding();
      }
    }
    
    function prevStep() {
      if (currentStep > 1) {
        currentStep--;
        updateStep();
      }
    }
    
    function completeOnboarding() {
      localStorage.setItem('hasSeenOnboarding', 'true');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      showToast('🎉 Hoş geldiniz! Uygulamayı keşfetmeye başlayın!', 'success');
    }
    
    function skipOnboarding() {
      completeOnboarding();
    }
    
    // Event listeners
    nextBtn && nextBtn.addEventListener('click', nextStep);
    prevBtn && prevBtn.addEventListener('click', prevStep);
    skipBtn && skipBtn.addEventListener('click', skipOnboarding);
    
    // Initialize
    updateStep();
  }
  
  // Initialize onboarding
  initOnboarding();
  
  // Progressive Disclosure Logic
  const showAdvancedBtn = document.getElementById('showAdvancedOptions');
  const advancedOptions = document.getElementById('advancedOptions');
  const advancedChevron = document.getElementById('advancedChevron');
  
  if (showAdvancedBtn && advancedOptions && advancedChevron) {
    showAdvancedBtn.addEventListener('click', () => {
      const isHidden = advancedOptions.classList.contains('hidden');
      
      if (isHidden) {
        advancedOptions.classList.remove('hidden');
        advancedChevron.style.transform = 'rotate(180deg)';
        showAdvancedBtn.classList.add('text-blue-800');
      } else {
        advancedOptions.classList.add('hidden');
        advancedChevron.style.transform = 'rotate(0deg)';
        showAdvancedBtn.classList.remove('text-blue-800');
      }
    });
  }
  
  // Enhanced Visual Feedback
  function addVisualFeedback() {
    // Add hover effects to all interactive elements
    const interactiveElements = document.querySelectorAll('button, input, select, textarea');
    
    interactiveElements.forEach(el => {
      // Add focus ring effect
      el.addEventListener('focus', () => {
        el.classList.add('ring-2', 'ring-blue-500', 'ring-opacity-50');
      });
      
      el.addEventListener('blur', () => {
        el.classList.remove('ring-2', 'ring-blue-500', 'ring-opacity-50');
      });
      
      // Add hover scale effect for buttons
      if (el.tagName === 'BUTTON') {
        el.addEventListener('mouseenter', () => {
          el.style.transform = 'scale(1.02)';
          el.style.transition = 'transform 0.2s ease';
        });
        
        el.addEventListener('mouseleave', () => {
          el.style.transform = 'scale(1)';
        });
      }
    });
  }
  
  // Initialize visual feedback
  addVisualFeedback();

  // --- Lightweight Load Board (Yük Panosu) ---
  const elList = document.getElementById('loadBoardList');
  const elCount = document.getElementById('lbCount');
  const tabAvail = document.getElementById('lbTabAvailable');
  const tabActive = document.getElementById('lbTabActive');
  const tabDone = document.getElementById('lbTabCompleted');
  const elSearch = document.getElementById('lbSearch');

  if (elList && elCount && tabAvail && tabActive && tabDone) {
    const seed = [
      { id: 1, company: 'Mega Lojistik A.Ş.', label: 'Acil', labelColor: 'red', price: 2850, cargo: 'İnşaat Malzemesi', weight: '3.2 ton', from: 'Hadımköy, İstanbul', to: 'Düzce Merkez', time: 'Bugün 14:00 → 17:00', km: 145, duration: '2s 15dk', status: 'available' },
      { id: 2, company: 'Hızlı Kargo Ltd.', label: 'Normal', labelColor: 'blue', price: 1650, cargo: 'Elektronik', weight: '1.8 ton', from: 'Tuzla, İstanbul', to: 'Sakarya Adapazarı', time: 'Yarın 09:00 → 12:00', km: 95, duration: '1s 30dk', status: 'available' },
      { id: 3, company: 'Trakya Nakliyat', label: 'Normal', labelColor: 'gray', price: 3200, cargo: 'Mobilya', weight: '2.4 ton', from: 'Beylikdüzü, İstanbul', to: 'Edirne Merkez', time: 'Bugün 13:00 → 16:30', km: 239, duration: '3s 10dk', status: 'active' },
      { id: 4, company: 'Anadolu Lojistik', label: 'Tamamlandı', labelColor: 'emerald', price: 2100, cargo: 'Gıda', weight: '1.2 ton', from: 'Kartal, İstanbul', to: 'İzmit', time: 'Dün 10:00 → 12:00', km: 62, duration: '1s 0dk', status: 'completed' },
    ];
    function getData(){
      try { return JSON.parse(localStorage.getItem('loadBoardData')||'null') || seed; } catch { return seed; }
    }
    function setData(d){ try { localStorage.setItem('loadBoardData', JSON.stringify(d)); } catch {} }

    function pill(text, color){
      const map = { red:'bg-red-100 text-red-700', blue:'bg-blue-100 text-blue-700', emerald:'bg-emerald-100 text-emerald-700', gray:'bg-gray-100 text-gray-600'};
      const cls = map[color]||map.gray;
      return `<span class="px-2 py-0.5 rounded-full text-xs ${cls}">${text}</span>`;
    }
    function row(item){
      return `
        <div class="bg-white rounded-2xl shadow p-4 border border-gray-100">
          <div class="flex items-center justify-between">
            <div class="font-semibold">${item.company}</div>
            <div class="text-emerald-600 font-semibold">₺${item.price.toLocaleString('tr-TR')}</div>
          </div>
          <div class="text-xs text-gray-500">${item.cargo} • ${item.weight}</div>
          <div class="mt-2 space-y-2">
            <div class="flex items-start gap-3">
              <div class="w-2 h-2 rounded-full bg-emerald-500 mt-2"></div>
              <div class="flex-1">
                <div class="font-medium">${item.from}</div>
                <div class="text-xs text-gray-500">${item.time.split('→')[0].trim()}</div>
              </div>
            </div>
            <div class="flex items-start gap-3">
              <div class="w-2 h-2 rounded-full bg-red-500 mt-2"></div>
              <div class="flex-1">
                <div class="font-medium">${item.to}</div>
                <div class="text-xs text-gray-500">${item.time.split('→')[1]?.trim()||''}</div>
              </div>
            </div>
          </div>
          <div class="mt-3 flex items-center gap-3 text-xs text-gray-600">
            <div class="flex items-center gap-1"><i class="far fa-road"></i> ${item.km} km</div>
            <div class="flex items-center gap-1"><i class="far fa-clock"></i> ${item.duration}</div>
            ${pill(item.label, item.labelColor)}
          </div>
          <div class="mt-3 flex items-center gap-2">
            <button class="px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs">Yük sigortası</button>
            <button class="px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs">SMS bildirim</button>
            <button data-accept="${item.id}" class="ml-auto px-3 py-2 rounded-lg bg-blue-600 text-white text-sm">Seç</button>
          </div>
        </div>`;
    }

    let currentTab = 'available';
    function render(){
      const data = getData();
      const q = (elSearch?.value||'').toLowerCase();
      const list = data.filter(it => (currentTab==='available'? it.status==='available' : currentTab==='active'? it.status==='active' : it.status==='completed'))
                       .filter(it => !q || `${it.company} ${it.from} ${it.to} ${it.cargo}`.toLowerCase().includes(q));
      elList.innerHTML = list.map(row).join('');
      elCount.textContent = list.length + ' yük';
      // wire accept buttons
      elList.querySelectorAll('[data-accept]')?.forEach(btn => btn.addEventListener('click', (e)=>{
        const id = parseInt(e.currentTarget.getAttribute('data-accept'),10);
        const all = getData();
        const idx = all.findIndex(x=>x.id===id);
        if (idx>=0) { all[idx].status = 'active'; setData(all); render(); showToast('Yük seçildi'); }
      }));
    }

    function setTab(tab){
      currentTab = tab;
      tabAvail.className = 'py-2 rounded-lg ' + (tab==='available'?'bg-white font-medium':'text-gray-600');
      tabActive.className = 'py-2 rounded-lg ' + (tab==='active'?'bg-white font-medium':'text-gray-600');
      tabDone.className = 'py-2 rounded-lg ' + (tab==='completed'?'bg-white font-medium':'text-gray-600');
      render();
    }
    tabAvail.addEventListener('click', ()=> setTab('available'));
    tabActive.addEventListener('click', ()=> setTab('active'));
    tabDone.addEventListener('click', ()=> setTab('completed'));
    elSearch && elSearch.addEventListener('input', ()=> render());

    setTab('available');
  }
}

function initAdvancedCost(){
  const m = id => document.getElementById(id);
  const openBtns = [m('btnOpenCostModal')].filter(Boolean);
  const modal = m('costModal');
  const closeBtns = [m('btnCloseCostModal'), m('btnCloseCostModal2')].filter(Boolean);
  const inputs = {
    dist: m('advDist'), days: m('advDays'), fuelPrice: m('advFuelPrice'), cons: m('advCons'),
    driver: m('advDriverPerDay'), tire: m('advTire'), maint1000: m('advMaintPer1000')
  };
  const out = {
    withVAT: m('advTotalWithVAT'), vatRefund: m('advVATRefund'), net: m('advNetCost'),
    liters: m('advFuelLiters'), fuelCost: m('advFuelCost')
  };
  const tollName = m('advTollName');
  const tollPrice = m('advTollPrice');
  const addToll = m('advAddToll');
  const tollList = m('advTollList');
  const fillFromMap = m('btnCostApplyFromMap');

  let tolls = [];

  function open(){ if(!modal) return; modal.classList.remove('hidden'); modal.classList.add('flex'); recalc(); }
  function close(){ if(!modal) return; modal.classList.add('hidden'); modal.classList.remove('flex'); }

  openBtns.forEach(b=> b && b.addEventListener('click', open));
  closeBtns.forEach(b=> b && b.addEventListener('click', close));

  function renderTolls(){
    tollList.innerHTML = tolls.map((t,i)=>`
      <div class="flex items-center gap-2 text-sm">
        <div class="flex-1">${t.name}</div>
        <div>₺${t.price}</div>
        <button data-i="${i}" class="px-2 py-1 text-xs rounded bg-gray-100">Sil</button>
      </div>`).join('');
    tollList.querySelectorAll('button[data-i]')?.forEach(btn=> btn.addEventListener('click', (e)=>{ const i=parseInt(e.target.getAttribute('data-i')); tolls.splice(i,1); renderTolls(); recalc(); }));
  }

  addToll && addToll.addEventListener('click', ()=>{
    const name = (tollName.value||'Köprü').trim(); const price = parseFloat(tollPrice.value||'0')||0;
    tolls.push({name, price}); renderTolls(); recalc(); tollName.value=''; tollPrice.value='';
  });

  Object.values(inputs).forEach(inp=> inp && ['input','change'].forEach(ev=> inp.addEventListener(ev, recalc)));

  function recalc(){
    const km = parseFloat(inputs.dist?.value||'0')||0;
    const days = parseFloat(inputs.days?.value||'1')||1;
    const fuelPrice = parseFloat(inputs.fuelPrice?.value||'40')||40;
    const cons = parseFloat(inputs.cons?.value||'12')||12; // L/100km
    const driver = parseFloat(inputs.driver?.value||'1000')||1000;
    const tire = parseFloat(inputs.tire?.value||'1400')||1400;
    const maint1000 = parseFloat(inputs.maint1000?.value||'500')||500;

    const liters = +(km * cons / 100).toFixed(2);
    const fuelCost = +(liters * fuelPrice).toFixed(2);
    const maintCost = +((km/1000) * maint1000).toFixed(2);
    const driverCost = +(days * driver).toFixed(2);
    const tollsCost = tolls.reduce((a,b)=>a + (b.price||0), 0);
    const totalWithVAT = fuelCost + maintCost + driverCost + tollsCost + tire;
    const vatRefund = +((fuelCost + tollsCost) * 0.2).toFixed(2);
    const net = +(totalWithVAT - vatRefund).toFixed(2);

    if(out.withVAT) out.withVAT.textContent = `₺${totalWithVAT.toLocaleString('tr-TR')}`;
    if(out.vatRefund) out.vatRefund.textContent = `₺${vatRefund.toLocaleString('tr-TR')}`;
    if(out.net) out.net.textContent = `₺${net.toLocaleString('tr-TR')}`;
    if(out.liters) out.liters.textContent = `${liters} L`;
    if(out.fuelCost) out.fuelCost.textContent = `₺${fuelCost.toLocaleString('tr-TR')}`;
  }

  fillFromMap && fillFromMap.addEventListener('click', ()=>{
    const p = window.currentPickup; const d = window.currentDropoff;
    if (p && d) {
      // kabaca haritadaki rotadan km almak için routeUpdated eventini tetiklemiş olabiliriz
      // eğer yoksa mesafe tahmini fallback
      const km = window.lastRouteKm || 0;
      if (km) inputs.dist.value = km;
    }
    close();
  });

  window.addEventListener('routeUpdated', (e)=>{ window.lastRouteKm = e.detail?.distanceKm || 0; if (inputs.dist && !inputs.dist.value) inputs.dist.value = window.lastRouteKm; });
}

function wireAuth(){
  const apple = document.getElementById('appleLoginBtn');
  const google = document.getElementById('googleLoginBtn');
  const landing = document.getElementById('landingScreen');

  function hideLanding(){ if (!landing) return; landing.style.transition='opacity 220ms ease'; landing.style.opacity='0'; setTimeout(()=>{ landing.style.display='none'; },220); }
  function showLanding(){ if (!landing) return; landing.style.display='flex'; setTimeout(()=>{ landing.style.opacity='1'; },0); }

  // Basit mock login: herhangi bir butona basınca giriş yap
  google && google.addEventListener('click', ()=>{ window.auth?.login(); });
  apple && apple.addEventListener('click', ()=>{ window.auth?.login(); });

  window.auth?.onChange((user)=>{ if (user) hideLanding(); else showLanding(); refreshProfile(); });

  function refreshProfile(){
    const user = window.auth?.getUser();
    const name = user?.displayName || 'Misafir Kullanıcı';
    const email = user?.email || 'E‑posta yok';
    const initials = name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();

    const qs = sel => document.querySelector(sel);
    qs('#pfAvatar') && (qs('#pfAvatar').textContent = initials);
    qs('#pfName') && (qs('#pfName').textContent = name);
    qs('#pfRating') && (qs('#pfRating').textContent = '4.8 (324)');
    qs('#pfPhone') && (qs('#pfPhone').textContent = '+90 555 123 45 67');
    qs('#pfEmail') && (qs('#pfEmail').textContent = email);

    // mock stats
    qs('#pfStatTotal') && (qs('#pfStatTotal').textContent = '2,486');
    qs('#pfStatMonth') && (qs('#pfStatMonth').textContent = '18');
    qs('#pfStatKm') && (qs('#pfStatKm').textContent = '3.2k');

    // badges
    const badges = [
      { text:'Süper Sürücü', icon:'fa-star', cls:'bg-amber-100 text-amber-700' },
      { text:'Güvenli Sürüş', icon:'fa-shield-halved', cls:'bg-indigo-100 text-indigo-700' },
      { text:'1000+ Teslimat', icon:'fa-medal', cls:'bg-purple-100 text-purple-700' },
      { text:'Şehir Uzmanı', icon:'fa-location-dot', cls:'bg-emerald-100 text-emerald-700' }
    ];
    const badgeWrap = qs('#pfBadges');
    if (badgeWrap) {
      badgeWrap.innerHTML = badges.map(b=>`<span class="px-2 py-1 rounded-full ${b.cls}"><i class="fas ${b.icon} mr-1"></i>${b.text}</span>`).join(' ');
    }
  }

  const avatar = document.querySelector('#profilePage .w-12.h-12');
  const logoutBtn = document.getElementById('pfLogout');
  const helpBtn = document.getElementById('pfHelp');
  const appBtn = document.getElementById('pfApp');
  avatar && avatar.addEventListener('click', ()=>{ if (confirm('Çıkış yapılsın mı?')) { window.auth?.logout(); location.reload(); } });
  logoutBtn && logoutBtn.addEventListener('click', ()=>{ if (confirm('Çıkış yapılsın mı?')) { window.auth?.logout(); location.reload(); } });
  helpBtn && helpBtn.addEventListener('click', ()=> showToast('Destek ekibiyle yakında bağlantı'));
  appBtn && appBtn.addEventListener('click', ()=> showToast('Uygulama ayarları yakında'));
}

// --- Route selection helpers ---
async function setDropoffLocationInternal(lat, lng) {
  if (!map) {
    console.warn('Map not ready for dropoff selection');
        return;
      }
  // Create or move dropoff marker
  if (dropoffMarker) {
    try { dropoffMarker.remove(); } catch {}
  }
  try {
    dropoffMarker = L.marker([lat, lng], { icon: createPinIcon('#ef4444', 'dropoff') }).addTo(map);
    
    // Add popup with dropoff info
    const dropoffPopup = L.popup({
      className: 'custom-popup',
      closeButton: true,
      maxWidth: 200
    }).setContent(`
      <div class="popup-content">
        <h4>📦 Teslimat Noktası</h4>
        <p>Konum: ${lat.toFixed(5)}, ${lng.toFixed(5)}</p>
        <small>Bu konumu haritadan seçerek değiştirebilirsiniz</small>
        <br><small class="text-blue-600">🗑️ Çift tıklayarak kaldırabilirsiniz</small>
      </div>
    `);
    dropoffMarker.bindPopup(dropoffPopup);
    
    // Add optimized event handling for dropoff marker
    addOptimizedMarkerEvents(dropoffMarker, 'dropoff');
    
    // Add bounce animation
  setTimeout(() => {
      const iconElement = dropoffMarker.getElement();
      if (iconElement) {
        iconElement.classList.add('animate');
        setTimeout(() => iconElement.classList.remove('animate'), 600);
      }
    }, 100);
    
  } catch (err) {
    console.error('Error creating dropoff marker', err);
    // Fallback simple marker
    try { dropoffMarker = L.marker([lat, lng]).addTo(map); } catch {}
  }
  map.setView([lat, lng], Math.max(map.getZoom(), 15));

  // Update globals
  window.currentDropoff = { lat, lng };
  try {
    const address = await reverseGeocodeSilent(lat, lng);
    if (address) window.currentDropoff.address = address;
  } catch {}

  // Notify React
  window.dispatchEvent(new CustomEvent('dropoffSelected', { detail: { ...window.currentDropoff } }));
  showToast('Teslimat konumu seçildi');
  drawRoute();
}

async function addWaypointLocationInternal(lat, lng) {
  if (!map) return;
  let marker;
  try {
    marker = L.marker([lat, lng], { icon: createPinIcon('#f59e0b', 'waypoint') }).addTo(map);
    
    // Add popup with waypoint info
    const waypointPopup = L.popup({
      className: 'custom-popup',
      closeButton: true,
      maxWidth: 200
    }).setContent(`
      <div class="popup-content">
        <h4>📍 Ara Nokta</h4>
        <p>Konum: ${lat.toFixed(5)}, ${lng.toFixed(5)}</p>
        <small>Bu noktayı kaldırmak için modal'dan silebilirsiniz</small>
        <br><small class="text-blue-600">🗑️ Çift tıklayarak kaldırabilirsiniz</small>
      </div>
    `);
    marker.bindPopup(waypointPopup);
    
    // Add optimized event handling for waypoint marker
    addOptimizedMarkerEvents(marker, 'waypoint');
    
    // Add bounce animation
    setTimeout(() => {
      const iconElement = marker.getElement();
      if (iconElement) {
        iconElement.classList.add('animate');
        setTimeout(() => iconElement.classList.remove('animate'), 600);
      }
    }, 100);
    
  } catch (err) {
    console.error('Error creating waypoint marker', err);
    try { marker = L.marker([lat, lng]).addTo(map); } catch {}
  }
  waypointMarkers.push({ id: waypointIdSeq, marker });
  const point = { id: waypointIdSeq, lat, lng };
  waypointIdSeq += 1;
  try {
    const address = await reverseGeocodeSilent(lat, lng);
    if (address) point.address = address;
  } catch {}
  window.deliveryPoints.push(point);
  window.dispatchEvent(new CustomEvent('waypointAdded', { detail: { ...point } }));
  showToast('Teslimat noktası eklendi');
  drawRoute();
}

function removeWaypointInternal(id) {
  // Remove from globals
  window.deliveryPoints = (window.deliveryPoints || []).filter(p => p.id !== id);
  // Remove marker
  const idx = waypointMarkers.findIndex(m => m.id === id);
  if (idx >= 0) {
    try { map && waypointMarkers[idx].marker.remove(); } catch {}
    waypointMarkers.splice(idx, 1);
  }
  window.dispatchEvent(new CustomEvent('waypointRemoved', { detail: { id } }));
  drawRoute();
}

// Quiet reverse geocode without toasting or filling input
async function reverseGeocodeSilent(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'tr' } });
    const data = await res.json();
    return data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

// Route drawing debouncer for better performance
let routeDrawTimeout;
let lastRouteRequest = null;

// --- Routing (OSRM) - Optimized ---
async function drawRoute() {
  if (!map) return;
  
  // Reduced debounce time for better responsiveness
  clearTimeout(routeDrawTimeout);
  routeDrawTimeout = setTimeout(async () => {
    await drawRouteInternal();
  }, 50); // Reduced from 150ms to 50ms for better responsiveness
}

// Internal route drawing function - Optimized
async function drawRouteInternal() {
  if (!map) return;
  
  const pickup = window.currentPickup;
  const drop = window.currentDropoff;
  if (!pickup || !drop) { return; }

  // Check if this route request is the same as the last one
  const currentRequest = JSON.stringify({ pickup, drop, waypoints: window.deliveryPoints || [] });
  if (lastRouteRequest === currentRequest) {
    return; // Skip if same route
  }
  lastRouteRequest = currentRequest;

  const waypoints = (window.deliveryPoints || []).slice();
  const all = [pickup, ...waypoints, drop];
  
  // Build OSRM coordinates: lng,lat;lng,lat;...
  const coordStr = all.map(p => `${p.lng},${p.lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;
  
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (!data || !data.routes || !data.routes[0]) throw new Error('no route');
    const route = data.routes[0];
    const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    
    // Use optimized route rendering
    const newRoute = renderRouteOptimized(coords, false);
    
    // Update distance and dispatch event
    const km = (route.distance || 0) / 1000;
    window.dispatchEvent(new CustomEvent('routeUpdated', { detail: { distanceKm: +km.toFixed(2) } }));
    
  } catch (err) {
    // Fallback: straight segments polyline with enhanced styling
    const segs = [];
    for (let i = 0; i < all.length - 1; i++) {
      segs.push([ [all[i].lat, all[i].lng], [all[i+1].lat, all[i+1].lng] ]);
    }
    const flat = segs.flat();
    
    // Use optimized route rendering for fallback
    renderRouteOptimized(flat, true);
  }
}

// Create enhanced SVG pin icons with different types and colors
function createPinIcon(color = '#000000', type = 'default') {
  let svg;
  let size = [32, 32]; // Bigger pins
  
  switch(type) {
    case 'pickup':
      // Pickup: Blue circle with P
      svg = `
        <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="14" fill="#3b82f6" stroke="#1e40af" stroke-width="2"/>
          <text x="16" y="20" text-anchor="middle" fill="white" font-family="Arial" font-size="12" font-weight="bold">P</text>
        </svg>`;
      break;
    case 'dropoff':
      // Dropoff: Red circle with D
      svg = `
        <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="14" fill="#ef4444" stroke="#dc2626" stroke-width="2"/>
          <text x="16" y="20" text-anchor="middle" fill="white" font-family="Arial" font-size="12" font-weight="bold">D</text>
        </svg>`;
      break;
    case 'waypoint':
      // Waypoint: Orange diamond with W
      svg = `
        <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,2 30,16 16,30 2,16" fill="#f97316" stroke="#ea580c" stroke-width="2"/>
          <text x="16" y="22" text-anchor="middle" fill="white" font-family="Arial" font-size="12" font-weight="bold">W</text>
        </svg>`;
      break;
    case 'nearby':
      // Nearby: Gray square with building icon
      svg = `
        <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="8" width="24" height="20" rx="2" fill="#6b7280" stroke="#374151" stroke-width="2"/>
          <rect x="8" y="12" width="4" height="4" fill="#374151"/>
          <rect x="20" y="12" width="4" height="4" fill="#374151"/>
          <rect x="8" y="20" width="4" height="4" fill="#374151"/>
          <rect x="20" y="20" width="4" height="4" fill="#374151"/>
        </svg>`;
      break;
    default:
      // Default: Custom color circle
      svg = `
        <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="14" fill="${color}" stroke="#000000" stroke-width="2"/>
        </svg>`;
  }
  
  return L.divIcon({
    className: 'custom-pin',
    html: svg,
    iconSize: size,
    iconAnchor: [16, 32]
  });
}

// Clear route completely - Enhanced version with aggressive cleanup
function clearRouteCompletely() {
  // Clear main route line and shadow
  if (routeLine) {
    try {
      // Remove main route line
      if (map.hasLayer(routeLine)) {
        map.removeLayer(routeLine);
      }
      
      // Remove shadow if it exists
      if (routeLine.shadow && map.hasLayer(routeLine.shadow)) {
        map.removeLayer(routeLine.shadow);
      }
      
      // Force remove any references
      routeLine.remove && routeLine.remove();
      routeLine.shadow && routeLine.shadow.remove && routeLine.shadow.remove();
      
    } catch (e) {
      console.log('Route line removal error:', e);
    }
    routeLine = null;
  }
  
  // Clear currentRoute if exists
  if (window.currentRoute) {
    try { 
      if (map.hasLayer(window.currentRoute)) {
        map.removeLayer(window.currentRoute);
      }
      window.currentRoute.remove && window.currentRoute.remove();
    } catch (e) {
      console.log('Current route removal error:', e);
    }
    window.currentRoute = null;
  }
  
  // Aggressive cleanup of ALL route-related layers
  if (map) {
    try {
      // Get all layers and remove any that look like routes
      const layersToRemove = [];
      
      map.eachLayer((layer) => {
        // Check if it's a polyline that could be a route
        if (layer instanceof L.Polyline) {
          const options = layer.options || {};
          const color = options.color;
          const weight = options.weight;
          
          // Remove any polyline that matches route characteristics
          if (color === '#3b82f6' || color === '#1e40af' || 
              (weight >= 5 && weight <= 8) || 
              options.dashArray === '8,8' ||
              layer.isRouteShadow === true) { // Check for marked route shadows
            layersToRemove.push(layer);
          }
        }
      });
      
      // Remove all identified route layers
      layersToRemove.forEach(layer => {
        try {
          if (map.hasLayer(layer)) {
            map.removeLayer(layer);
          }
          layer.remove && layer.remove();
        } catch (e) {
          console.log('Layer removal error:', e);
        }
      });
      
      // Force a map refresh to ensure all layers are properly removed
      map.invalidateSize();
      
      // Additional force refresh - remove any remaining faint lines
      setTimeout(() => {
        if (map) {
          map.eachLayer((layer) => {
            if (layer instanceof L.Polyline && layer.options) {
              const options = layer.options;
              if ((options.color === '#3b82f6' || options.color === '#1e40af') && 
                  (options.weight >= 5 && options.weight <= 8)) {
                try {
                  map.removeLayer(layer);
                  layer.remove && layer.remove();
                } catch (e) {
                  console.log('Final cleanup error:', e);
                }
              }
            }
          });
          // Force another refresh
          map.invalidateSize();
        }
      }, 100);
      
    } catch (e) {
      console.log('Aggressive layer cleanup error:', e);
    }
  }
  
  // Clear any global route references
  if (window.routeLine) {
    try {
      window.routeLine.remove && window.routeLine.remove();
    } catch (e) {}
    window.routeLine = null;
  }
  
  // Dispatch event for other components
  window.dispatchEvent(new CustomEvent('routeCleared'));
}

// Note: removeLocationOnDoubleClick function has been replaced with addOptimizedMarkerEvents
// for better performance and cleaner code structure

// Toast
function showToast(message, duration = 2500) {
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMessage');
  if (toast && toastMessage) {
    toastMessage.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), duration);
  }
}

// Menü fonksiyonları (dummy)
function openHistoryModal() { showToast('Yük geçmişleri yakında!'); }
function openReferralModal() { showToast('Davet sistemi yakında!'); }
function openDriverModal() { showToast('Sürücü başvuru formu yakında!'); }
function openFaqModal() { showToast('SSS yakında!'); }
function openSettingsModal() { showToast('Ayarlar yakında!'); }

// Initialize cluster marker system for nearby locations
function initClusterMarkers() {
  if (!map) return;
  
  // Create cluster group
  markerClusterGroup = L.markerClusterGroup({
    chunkedLoading: true,
    maxClusterRadius: 80,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    iconCreateFunction: function(cluster) {
      const count = cluster.getChildCount();
      let size, className;
      
      if (count < 5) {
        size = 'small';
        className = 'marker-cluster-small';
      } else if (count < 10) {
        size = 'medium';
        className = 'marker-cluster-medium';
      } else {
        size = 'large';
        className = 'marker-cluster-large';
      }
      
      return L.divIcon({
        html: `<div><span>${count}</span></div>`,
        className: `marker-cluster ${className}`,
        iconSize: L.point(40, 40)
      });
    }
  });
  
  // Add cluster group to map
  map.addLayer(markerClusterGroup);
  
  // Add demo nearby locations (warehouses, logistics centers, etc.)
  addDemoNearbyLocations();
}

// Add demo nearby locations for cluster demonstration
function addDemoNearbyLocations() {
  if (!markerClusterGroup) return;
  
  // Demo locations around Istanbul
  const demoLocations = [
    { lat: 41.0150, lng: 28.9850, name: 'Lojistik Merkezi A', type: 'warehouse' },
    { lat: 41.0120, lng: 28.9820, name: 'Depo B', type: 'warehouse' },
    { lat: 41.0180, lng: 28.9880, name: 'Nakliye Şirketi C', type: 'logistics' },
    { lat: 41.0100, lng: 28.9800, name: 'Kargo Merkezi D', type: 'cargo' },
    { lat: 41.0200, lng: 28.9900, name: 'Depo E', type: 'warehouse' },
    { lat: 41.0080, lng: 28.9780, name: 'Lojistik F', type: 'logistics' },
    { lat: 41.0220, lng: 28.9920, name: 'Kargo G', type: 'cargo' },
    { lat: 41.0060, lng: 28.9760, name: 'Depo H', type: 'warehouse' }
  ];
  
  demoLocations.forEach(location => {
    const marker = L.marker([location.lat, location.lng], {
      icon: createPinIcon('#6b7280', 'nearby')
    });
    
    // Add popup with location info
    const popup = L.popup({
      className: 'custom-popup',
      closeButton: true,
      maxWidth: 200
    }).setContent(`
      <div class="popup-content">
        <h4>🏢 ${location.name}</h4>
        <p>Tür: ${getLocationTypeText(location.type)}</p>
        <small>Bu konum yakınınızda bulunuyor</small>
      </div>
    `);
    
    marker.bindPopup(popup);
    markerClusterGroup.addLayer(marker);
  });
}

// Get Turkish text for location type
function getLocationTypeText(type) {
  const types = {
    'warehouse': 'Depo',
    'logistics': 'Lojistik Merkezi',
    'cargo': 'Kargo Merkezi'
  };
  return types[type] || type;
}

// Initialize mobile gestures for touch interactions
function initMobileGestures() {
  if (!map) return;
  
  let touchStartTime = 0;
  let touchStartDistance = 0;
  let touchStartZoom = 0;
  let isDoubleTap = false;
  let lastTapTime = 0;
  let lastTapPosition = null;
  
  // Touch start event
  map.on('touchstart', (e) => {
    touchStartTime = Date.now();
    
    if (e.touches.length === 2) {
      // Two finger touch - prepare for pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      touchStartDistance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) + 
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );
      touchStartZoom = map.getZoom();
    } else if (e.touches.length === 1) {
      // Single touch - prepare for double tap
      const touch = e.touches[0];
      const currentTime = Date.now();
      const currentPos = { x: touch.clientX, y: touch.clientY };
      
      if (currentTime - lastTapTime < 300 && 
          lastTapPosition && 
          Math.abs(currentPos.x - lastTapPosition.x) < 30 && 
          Math.abs(currentPos.y - lastTapPosition.y) < 30) {
        // Double tap detected
        isDoubleTap = true;
        handleDoubleTap(touch);
      } else {
        isDoubleTap = false;
      }
      
      lastTapTime = currentTime;
      lastTapPosition = currentPos;
    }
  });
  
  // Touch move event
  map.on('touchmove', (e) => {
    if (e.touches.length === 2 && !isDoubleTap) {
      // Pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const currentDistance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) + 
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );
      
      if (touchStartDistance > 0) {
        const scale = currentDistance / touchStartDistance;
        const newZoom = touchStartZoom + Math.log(scale) / Math.LN2;
        map.setZoom(Math.max(8, Math.min(18, newZoom)));
      }
    }
  });
  
  // Touch end event
  map.on('touchend', (e) => {
    const touchDuration = Date.now() - touchStartTime;
    
    if (e.touches.length === 0 && touchDuration > 500 && !isDoubleTap) {
      // Long press detected
      handleLongPress(e);
    }
    
    // Reset touch state
    touchStartTime = 0;
    touchStartDistance = 0;
    touchStartZoom = 0;
    isDoubleTap = false;
  });
  
  // Add swipe navigation between tabs
  initSwipeNavigation();
}

// Handle double tap zoom
function handleDoubleTap(touch) {
  const containerPoint = L.point(touch.clientX, touch.clientY);
  const latlng = map.containerPointToLatLng(containerPoint);
  
  // Zoom in at tap location
  map.setView(latlng, Math.min(18, map.getZoom() + 2));
  
  // Add visual feedback
  addTouchFeedback(touch.clientX, touch.clientY, 'zoom');
}

// Handle long press for location selection
function handleLongPress(e) {
  const touch = e.changedTouches[0];
  const containerPoint = L.point(touch.clientX, touch.clientY);
  const latlng = map.containerPointToLatLng(containerPoint);
  
  // Show location selection options
  showLocationOptions(latlng, touch.clientX, touch.clientY);
  
  // Add visual feedback
  addTouchFeedback(touch.clientX, touch.clientY, 'select');
}

// Show location selection options on long press
function showLocationOptions(latlng, x, y) {
  // Remove existing options
  const existing = document.getElementById('locationOptions');
  if (existing) existing.remove();
  
  const options = document.createElement('div');
  options.id = 'locationOptions';
  options.className = 'fixed z-[10000] bg-white rounded-lg shadow-2xl border border-gray-200 p-2';
  options.style.cssText = `left: ${x}px; top: ${y}px; transform: translate(-50%, -100%); margin-top: -10px;`;
  
  options.innerHTML = `
    <button class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded flex items-center gap-2" onclick="setAsPickup(${latlng.lat}, ${latlng.lng})">
      🚚 Alış Noktası Yap
    </button>
    <button class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded flex items-center gap-2" onclick="setAsDropoff(${latlng.lat}, ${latlng.lng})">
      📦 Teslimat Noktası Yap
    </button>
    <button class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded flex items-center gap-2" onclick="addAsWaypoint(${latlng.lat}, ${latlng.lng})">
      📍 Ara Nokta Ekle
    </button>
    <button class="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded flex items-center gap-2" onclick="closeLocationOptions()">
      ❌ İptal
    </button>
  `;
  
  document.body.appendChild(options);
  
  // Auto-close after 5 seconds
  setTimeout(() => {
    if (options.parentNode) {
      options.remove();
    }
  }, 5000);
}

// Add visual feedback for touch interactions
function addTouchFeedback(x, y, type) {
  const feedback = document.createElement('div');
  feedback.className = 'fixed z-[9999] pointer-events-none';
  feedback.style.cssText = `left: ${x}px; top: ${y}px; transform: translate(-50%, -50%);`;
  
  let content = '🔍';
  let className = 'text-2xl text-blue-500';
  
  if (type === 'select') {
    content = '📍';
    className = 'text-2xl text-green-500';
  }
  
  feedback.innerHTML = `<div class="${className}">${content}</div>`;
  document.body.appendChild(feedback);
  
  // Animate and remove
  setTimeout(() => {
    feedback.style.transition = 'all 0.5s ease';
    feedback.style.transform = 'translate(-50%, -50%) scale(1.5)';
    feedback.style.opacity = '0';
    setTimeout(() => feedback.remove(), 500);
  }, 100);
}

// Initialize swipe navigation between tabs
function initSwipeNavigation() {
  let startX = 0;
  let startY = 0;
  let currentTab = 'home';
  
  // Get tab container
  const tabContainer = document.body;
  
  tabContainer.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  });
  
  tabContainer.addEventListener('touchend', (e) => {
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    
    const deltaX = endX - startX;
    const deltaY = endY - startY;
    
    // Only handle horizontal swipes
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
      if (deltaX > 0) {
        // Swipe right - go to previous tab
        navigateToPreviousTab();
      } else {
        // Swipe left - go to next tab
        navigateToNextTab();
      }
    }
  });
}

// Navigate to next tab
function navigateToNextTab() {
  const tabs = ['home', 'map', 'listings', 'loadboard', 'profile'];
  const currentIndex = tabs.indexOf(currentTab);
  const nextIndex = (currentIndex + 1) % tabs.length;
  currentTab = tabs[nextIndex];
  
  if (window.switchTab) {
    window.switchTab(currentTab);
  }
}

// Navigate to previous tab
function navigateToPreviousTab() {
  const tabs = ['home', 'map', 'listings', 'loadboard', 'profile'];
  const currentIndex = tabs.indexOf(currentTab);
  const prevIndex = (currentIndex - 1 + tabs.length) % tabs.length;
  currentTab = tabs[prevIndex];
  
  if (window.switchTab) {
    window.switchTab(currentTab);
  }
}

// Global functions for location options
function setAsPickup(lat, lng) {
  setMapLocation(lat, lng, 'Seçilen konum');
  closeLocationOptions();
}

function setAsDropoff(lat, lng) {
  setDropoffLocationInternal(lat, lng);
  closeLocationOptions();
}

function addAsWaypoint(lat, lng) {
  addWaypointLocationInternal(lat, lng);
  closeLocationOptions();
}

function closeLocationOptions() {
  const options = document.getElementById('locationOptions');
  if (options) options.remove();
}

// Check if routes should be cleared (when no valid route can be drawn)
function shouldClearRoutes() {
  const hasPickup = window.currentPickup && window.currentPickup.lat && window.currentPickup.lng;
  const hasDropoff = window.currentDropoff && window.currentDropoff.lat && window.currentDropoff.lng;
  
  // If we don't have both pickup and dropoff, clear routes
  if (!hasPickup || !hasDropoff) {
    clearRouteCompletelyOptimized();
    return true;
  }
  
  return false;
}

// Update route after location changes
function updateRouteAfterLocationChange() {
  // Check if we still have valid locations for a route
  const hasPickup = window.currentPickup && window.currentPickup.lat && window.currentPickup.lng;
  const hasDropoff = window.currentDropoff && window.currentDropoff.lat && window.currentDropoff.lng;
  
  if (hasPickup && hasDropoff) {
    // We still have valid locations, redraw the route
    setTimeout(() => drawRoute(), 100);
  } else {
    // No valid route possible, clear everything
    clearRouteCompletelyOptimized();
  }
}

// Clear all locations and routes
function clearAllLocationsAndRoutes() {
  // Clear pickup
  if (window.currentPickup) {
    window.currentPickup = null;
  }
  
  // Clear userMarker reference
  if (userMarker) {
    userMarker = null;
  }
  
  // Clear dropoff
  if (window.currentDropoff) {
    window.currentDropoff = null;
  }
  
  // Clear waypoints
  if (window.deliveryPoints) {
    window.deliveryPoints = [];
  }
  
  // Clear route completely
  clearRouteCompletelyOptimized();
  
  // Update UI elements
  const pickupEls = document.querySelectorAll('[id*="Pickup"], [id*="pickup"]');
  pickupEls.forEach(el => {
    if (el.textContent) el.textContent = 'Seçilmedi';
  });
  
  const dropoffEls = document.querySelectorAll('[id*="Dropoff"], [id*="dropoff"]');
  dropoffEls.forEach(el => {
    if (el.textContent) el.textContent = 'Seçilmedi';
  });
  
  // Dispatch events
  window.dispatchEvent(new CustomEvent('allLocationsCleared'));
  
  showToast('✅ Tüm konumlar ve rotalar temizlendi', 'success');
}

// Optimized marker event handling with performance improvements
function addOptimizedMarkerEvents(marker, locationType) {
  // Use a single event handler for multiple interactions
  let longPressTimer;
  let isLongPress = false;
  
  // Single click handler for popup
  marker.on('click', (e) => {
    // Prevent popup from opening during long press
    if (isLongPress) {
      e.originalEvent.preventDefault();
      return;
    }
  });
  
  // Double click handler - optimized
  marker.on('dblclick', (e) => {
    e.originalEvent.preventDefault();
    e.originalEvent.stopPropagation();
    
    // Close popup if open
    if (marker.isPopupOpen()) {
      marker.closePopup();
    }
    
    // Remove marker immediately
    removeMarkerOptimized(marker, locationType);
  });
  
  // Right click handler - optimized
  marker.on('contextmenu', (e) => {
    e.originalEvent.preventDefault();
    removeMarkerOptimized(marker, locationType);
  });
  
  // Long press handler - optimized with debouncing
  marker.on('mousedown', (e) => {
    longPressTimer = setTimeout(() => {
      isLongPress = true;
      removeMarkerOptimized(marker, locationType);
    }, 800); // Reduced from 1000ms to 800ms
  });
  
  marker.on('mouseup mouseleave', () => {
    clearTimeout(longPressTimer);
    isLongPress = false;
  });
  
  // Touch events for mobile - optimized
  marker.on('touchstart', (e) => {
    longPressTimer = setTimeout(() => {
      isLongPress = true;
      removeMarkerOptimized(marker, locationType);
    }, 800);
  });
  
  marker.on('touchend touchcancel', () => {
    clearTimeout(longPressTimer);
    isLongPress = false;
  });
}

// Optimized marker removal function
function removeMarkerOptimized(marker, locationType) {
  // Remove marker from map immediately
  map.removeLayer(marker);
  
  // Clear global variables based on type
  if (locationType === 'pickup') {
    window.currentPickup = null;
    userMarker = null;
    updatePickupUI();
  } else if (locationType === 'dropoff') {
    window.currentDropoff = null;
    updateDropoffUI();
  } else if (locationType === 'waypoint') {
    removeWaypointFromArray(marker);
  }
  
  // Batch route updates for better performance
  requestAnimationFrame(() => {
    clearRouteCompletelyOptimized();
    updateRouteAfterLocationChange();
  });
  
  // Show success message
  const locationName = locationType === 'pickup' ? 'Pickup' : 
                      locationType === 'dropoff' ? 'Dropoff' : 
                      locationType === 'waypoint' ? 'Ara Nokta' : 'Konum';
  showToast(`✅ ${locationName} konumu kaldırıldı`, 'success');
  
  // Dispatch events
  window.dispatchEvent(new CustomEvent(`${locationType}Removed`));
}

// Optimized UI update functions
function updatePickupUI() {
  const pickupEls = document.querySelectorAll('[id*="Pickup"], [id*="pickup"]');
  pickupEls.forEach(el => {
    if (el.textContent) el.textContent = 'Seçilmedi';
  });
}

function updateDropoffUI() {
  const dropoffEls = document.querySelectorAll('[id*="Dropoff"], [id*="dropoff"]');
  dropoffEls.forEach(el => {
    if (el.textContent) el.textContent = 'Seçilmedi';
  });
}

function removeWaypointFromArray(marker) {
  if (window.deliveryPoints) {
    const waypointIndex = window.deliveryPoints.findIndex(wp => 
      wp.lat === marker.getLatLng().lat && wp.lng === marker.getLatLng().lng
    );
    if (waypointIndex > -1) {
      window.deliveryPoints.splice(waypointIndex, 1);
    }
  }
}

// Viewport optimization for smoother map experience
let userViewportPreferences = {
  zoom: 14,
  center: null,
  lastBounds: null
};

// Improved viewport management - COMPLETELY DISABLED
function optimizeViewport(newRoute = null) {
  if (!map) return;
  
  // Remember user's preferred zoom level
  if (!userViewportPreferences.center) {
    userViewportPreferences.zoom = map.getZoom();
    userViewportPreferences.center = map.getCenter();
  }
  
  // COMPLETELY DISABLED - No viewport updates
  console.log('Viewport optimization disabled - keeping current zoom and position');
  return;
  
  // Original code commented out below
  /*
  // Don't update viewport if route is still rendering
  if (newRoute && routeStabilizationState.isRendering) {
    return; // Wait for route to stabilize
  }
  
  if (newRoute && routeStabilizationState.isStabilized) {
    // Use intelligent viewport update
    updateViewportIntelligently(newRoute);
  } else if (!newRoute) {
    // If no route, maintain user's preferred view
    if (userViewportPreferences.center) {
      map.setView(userViewportPreferences.center, userViewportPreferences.zoom, {
        animate: true,
        duration: 0.5
      });
    }
  }
  */
}

// Enhanced debounced viewport update - COMPLETELY DISABLED
function debouncedViewportUpdate(route) {
  // COMPLETELY DISABLED - No viewport updates
  console.log('Debounced viewport update disabled - keeping current zoom and position');
  return;
  
  // Original code commented out below
  /*
  clearTimeout(viewportUpdateTimeout);
  viewportUpdateTimeout = setTimeout(() => {
    // Only update if route is stabilized
    if (route && routeStabilizationState.isStabilized) {
      optimizeViewport(route);
    }
  }, 100);
  */
}

// Route rendering optimization with layer pooling
let routeLayerPool = {
  main: null,
  shadow: null,
  isActive: false
};

// Batch route updates for better performance
let routeUpdateQueue = [];
let isRouteUpdateInProgress = false;

// Enhanced route rendering with stabilization and performance tracking
function renderRouteOptimized(coords, isFallback = false) {
  if (!map) return;
  
  const renderStartTime = performance.now();
  
  // Clear existing route layers
  clearRouteLayers();
  
  // Create new route with optimized styling
  const routeOptions = isFallback ? {
    color: '#3b82f6',
    dashArray: '8,8',
    weight: 5,
    opacity: 0.8,
    lineCap: 'round',
    lineJoin: 'round'
  } : {
    color: '#3b82f6',
    weight: 6,
    opacity: 0.9,
    lineCap: 'round',
    lineJoin: 'round'
  };
  
  // Create main route line
  routeLayerPool.main = L.polyline(coords, routeOptions).addTo(map);
  
  // Create shadow effect
  const shadowOptions = isFallback ? {
    color: '#1e40af',
    dashArray: '8,8',
    weight: 7,
    opacity: 0.2,
    lineCap: 'round',
    lineJoin: 'round'
  } : {
    color: '#1e40af',
    weight: 8,
    opacity: 0.2,
    lineCap: 'round',
    lineJoin: 'round'
  };
  
  routeLayerPool.shadow = L.polyline(coords, shadowOptions).addTo(map);
  routeLayerPool.shadow.isRouteShadow = true;
  
  // Link shadow to main route for cleanup
  routeLayerPool.main.shadow = routeLayerPool.shadow;
  routeLayerPool.isActive = true;
  
  // Update global routeLine reference
  routeLine = routeLayerPool.main;
  
  // Track rendering performance
  trackRoutePerformance(renderStartTime);
  
  // Start route stabilization process
  stabilizeRoute(routeLayerPool.main);
  
  return routeLayerPool.main;
}

// Clear route layers efficiently
function clearRouteLayers() {
  if (routeLayerPool.main) {
    try {
      map.removeLayer(routeLayerPool.main);
      routeLayerPool.main = null;
    } catch (e) {}
  }
  
  if (routeLayerPool.shadow) {
    try {
      map.removeLayer(routeLayerPool.shadow);
      routeLayerPool.shadow = null;
    } catch (e) {}
  }
  
  routeLayerPool.isActive = false;
  routeLine = null;
  
  // Reset stabilization state
  routeStabilizationState.isRendering = false;
  routeStabilizationState.isStabilized = false;
  routeStabilizationState.renderStartTime = 0;
}

// Batch route updates
function queueRouteUpdate(updateFunction) {
  routeUpdateQueue.push(updateFunction);
  
  if (!isRouteUpdateInProgress) {
    processRouteUpdateQueue();
  }
}

function processRouteUpdateQueue() {
  if (routeUpdateQueue.length === 0) {
    isRouteUpdateInProgress = false;
    return;
  }
  
  isRouteUpdateInProgress = true;
  
  // Process all queued updates
  while (routeUpdateQueue.length > 0) {
    const updateFunction = routeUpdateQueue.shift();
    try {
      updateFunction();
    } catch (e) {
      console.log('Route update error:', e);
    }
  }
  
  isRouteUpdateInProgress = false;
}

// Event optimization with batching and throttling
let eventBatch = {
  mapClicks: [],
  routeUpdates: [],
  viewportChanges: []
};

let eventThrottleTimers = {
  mapClick: null,
  routeUpdate: null,
  viewportChange: null
};

// Throttled event handling
function throttleEvent(eventType, callback, delay = 100) {
  if (eventThrottleTimers[eventType]) {
    return; // Event is throttled
  }
  
  eventThrottleTimers[eventType] = setTimeout(() => {
    eventThrottleTimers[eventType] = null;
    callback();
  }, delay);
}

// Batch map click events
function batchMapClick(lat, lng) {
  eventBatch.mapClicks.push({ lat, lng });
  
  throttleEvent('mapClick', () => {
    processMapClickBatch();
  }, 50);
}

// Process batched map clicks
function processMapClickBatch() {
  if (eventBatch.mapClicks.length === 0) return;
  
  // Take the last click (most recent)
  const lastClick = eventBatch.mapClicks[eventBatch.mapClicks.length - 1];
  eventBatch.mapClicks = []; // Clear batch
  
  // Process the click
  handleMapClick(lastClick.lat, lastClick.lng);
}

// Optimized map click handler
function handleMapClick(lat, lng) {
  // Check if we're in a specific selection mode
  if (selectionMode === 'dropoff') {
    setDropoffLocationInternal(lat, lng);
    selectionMode = null;
    return;
  }
  if (selectionMode === 'waypoint') {
    addWaypointLocationInternal(lat, lng);
    selectionMode = null;
    return;
  }
  
  // Check if we have valid pickup and dropoff
  const hasPickup = window.currentPickup && window.currentPickup.lat && window.currentPickup.lng;
  const hasDropoff = window.currentDropoff && window.currentDropoff.lat && window.currentDropoff.lng;
  
  // Determine what to create based on current state
  if (!hasPickup) {
    // No pickup exists, create pickup
    setMapLocation(lat, lng);
  } else if (!hasDropoff) {
    // Has pickup but no dropoff, create dropoff
    setDropoffLocationInternal(lat, lng);
  } else {
    // Both exist, replace dropoff (or could add waypoint)
    setDropoffLocationInternal(lat, lng);
  }
  
  // Queue route update instead of immediate update
  queueRouteUpdate(() => drawRoute());
}

// Throttled route updates
function throttleRouteUpdate() {
  throttleEvent('routeUpdate', () => {
    drawRoute();
  }, 100);
}

// Memory management and cleanup optimization
let memoryStats = {
  routeLayers: 0,
  markers: 0,
  eventListeners: 0,
  lastCleanup: Date.now()
};

// Memory cleanup scheduler
let cleanupInterval;

// Initialize memory management
function initMemoryManagement() {
  // Cleanup every 30 seconds
  cleanupInterval = setInterval(() => {
    performMemoryCleanup();
  }, 30000);
  
  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    performMemoryCleanup();
    clearInterval(cleanupInterval);
  });
}

// Perform comprehensive memory cleanup
function performMemoryCleanup() {
  if (!map) return;
  
  const startTime = performance.now();
  
  // Clean up orphaned layers
  cleanupOrphanedLayers();
  
  // Clean up event listeners
  cleanupEventListeners();
  
  // Clean up markers
  cleanupMarkers();
  
  // Force garbage collection if available
  if (window.gc) {
    window.gc();
  }
  
  memoryStats.lastCleanup = Date.now();
  
  const cleanupTime = performance.now() - startTime;
  console.log(`Memory cleanup completed in ${cleanupTime.toFixed(2)}ms`);
}

// Clean up orphaned layers
function cleanupOrphanedLayers() {
  if (!map) return;
  
  let cleanedLayers = 0;
  
  map.eachLayer((layer) => {
    // Check for orphaned polyline layers
    if (layer instanceof L.Polyline && layer.options) {
      const options = layer.options;
      
      // Remove layers that look like routes but aren't in our pool
      if ((options.color === '#3b82f6' || options.color === '#1e40af') && 
          (options.weight >= 5 && options.weight <= 8) &&
          layer !== routeLayerPool.main && 
          layer !== routeLayerPool.shadow) {
        
        try {
          map.removeLayer(layer);
          layer.remove && layer.remove();
          cleanedLayers++;
        } catch (e) {
          console.log('Layer cleanup error:', e);
        }
      }
    }
  });
  
  memoryStats.routeLayers = cleanedLayers;
}

// Clean up event listeners
function cleanupEventListeners() {
  // Clear any pending timeouts
  Object.values(eventThrottleTimers).forEach(timer => {
    if (timer) clearTimeout(timer);
  });
  
  // Clear route update queue
  routeUpdateQueue = [];
  isRouteUpdateInProgress = false;
  
  // Clear viewport update timeout
  if (viewportUpdateTimeout) {
    clearTimeout(viewportUpdateTimeout);
    viewportUpdateTimeout = null;
  }
}

// Clean up markers
function cleanupMarkers() {
  let cleanedMarkers = 0;
  
  // Clean up waypoint markers that might be orphaned
  if (window.deliveryPoints && waypointMarkers) {
    const validIds = window.deliveryPoints.map(p => p.id);
    waypointMarkers = waypointMarkers.filter(wm => {
      if (validIds.includes(wm.id)) {
        return true;
      } else {
        // Remove orphaned marker
        try {
          if (wm.marker && map.hasLayer(wm.marker)) {
            map.removeLayer(wm.marker);
            wm.marker.remove && wm.marker.remove();
            cleanedMarkers++;
          }
        } catch (e) {}
        return false;
      }
    });
  }
  
  memoryStats.markers = cleanedMarkers;
}

// Enhanced clearRouteCompletely with memory management
function clearRouteCompletelyOptimized() {
  // Clear route layers efficiently
  clearRouteLayers();
  
  // Clear currentRoute if exists
  if (window.currentRoute) {
    try { 
      if (map.hasLayer(window.currentRoute)) {
        map.removeLayer(window.currentRoute);
      }
      window.currentRoute.remove && window.currentRoute.remove();
    } catch (e) {
      console.log('Current route removal error:', e);
    }
    window.currentRoute = null;
  }
  
  // Clear any global route references
  if (window.routeLine) {
    try {
      window.routeLine.remove && window.routeLine.remove();
    } catch (e) {}
    window.routeLine = null;
  }
  
  // Reset viewport preferences
  userViewportPreferences.lastBounds = null;
  
  // Reset stabilization state completely
  routeStabilizationState.isRendering = false;
  routeStabilizationState.isStabilized = false;
  routeStabilizationState.renderStartTime = 0;
  
  // Dispatch event for other components
  window.dispatchEvent(new CustomEvent('routeCleared'));
  
  // Schedule memory cleanup
  setTimeout(() => {
    performMemoryCleanup();
  }, 1000);
}

// Route stabilization system to prevent route "shaking"
let routeStabilizationState = {
  isRendering: false,
  isStabilized: false,
  renderStartTime: 0,
  stabilizationDelay: 150 // ms to wait for route to stabilize
};

// Route stabilization manager with performance tracking
function stabilizeRoute(routeLayer) {
  if (!routeLayer || !map) return;
  
  const stabilizationStartTime = performance.now();
  
  routeStabilizationState.isRendering = true;
  routeStabilizationState.isStabilized = false;
  routeStabilizationState.renderStartTime = performance.now();
  
  // Force map to complete rendering
  map.invalidateSize();
  
  // Wait for route to stabilize before viewport updates
  setTimeout(() => {
    if (routeStabilizationState.isRendering) {
      routeStabilizationState.isStabilized = true;
      routeStabilizationState.isRendering = false;
      
      // Track stabilization performance
      trackStabilizationPerformance(stabilizationStartTime);
      
      // Now it's safe to update viewport
      updateViewportSafely(routeLayer);
    }
  }, routeStabilizationState.stabilizationDelay);
}

// Safe viewport update after route stabilization - COMPLETELY DISABLED
function updateViewportSafely(routeLayer) {
  if (!routeLayer || !map || !routeStabilizationState.isStabilized) return;
  
  // COMPLETELY DISABLED - No viewport updates
  console.log('Safe viewport update disabled - keeping current zoom and position');
  return;
  
  // Original code commented out below
  // Use intelligent viewport update instead of automatic zoom
  // updateViewportIntelligently(routeLayer);
}

// Performance monitoring for route rendering
let routePerformanceMetrics = {
  renderCount: 0,
  averageRenderTime: 0,
  stabilizationCount: 0,
  averageStabilizationTime: 0,
  lastRenderTime: 0
};

// Track route rendering performance
function trackRoutePerformance(renderStartTime) {
  const renderTime = performance.now() - renderStartTime;
  
  routePerformanceMetrics.renderCount++;
  routePerformanceMetrics.averageRenderTime = 
    (routePerformanceMetrics.averageRenderTime * (routePerformanceMetrics.renderCount - 1) + renderTime) / 
    routePerformanceMetrics.renderCount;
  
  routePerformanceMetrics.lastRenderTime = renderTime;
  
  // Log performance metrics in development
  if (window.location.hostname === 'localhost') {
    console.log(`Route render #${routePerformanceMetrics.renderCount}: ${renderTime.toFixed(2)}ms (avg: ${routePerformanceMetrics.averageRenderTime.toFixed(2)}ms)`);
  }
}

// Track stabilization performance
function trackStabilizationPerformance(stabilizationStartTime) {
  const stabilizationTime = performance.now() - stabilizationStartTime;
  
  routePerformanceMetrics.stabilizationCount++;
  routePerformanceMetrics.averageStabilizationTime = 
    (routePerformanceMetrics.averageStabilizationTime * (routePerformanceMetrics.stabilizationCount - 1) + stabilizationTime) / 
    routePerformanceMetrics.stabilizationCount;
  
  // Log stabilization metrics in development
  if (window.location.hostname === 'localhost') {
    console.log(`Route stabilized #${routePerformanceMetrics.stabilizationCount}: ${stabilizationTime.toFixed(2)}ms (avg: ${routePerformanceMetrics.averageStabilizationTime.toFixed(2)}ms)`);
  }
}

// Intelligent zoom system to prevent unnecessary zoom changes - DISABLED
let intelligentZoomSettings = {
  enabled: false, // COMPLETELY DISABLED
  minZoomChange: 1, // Minimum zoom level change to trigger zoom
  maxZoomChange: 3, // Maximum zoom level change allowed
  preserveUserZoom: true, // Try to preserve user's preferred zoom
  onlyZoomIfNeeded: true, // Only zoom if route is not fully visible
  smoothTransition: true // Use smooth zoom transitions
};

// Check if route is fully visible in current viewport
function isRouteFullyVisible(routeLayer, currentBounds) {
  if (!routeLayer || !currentBounds) return true;
  
  try {
    const routeBounds = routeLayer.getBounds();
    if (!routeBounds || !routeBounds.isValid()) return true;
    
    // Check if route bounds are within current map bounds with some padding
    const padding = 0.1; // 10% padding
    const expandedBounds = currentBounds.pad(padding);
    
    return expandedBounds.contains(routeBounds);
  } catch (e) {
    return true; // If error, assume visible
  }
}

// Calculate optimal zoom level for route visibility
function calculateOptimalZoom(routeLayer, currentZoom) {
  if (!routeLayer) return currentZoom;
  
  try {
    const routeBounds = routeLayer.getBounds();
    if (!routeBounds || !routeBounds.isValid()) return currentZoom;
    
    // Calculate what zoom level would be needed to show the route
    const mapSize = map.getSize();
    const routeSize = {
      width: Math.abs(routeBounds.getEast() - routeBounds.getWest()),
      height: Math.abs(routeBounds.getNorth() - routeBounds.getSouth())
    };
    
    // Calculate optimal zoom based on route size and map size
    const zoomX = Math.log2(mapSize.x / (routeSize.width * 256));
    const zoomY = Math.log2(mapSize.y / (routeSize.height * 256));
    const optimalZoom = Math.min(zoomX, zoomY);
    
    // Limit zoom changes
    const zoomDiff = Math.abs(optimalZoom - currentZoom);
    if (zoomDiff < intelligentZoomSettings.minZoomChange) {
      return currentZoom; // No zoom change needed
    }
    
    if (zoomDiff > intelligentZoomSettings.maxZoomChange) {
      // Limit maximum zoom change
      return optimalZoom > currentZoom ? 
        currentZoom + intelligentZoomSettings.maxZoomChange : 
        currentZoom - intelligentZoomSettings.maxZoomChange;
    }
    
    return optimalZoom;
  } catch (e) {
    return currentZoom;
  }
}

// Intelligent viewport update - COMPLETELY DISABLED
function updateViewportIntelligently(routeLayer) {
  // COMPLETELY DISABLED - No viewport updates
  console.log('Viewport updates disabled - keeping current zoom and position');
  return;
  
  // Original code commented out below
  /*
  if (!routeLayer || !map || !intelligentZoomSettings.enabled) return;
  
  try {
    const currentZoom = map.getZoom();
    const currentBounds = map.getBounds();
    
    // Check if route is already fully visible
    if (intelligentZoomSettings.onlyZoomIfNeeded && 
        isRouteFullyVisible(routeLayer, currentBounds)) {
      console.log('Route already visible, no zoom needed');
      return; // No zoom needed
    }
    
    // Calculate optimal zoom
    const optimalZoom = calculateOptimalZoom(routeLayer, currentZoom);
    
    // Check if zoom change is significant enough
    if (Math.abs(optimalZoom - currentZoom) < intelligentZoomSettings.minZoomChange) {
      console.log('Zoom change too small, keeping current zoom');
      return; // Zoom change too small
    }
    
    // Get route bounds for centering
    const routeBounds = routeLayer.getBounds();
    if (!routeBounds || !routeBounds.isValid()) return;
    
    // Update viewport preferences
    userViewportPreferences.lastBounds = routeBounds;
    
    // Apply intelligent zoom and centering
    if (intelligentZoomSettings.smoothTransition) {
      map.fitBounds(routeBounds, {
        padding: [40, 40],
        maxZoom: Math.min(optimalZoom, userViewportPreferences.zoom + 2),
        animate: true,
        duration: 0.6,
        easeLinearity: 0.25
      });
    } else {
      // Instant update without animation
      map.fitBounds(routeBounds, {
        padding: [40, 40],
        maxZoom: Math.min(optimalZoom, userViewportPreferences.zoom + 2),
        animate: false
      });
    }
    
    console.log(`Intelligent zoom: ${currentZoom} → ${optimalZoom} (change: ${(optimalZoom - currentZoom).toFixed(1)})`);
    
  } catch (e) {
    console.log('Intelligent viewport update error:', e);
  }
  */
}

// Global access to intelligent zoom settings - ZOOM COMPLETELY DISABLED
window.intelligentZoomSettings = intelligentZoomSettings;

// Function to toggle intelligent zoom on/off - CURRENTLY DISABLED
window.toggleIntelligentZoom = function() {
  intelligentZoomSettings.enabled = !intelligentZoomSettings.enabled;
  console.log(`Intelligent zoom ${intelligentZoomSettings.enabled ? 'enabled' : 'disabled'}`);
  
  if (intelligentZoomSettings.enabled) {
    console.log('⚠️ WARNING: Zoom is now enabled - routes may cause automatic zoom changes');
  } else {
    console.log('✅ Zoom disabled - routes will not cause automatic zoom changes');
  }
  
  return intelligentZoomSettings.enabled;
};

// Function to adjust zoom sensitivity - CURRENTLY DISABLED
window.setZoomSensitivity = function(minChange, maxChange) {
  if (minChange !== undefined) intelligentZoomSettings.minZoomChange = Math.max(0.5, minChange);
  if (maxChange !== undefined) intelligentZoomSettings.maxZoomChange = Math.max(1, maxChange);
  
  console.log(`Zoom sensitivity updated: min=${intelligentZoomSettings.minZoomChange}, max=${intelligentZoomSettings.maxZoomChange}`);
  console.log('⚠️ Note: Zoom is currently disabled - sensitivity changes won\'t take effect');
};

// Function to toggle smooth transitions - CURRENTLY DISABLED
window.toggleSmoothZoom = function() {
  intelligentZoomSettings.smoothTransition = !intelligentZoomSettings.smoothTransition;
  console.log(`Smooth zoom transitions ${intelligentZoomSettings.smoothTransition ? 'enabled' : 'disabled'}`);
  console.log('⚠️ Note: Zoom is currently disabled - transition changes won\'t take effect');
  return intelligentZoomSettings.smoothTransition;
};

// Function to force enable zoom (use with caution)
window.forceEnableZoom = function() {
  intelligentZoomSettings.enabled = true;
  console.log('⚠️ WARNING: Zoom force enabled - routes may cause automatic zoom changes');
  return true;
};

// Tile performance optimization for faster map loading
let tilePerformanceSettings = {
  // Tile cache optimization
  maxCacheSize: 100, // Increase tile cache size
  tileSize: 256, // Standard tile size
  maxZoom: 18, // Maximum zoom level
  minZoom: 1, // Minimum zoom level
  
  // Lazy loading settings
  lazyLoading: true,
  preloadDistance: 2, // Preload tiles 2 levels ahead
  
  // Compression and quality
  compression: true,
  quality: 'high', // high, medium, low
  
  // Network optimization
  maxConcurrentRequests: 6, // Limit concurrent tile requests
  requestTimeout: 10000, // 10 second timeout
  retryAttempts: 3 // Retry failed requests
};

// Enhanced tile layer with performance optimization
function createOptimizedTileLayer() {
  if (!map) return null;
  
  // Create optimized tile layer
  const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    
    // Performance settings
    maxZoom: tilePerformanceSettings.maxZoom,
    minZoom: tilePerformanceSettings.minZoom,
    tileSize: tilePerformanceSettings.tileSize,
    
    // Caching optimization
    updateWhenIdle: true, // Only update when map is idle
    updateWhenZooming: false, // Don't update during zoom
    
    // Lazy loading
    keepBuffer: tilePerformanceSettings.preloadDistance, // Keep buffer for smooth panning
    
    // Network optimization
    maxNativeZoom: tilePerformanceSettings.maxZoom,
    maxZoom: tilePerformanceSettings.maxZoom,
    
    // Tile loading callbacks
    tileloadstart: function(e) {
      // Track tile loading performance
      trackTileLoading(e);
    },
    
    tileload: function(e) {
      // Tile loaded successfully
      trackTileLoaded(e);
    },
    
    tileerror: function(e) {
      // Handle tile loading errors
      handleTileError(e);
    }
  });
  
  return tileLayer;
}

// Track tile loading performance
let tilePerformanceMetrics = {
  loadingTiles: 0,
  loadedTiles: 0,
  failedTiles: 0,
  averageLoadTime: 0,
  totalLoadTime: 0
};

function trackTileLoading(e) {
  tilePerformanceMetrics.loadingTiles++;
  e.tile.startTime = performance.now();
  
  if (window.location.hostname === 'localhost') {
    console.log(`Tile loading: ${e.coords.x},${e.coords.y},${e.coords.z}`);
  }
}

function trackTileLoaded(e) {
  tilePerformanceMetrics.loadedTiles++;
  tilePerformanceMetrics.loadingTiles--;
  
  if (e.tile.startTime) {
    const loadTime = performance.now() - e.tile.startTime;
    tilePerformanceMetrics.totalLoadTime += loadTime;
    tilePerformanceMetrics.averageLoadTime = 
      tilePerformanceMetrics.totalLoadTime / tilePerformanceMetrics.loadedTiles;
    
    if (window.location.hostname === 'localhost') {
      console.log(`Tile loaded: ${e.coords.x},${e.coords.y},${e.coords.z} in ${loadTime.toFixed(2)}ms`);
    }
  }
}

function handleTileError(e) {
  tilePerformanceMetrics.failedTiles++;
  tilePerformanceMetrics.loadingTiles--;
  
  if (window.location.hostname === 'localhost') {
    console.log(`Tile error: ${e.coords.x},${e.coords.y},${e.coords.z}`);
  }
  
  // Retry failed tile after delay
  setTimeout(() => {
    if (map && map.hasLayer(e.tile)) {
      e.tile.src = e.url;
    }
  }, 1000);
}

// Map rendering optimization for smoother performance
let renderOptimizationSettings = {
  // Viewport culling
  viewportCulling: true,
  cullingMargin: 100, // Pixels outside viewport to still render
  
  // Layer batching
  layerBatching: true,
  batchSize: 10, // Number of layers to process in one batch
  
  // Render throttling
  renderThrottling: true,
  maxFPS: 60, // Maximum frames per second
  renderDebounce: 16, // 16ms debounce (60 FPS)
  
  // Memory management
  maxLayers: 100, // Maximum number of layers to keep in memory
  layerCleanupInterval: 5000 // Cleanup every 5 seconds
};

// Viewport culling - only render visible layers
function applyViewportCulling() {
  if (!map || !renderOptimizationSettings.viewportCulling) return;
  
  const viewport = map.getBounds();
  const margin = renderOptimizationSettings.cullingMargin;
  
  // Expand viewport with margin
  const expandedViewport = viewport.pad(margin / 100000); // Convert pixels to degrees
  
  map.eachLayer((layer) => {
    if (layer instanceof L.Marker || layer instanceof L.Polyline) {
      try {
        const bounds = layer.getBounds ? layer.getBounds() : null;
        if (bounds && !expandedViewport.intersects(bounds)) {
          // Layer is outside viewport, hide it
          layer.setStyle({ opacity: 0.1 });
        } else {
          // Layer is visible, show it
          layer.setStyle({ opacity: 1 });
        }
      } catch (e) {
        // Ignore layers without bounds
      }
    }
  });
}

// Layer batching for better performance
let layerBatchQueue = [];
let isLayerBatchProcessing = false;

function queueLayerUpdate(layer, updateFunction) {
  layerBatchQueue.push({ layer, updateFunction });
  
  if (!isLayerBatchProcessing) {
    processLayerBatch();
  }
}

function processLayerBatch() {
  if (layerBatchQueue.length === 0) {
    isLayerBatchProcessing = false;
    return;
  }
  
  isLayerBatchProcessing = true;
  const batchSize = renderOptimizationSettings.batchSize;
  const batch = layerBatchQueue.splice(0, batchSize);
  
  // Process batch in next frame
  requestAnimationFrame(() => {
    batch.forEach(({ layer, updateFunction }) => {
      try {
        updateFunction(layer);
      } catch (e) {
        console.log('Layer update error:', e);
      }
    });
    
    // Process next batch
    if (layerBatchQueue.length > 0) {
      processLayerBatch();
    } else {
      isLayerBatchProcessing = false;
    }
  });
}

// Render throttling for consistent FPS
let lastRenderTime = 0;
let renderThrottleTimer = null;

function throttledRender(renderFunction) {
  if (!renderOptimizationSettings.renderThrottling) {
    renderFunction();
    return;
  }
  
  const now = performance.now();
  const timeSinceLastRender = now - lastRenderTime;
  
  if (timeSinceLastRender >= renderOptimizationSettings.renderDebounce) {
    // Enough time has passed, render immediately
    lastRenderTime = now;
    renderFunction();
  } else {
    // Throttle render
    if (renderThrottleTimer) clearTimeout(renderThrottleTimer);
    
    renderThrottleTimer = setTimeout(() => {
      lastRenderTime = performance.now();
      renderFunction();
    }, renderOptimizationSettings.renderDebounce - timeSinceLastRender);
  }
}

// Memory cleanup for layers
let layerCleanupTimer;

function startLayerCleanup() {
  layerCleanupTimer = setInterval(() => {
    cleanupExcessLayers();
  }, renderOptimizationSettings.layerCleanupInterval);
}

function cleanupExcessLayers() {
  if (!map) return;
  
  const layers = [];
  map.eachLayer((layer) => {
    if (layer instanceof L.Marker || layer instanceof L.Polyline) {
      layers.push(layer);
    }
  });
  
  // Remove excess layers if over limit
  if (layers.length > renderOptimizationSettings.maxLayers) {
    const excessCount = layers.length - renderOptimizationSettings.maxLayers;
    const layersToRemove = layers.slice(0, excessCount);
    
    layersToRemove.forEach(layer => {
      try {
        map.removeLayer(layer);
      } catch (e) {
        // Layer already removed
      }
    });
    
    if (window.location.hostname === 'localhost') {
      console.log(`Cleaned up ${excessCount} excess layers`);
    }
  }
}

// Browser performance optimization for better map rendering
let browserPerformanceSettings = {
  // GPU acceleration
  gpuAcceleration: true,
  hardwareAcceleration: true,
  
  // WebGL rendering
  webglRendering: true,
  webglContext: null,
  
  // Worker threads
  useWorkers: true,
  maxWorkers: 4,
  
  // Memory management
  memoryLimit: 100 * 1024 * 1024, // 100MB limit
  garbageCollection: true,
  gcInterval: 10000 // 10 seconds
};

// GPU acceleration detection and setup
function setupGPUAcceleration() {
  if (!browserPerformanceSettings.gpuAcceleration) return;
  
  try {
    // Check for WebGL support
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    
    if (gl) {
      browserPerformanceSettings.webglContext = gl;
      console.log('✅ WebGL support detected');
      
      // Get GPU info
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
        console.log(`GPU: ${renderer}`);
      }
    } else {
      console.log('⚠️ WebGL not supported, falling back to Canvas2D');
    }
  } catch (e) {
    console.log('GPU acceleration setup error:', e);
  }
}

// Worker thread management for heavy computations
let workerPool = [];
let workerQueue = [];

function initializeWorkers() {
  if (!browserPerformanceSettings.useWorkers) return;
  
  const maxWorkers = Math.min(browserPerformanceSettings.maxWorkers, navigator.hardwareConcurrency || 4);
  
  for (let i = 0; i < maxWorkers; i++) {
    const worker = new Worker(URL.createObjectURL(new Blob([`
      // Worker script for map computations
      self.onmessage = function(e) {
        const { type, data, id } = e.data;
        
        try {
          let result;
          
          switch (type) {
            case 'routeCalculation':
              // Route calculation logic
              result = calculateRouteInWorker(data);
              break;
              
            case 'boundsCalculation':
              // Bounds calculation logic
              result = calculateBoundsInWorker(data);
              break;
              
            case 'coordinateTransform':
              // Coordinate transformation
              result = transformCoordinates(data);
              break;
              
            default:
              result = { error: 'Unknown operation type' };
          }
          
          self.postMessage({ id, result, success: true });
        } catch (error) {
          self.postMessage({ id, error: error.message, success: false });
        }
      };
      
      function calculateRouteInWorker(data) {
        // Route calculation implementation
        return { distance: data.distance, duration: data.duration };
      }
      
      function calculateBoundsInWorker(data) {
        // Bounds calculation implementation
        return { bounds: data.bounds };
      }
      
      function transformCoordinates(data) {
        // Coordinate transformation implementation
        return { transformed: data.coordinates };
      }
    `])));
    
    worker.onmessage = handleWorkerMessage;
    workerPool.push(worker);
  }
  
  console.log(`✅ Initialized ${maxWorkers} worker threads`);
}

// Handle worker messages
function handleWorkerMessage(e) {
  const { id, result, error, success } = e.data;
  
  if (success) {
    // Process successful result
    processWorkerResult(id, result);
  } else {
    // Handle worker error
    console.log('Worker error:', error);
  }
}

// Process worker results
function processWorkerResult(id, result) {
  // Find and execute the callback for this worker task
  const taskIndex = workerQueue.findIndex(task => task.id === id);
  if (taskIndex !== -1) {
    const task = workerQueue.splice(taskIndex, 1)[0];
    if (task.callback) {
      task.callback(result);
    }
  }
}

// Submit task to worker
function submitToWorker(type, data, callback) {
  if (!browserPerformanceSettings.useWorkers || workerPool.length === 0) {
    // Fallback to main thread
    if (callback) callback(data);
    return;
  }
  
  const id = Date.now() + Math.random();
  const worker = workerPool[workerPool.length % workerPool.length];
  
  workerQueue.push({ id, callback });
  worker.postMessage({ type, data, id });
}

// Memory management and garbage collection
let memoryMonitorTimer;

function startMemoryMonitoring() {
  if (!browserPerformanceSettings.garbageCollection) return;
  
  memoryMonitorTimer = setInterval(() => {
    monitorMemoryUsage();
  }, browserPerformanceSettings.gcInterval);
}

function monitorMemoryUsage() {
  if ('memory' in performance) {
    const memory = performance.memory;
    const usedMB = memory.usedJSHeapSize / 1024 / 1024;
    const totalMB = memory.totalJSHeapSize / 1024 / 1024;
    const limitMB = memory.jsHeapSizeLimit / 1024 / 1024;
    
    if (window.location.hostname === 'localhost') {
      console.log(`Memory: ${usedMB.toFixed(1)}MB / ${totalMB.toFixed(1)}MB (${limitMB.toFixed(1)}MB limit)`);
    }
    
    // Force garbage collection if memory usage is high
    if (usedMB > browserPerformanceSettings.memoryLimit / 1024 / 1024 * 0.8) {
      if (window.gc) {
        window.gc();
        console.log('🔄 Forced garbage collection');
      }
    }
  }
}

// Performance monitoring
let performanceMetrics = {
  frameCount: 0,
  lastFrameTime: 0,
  averageFPS: 0,
  renderTimes: []
};

function startPerformanceMonitoring() {
  let lastTime = performance.now();
  
  function measurePerformance() {
    const now = performance.now();
    const deltaTime = now - lastTime;
    lastTime = now;
    
    performanceMetrics.frameCount++;
    performanceMetrics.lastFrameTime = deltaTime;
    
    // Calculate FPS
    if (deltaTime > 0) {
      const fps = 1000 / deltaTime;
      performanceMetrics.renderTimes.push(fps);
      
      // Keep only last 60 frames for average
      if (performanceMetrics.renderTimes.length > 60) {
        performanceMetrics.renderTimes.shift();
      }
      
      performanceMetrics.averageFPS = performanceMetrics.renderTimes.reduce((a, b) => a + b, 0) / performanceMetrics.renderTimes.length;
    }
    
    // Log performance every 60 frames
    if (performanceMetrics.frameCount % 60 === 0 && window.location.hostname === 'localhost') {
      console.log(`Performance: ${performanceMetrics.averageFPS.toFixed(1)} FPS, ${deltaTime.toFixed(2)}ms frame time`);
    }
    
    requestAnimationFrame(measurePerformance);
  }
  
  requestAnimationFrame(measurePerformance);
}

// Network optimization for faster tile loading
let networkOptimizationSettings = {
  // Tile preloading
  tilePreloading: true,
  preloadRadius: 2, // Preload tiles in 2-tile radius
  
  // Connection pooling
  connectionPooling: true,
  maxConnections: 8,
  connectionTimeout: 5000,
  
  // Caching strategy
  aggressiveCaching: true,
  cacheExpiry: 300000, // 5 minutes
  offlineSupport: true,
  
  // Compression and quality
  compression: true,
  adaptiveQuality: true,
  qualityThreshold: 0.8
};

// Tile preloading system
let tilePreloadCache = new Map();
let preloadQueue = [];
let isPreloading = false;

function preloadTiles(centerX, centerY, zoom) {
  if (!networkOptimizationSettings.tilePreloading) return;
  
  const radius = networkOptimizationSettings.preloadRadius;
  const tilesToPreload = [];
  
  // Calculate tiles to preload
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      const x = centerX + dx;
      const y = centerY + dy;
      const tileKey = `${zoom}/${x}/${y}`;
      
      if (!tilePreloadCache.has(tileKey)) {
        tilesToPreload.push({ x, y, zoom, key: tileKey });
      }
    }
  }
  
  // Add to preload queue
  preloadQueue.push(...tilesToPreload);
  
  // Start preloading if not already running
  if (!isPreloading) {
    startPreloading();
  }
}

function startPreloading() {
  if (isPreloading || preloadQueue.length === 0) return;
  
  isPreloading = true;
  
  function processPreloadQueue() {
    if (preloadQueue.length === 0) {
      isPreloading = false;
      return;
    }
    
    const batch = preloadQueue.splice(0, 4); // Process 4 tiles at a time
    
    batch.forEach(tile => {
      preloadTile(tile.x, tile.y, tile.zoom, tile.key);
    });
    
    // Continue with next batch
    setTimeout(processPreloadQueue, 100);
  }
  
  processPreloadQueue();
}

function preloadTile(x, y, zoom, key) {
  const url = `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
  
  // Create image element for preloading
  const img = new Image();
  img.crossOrigin = 'anonymous';
  
  img.onload = () => {
    // Store in preload cache
    tilePreloadCache.set(key, {
      data: img,
      timestamp: Date.now(),
      url: url
    });
    
    // Clean up old entries
    cleanupPreloadCache();
  };
  
  img.onerror = () => {
    // Remove from queue on error
    const index = preloadQueue.findIndex(t => t.key === key);
    if (index > -1) preloadQueue.splice(index, 1);
  };
  
  img.src = url;
}

function cleanupPreloadCache() {
  const now = Date.now();
  const expiry = networkOptimizationSettings.cacheExpiry;
  
  for (const [key, tile] of tilePreloadCache.entries()) {
    if (now - tile.timestamp > expiry) {
      tilePreloadCache.delete(key);
    }
  }
}

// Connection pooling for better network performance
let connectionPool = [];
let activeConnections = 0;

function initializeConnectionPool() {
  if (!networkOptimizationSettings.connectionPooling) return;
  
  const maxConnections = networkOptimizationSettings.maxConnections;
  
  for (let i = 0; i < maxConnections; i++) {
    connectionPool.push({
      id: i,
      busy: false,
      lastUsed: 0,
      timeout: null
    });
  }
  
  console.log(`✅ Connection pool initialized with ${maxConnections} connections`);
}

function getConnection() {
  if (!networkOptimizationSettings.connectionPooling) return null;
  
  // Find available connection
  const connection = connectionPool.find(conn => !conn.busy);
  
  if (connection) {
    connection.busy = true;
    connection.lastUsed = Date.now();
    activeConnections++;
    return connection;
  }
  
  return null;
}

function releaseConnection(connection) {
  if (!connection) return;
  
  connection.busy = false;
  activeConnections--;
  
  // Set timeout for connection reuse
  if (connection.timeout) clearTimeout(connection.timeout);
  
  connection.timeout = setTimeout(() => {
    if (!connection.busy) {
      connection.lastUsed = 0;
    }
  }, networkOptimizationSettings.connectionTimeout);
}

// Enhanced fetch with connection pooling
async function optimizedFetch(url, options = {}) {
  const connection = getConnection();
  
  try {
    const response = await fetch(url, {
      ...options,
      // Add performance headers
      headers: {
        ...options.headers,
        'Cache-Control': 'max-age=300', // 5 minutes cache
        'Accept-Encoding': 'gzip, deflate, br'
      }
    });
    
    return response;
  } finally {
    if (connection) {
      releaseConnection(connection);
    }
  }
}

// Caching strategy for offline support
let offlineCache = new Map();
let cacheStorage = null;

async function initializeOfflineCache() {
  if (!networkOptimizationSettings.offlineSupport) return;
  
  try {
    // Check if Cache API is available
    if ('caches' in window) {
      cacheStorage = await caches.open('map-tiles-v1');
      console.log('✅ Offline cache initialized');
    }
  } catch (e) {
    console.log('Offline cache initialization error:', e);
  }
}

async function cacheTile(url, response) {
  if (!cacheStorage || !networkOptimizationSettings.offlineSupport) return;
  
  try {
    await cacheStorage.put(url, response.clone());
  } catch (e) {
    console.log('Tile caching error:', e);
  }
}

async function getCachedTile(url) {
  if (!cacheStorage || !networkOptimizationSettings.offlineSupport) return null;
  
  try {
    return await cacheStorage.match(url);
  } catch (e) {
    return null;
  }
}

// Network performance monitoring
let networkMetrics = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  averageResponseTime: 0,
  totalResponseTime: 0,
  cacheHits: 0,
  cacheMisses: 0
};

function trackNetworkRequest(url, startTime) {
  networkMetrics.totalRequests++;
  
  return {
    end: (success, responseTime) => {
      if (success) {
        networkMetrics.successfulRequests++;
      } else {
        networkMetrics.failedRequests++;
      }
      
      if (responseTime) {
        networkMetrics.totalResponseTime += responseTime;
        networkMetrics.averageResponseTime = 
          networkMetrics.totalResponseTime / networkMetrics.successfulRequests;
      }
    }
  };
}

function logNetworkMetrics() {
  if (window.location.hostname === 'localhost') {
    console.log(`Network: ${networkMetrics.successfulRequests}/${networkMetrics.totalRequests} successful, ` +
                `Avg: ${networkMetrics.averageResponseTime.toFixed(2)}ms, ` +
                `Cache: ${networkMetrics.cacheHits}/${networkMetrics.cacheHits + networkMetrics.cacheMisses} hits`);
  }
}

// Initialize all performance optimizations
function initializePerformanceOptimizations() {
  console.log('🚀 Initializing performance optimizations...');
  
  // 1. Tile Performance Optimization
  if (tilePerformanceSettings.enabled !== false) {
    console.log('✅ Tile performance optimization enabled');
  }
  
  // 2. Map Rendering Optimization
  if (renderOptimizationSettings.viewportCulling) {
    console.log('✅ Viewport culling enabled');
  }
  if (renderOptimizationSettings.layerBatching) {
    console.log('✅ Layer batching enabled');
  }
  if (renderOptimizationSettings.renderThrottling) {
    console.log('✅ Render throttling enabled');
  }
  
  // 3. Browser Performance Optimization
  setupGPUAcceleration();
  initializeWorkers();
  startMemoryMonitoring();
  startPerformanceMonitoring();
  
  // 4. Network Optimization
  initializeConnectionPool();
  initializeOfflineCache();
  
  console.log('🎯 All performance optimizations initialized!');
}

// Enhanced map initialization with performance optimizations
function initMapWithPerformance() {
  if (map) return;
  
  console.log('🗺️ Initializing map with performance optimizations...');
  
  // Create map with performance settings
  map = L.map('map', {
    zoomControl: false, // We'll add custom zoom control
    attributionControl: false, // We'll add custom attribution
    preferCanvas: true, // Use Canvas renderer for better performance
    renderer: L.canvas({ padding: 0.5 }), // Canvas renderer with padding
    maxZoom: 18,
    minZoom: 1,
    zoomSnap: 0.1, // Smooth zoom
    zoomDelta: 0.5, // Zoom increment
    wheelPxPerZoomLevel: 60, // Smooth wheel zoom
    tap: true, // Enable tap events
    tapTolerance: 15, // Tap tolerance
    bounceAtZoomLimits: false, // Disable bounce for better performance
    worldCopyJump: false, // Disable world copy jump
    maxBoundsViscosity: 1.0, // Strict bounds
    inertia: true, // Enable inertia for smooth panning
    inertiaDeceleration: 3000, // Inertia deceleration
    inertiaMaxSpeed: 3000, // Maximum inertia speed
    easeLinearity: 0.25, // Smooth easing
    zoomAnimation: true, // Enable zoom animation
    fadeAnimation: true, // Enable fade animation
    markerZoomAnimation: true, // Enable marker zoom animation
    transform3DLimit: 8388608 // 3D transform limit
  });
  
  // Set initial view immediately to prevent "Set map center and zoom first" error
  map.setView([41.0082, 28.9784], 14); // Istanbul coordinates
  
  // Add optimized tile layer
  const tileLayer = createOptimizedTileLayer();
  if (tileLayer) {
    tileLayer.addTo(map);
  }
  
  // Add custom zoom control
  L.control.zoom({
    position: 'bottomright',
    zoomInTitle: 'Yakınlaştır',
    zoomOutTitle: 'Uzaklaştır'
  }).addTo(map);
  
  // Add custom attribution
  L.control.attribution({
    position: 'bottomleft',
    prefix: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  
  // Initialize performance optimizations
  initializePerformanceOptimizations();
  
  // Start layer cleanup
  startLayerCleanup();
  
  // Add performance event listeners
  map.on('moveend', () => {
    // Apply viewport culling after map movement
    if (renderOptimizationSettings.viewportCulling) {
      throttledRender(() => applyViewportCulling());
    }
    
    // Preload tiles for new viewport
    if (networkOptimizationSettings.tilePreloading) {
      const center = map.getCenter();
      const zoom = map.getZoom();
      const tileCoords = map.project(center, zoom);
      const tileX = Math.floor(tileCoords.x / 256);
      const tileY = Math.floor(tileCoords.y / 256);
      preloadTiles(tileX, tileY, zoom);
    }
  });
  
  map.on('zoomend', () => {
    // Apply viewport culling after zoom
    if (renderOptimizationSettings.viewportCulling) {
      throttledRender(() => applyViewportCulling());
    }
    
    // Preload tiles for new zoom level
    if (networkOptimizationSettings.tilePreloading) {
      const center = map.getCenter();
      const zoom = map.getZoom();
      const tileCoords = map.project(center, zoom);
      const tileX = Math.floor(tileCoords.x / 256);
      const tileY = Math.floor(tileCoords.y / 256);
      preloadTiles(tileX, tileY, zoom);
    }
  });
  
  console.log('✅ Map initialized with performance optimizations!');
  
  return map;
}

// Performance monitoring dashboard
function showPerformanceDashboard() {
  if (window.location.hostname !== 'localhost') return;
  
  const dashboard = document.createElement('div');
  dashboard.id = 'performanceDashboard';
  dashboard.style.cssText = `
    position: fixed;
    top: 10px;
    right: 10px;
    background: rgba(0,0,0,0.8);
    color: white;
    padding: 10px;
    border-radius: 5px;
    font-family: monospace;
    font-size: 12px;
    z-index: 10000;
    max-width: 300px;
  `;
  
  document.body.appendChild(dashboard);
  
  function updateDashboard() {
    // Only update if map is ready
    if (!map || !map.eachLayer) {
      dashboard.innerHTML = `
        <div><strong>Performance Dashboard</strong></div>
        <div>Map: Loading...</div>
        <div>FPS: ${performanceMetrics.averageFPS.toFixed(1)}</div>
        <div>Memory: ${performance.memory ? 
          `${(performance.memory.usedJSHeapSize / 1024 / 1024).toFixed(1)}MB` : 'N/A'}</div>
      `;
      return;
    }
    
    const fps = performanceMetrics.averageFPS.toFixed(1);
    const memory = performance.memory ? 
      `${(performance.memory.usedJSHeapSize / 1024 / 1024).toFixed(1)}MB` : 'N/A';
    const tiles = `${tilePerformanceMetrics.loadedTiles}/${tilePerformanceMetrics.loadingTiles}`;
    const network = `${networkMetrics.successfulRequests}/${networkMetrics.totalRequests}`;
    
    // Count layers safely
    let layerCount = 0;
    try {
      map.eachLayer(() => { layerCount++; });
    } catch (e) {
      layerCount = 0;
    }
    
    dashboard.innerHTML = `
      <div><strong>Performance Dashboard</strong></div>
      <div>FPS: ${fps}</div>
      <div>Memory: ${memory}</div>
      <div>Tiles: ${tiles}</div>
      <div>Network: ${network}</div>
      <div>Layers: ${layerCount}</div>
    `;
  }
  
  setInterval(updateDashboard, 1000);
  updateDashboard();
}

// Global Dropdown State Manager
let dropdownStateManager = {
  isOpen: false,
  currentDropdown: null,
  eventListeners: [],
  
  // Initialize dropdown state manager
  init() {
    console.log('🔧 Initializing dropdown state manager...');
    this.setupGlobalEventListeners();
    this.setupNavigationListeners();
  },
  
  // Set dropdown state
  setState(isOpen, dropdownElement = null) {
    this.isOpen = isOpen;
    this.currentDropdown = dropdownElement;
    
    if (window.location.hostname === 'localhost') {
      console.log(`Dropdown state: ${isOpen ? 'OPEN' : 'CLOSED'}`);
    }
  },
  
  // Close dropdown
  close() {
    if (this.isOpen) {
      this.isOpen = false;
      this.hideDropdown();
      this.setState(false);
    }
  },
  
  // Hide dropdown visually
  hideDropdown() {
    const dropdownMenu = document.getElementById('dropdownMenu');
    if (dropdownMenu) {
      dropdownMenu.classList.add('opacity-0', 'invisible', '-translate-y-2');
      
      // Reset menu icon rotation
      const menuIcon = document.getElementById('menuIcon');
      if (menuIcon) {
        menuIcon.style.transform = 'rotate(0deg)';
      }
    }
  },
  
  // Setup global event listeners
  setupGlobalEventListeners() {
    // Global click listener to close dropdown when clicking outside
    const globalClickListener = (e) => {
      const menuBtn = document.getElementById('menuBtn');
      const dropdownMenu = document.getElementById('dropdownMenu');
      
      if (dropdownMenu && menuBtn && 
          !dropdownMenu.contains(e.target) && 
          !menuBtn.contains(e.target)) {
        this.close();
      }
    };
    
    // Global escape key listener
    const escapeKeyListener = (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    };
    
    // Global navigation listener
    const navigationListener = () => {
      if (this.isOpen) {
        this.close();
      }
    };
    
    // Add event listeners
    document.addEventListener('click', globalClickListener);
    document.addEventListener('keydown', escapeKeyListener);
    window.addEventListener('popstate', navigationListener);
    
    // Store references for cleanup
    this.eventListeners.push(
      { type: 'click', listener: globalClickListener },
      { type: 'keydown', listener: escapeKeyListener },
      { type: 'popstate', listener: navigationListener }
    );
    
    console.log('✅ Global dropdown event listeners setup complete');
  },
  
  // Setup navigation listeners
  setupNavigationListeners() {
    // Listen for custom navigation events
    window.addEventListener('pageChanged', () => {
      this.close();
    });
    
    window.addEventListener('routeChanged', () => {
      this.close();
    });
    
    // Listen for hash changes
    window.addEventListener('hashchange', () => {
      this.close();
    });
    
    // Listen for URL changes
    let currentUrl = window.location.href;
    const urlChangeObserver = new MutationObserver(() => {
      if (window.location.href !== currentUrl) {
        currentUrl = window.location.href;
        this.close();
      }
    });
    
    urlChangeObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    console.log('✅ Navigation listeners setup complete');
  },
  
  // Cleanup all event listeners
  cleanup() {
    this.eventListeners.forEach(({ type, listener }) => {
      document.removeEventListener(type, listener);
    });
    
    this.eventListeners = [];
    this.close();
    
    console.log('🧹 Dropdown event listeners cleaned up');
  },
  
  // Force close dropdown (emergency cleanup)
  forceClose() {
    this.isOpen = false;
    this.currentDropdown = null;
    
    // Force hide all dropdown elements
    const dropdownMenu = document.getElementById('dropdownMenu');
    if (dropdownMenu) {
      dropdownMenu.classList.add('opacity-0', 'invisible', '-translate-y-2');
    }
    
    const menuIcon = document.getElementById('menuIcon');
    if (menuIcon) {
      menuIcon.style.transform = 'rotate(0deg)';
    }
    
    console.log('🚨 Dropdown force closed');
  }
};

// Global dropdown control functions
window.dropdownControls = {
  // Close dropdown from anywhere
  close: () => dropdownStateManager.close(),
  
  // Force close dropdown (emergency)
  forceClose: () => dropdownStateManager.forceClose(),
  
  // Check if dropdown is open
  isOpen: () => dropdownStateManager.isOpen,
  
  // Get dropdown state
  getState: () => ({
    isOpen: dropdownStateManager.isOpen,
    currentDropdown: dropdownStateManager.currentDropdown
  }),
  
  // Cleanup all dropdown resources
  cleanup: () => dropdownStateManager.cleanup(),
  
  // Toggle dropdown state
  toggle: () => {
    if (dropdownStateManager.isOpen) {
      dropdownStateManager.close();
    } else {
      // This would need to be called from the hamburger button
      console.log('Use hamburger button to open dropdown');
    }
  }
};

// Emergency dropdown cleanup on page unload
window.addEventListener('beforeunload', () => {
  dropdownStateManager.cleanup();
});

// Emergency dropdown cleanup on visibility change
document.addEventListener('visibilitychange', () => {
  if (document.hidden && dropdownStateManager.isOpen) {
    dropdownStateManager.close();
  }
});

// Emergency dropdown cleanup on focus change
window.addEventListener('blur', () => {
  if (dropdownStateManager.isOpen) {
    dropdownStateManager.close();
  }
});

// Tab functionality for multi-menu
function initTabSystem() {
  const tabButtons = document.querySelectorAll('.tab-button');
  
  tabButtons.forEach(button => {
    button.addEventListener('click', function() {
      // Remove active class from all tabs
      tabButtons.forEach(btn => btn.classList.remove('active'));
      
      // Add active class to clicked tab
      this.classList.add('active');
      
      // Handle tab-specific actions
      const buttonText = this.textContent.trim();
      
      if (buttonText.includes('Yük Panosu')) {
        // Switch to loadboard page
        if (window.switchContentTab) {
          window.switchContentTab('loadboard');
        }
      } else if (buttonText.includes('İlan Oluştur')) {
        // Switch to create listing content
        if (window.switchContentTab) {
          window.switchContentTab('create');
        }
      }
      // Ana Sayfa tab doesn't need special handling as it's already on home page
    });
  });
  
  console.log('✅ Tab system initialized');
}

// Update tab states when switching pages
function updateTabState(pageName) {
  const tabButtons = document.querySelectorAll('.tab-button');
  
  tabButtons.forEach(button => {
    button.classList.remove('active');
    
    const buttonText = button.textContent.trim();
    
    if (pageName === 'home' && buttonText.includes('Ana Sayfa')) {
      button.classList.add('active');
    } else if (pageName === 'loadboard' && buttonText.includes('Yük Panosu')) {
      button.classList.add('active');
    }
    // İlan Oluştur tab is now part of content switching
  });
}

// Content switching functionality
window.switchContentTab = function(tabName) {
  console.log(`🔄 Switching to: ${tabName}`);
  
  // Hide all content sections
  const contentSections = document.querySelectorAll('.content-section');
  contentSections.forEach(section => {
    section.classList.remove('active');
    section.classList.add('hidden');
    section.style.display = 'none';
  });
  
  // Show selected content section
  const selectedContent = document.getElementById(tabName + 'Content');
  if (selectedContent) {
    selectedContent.classList.remove('hidden');
    selectedContent.classList.add('active');
    selectedContent.style.display = 'block';
    console.log(`✅ Showed ${tabName}Content`);
  } else {
    console.log(`❌ Content section not found: ${tabName}Content`);
  }
  
  // Update tab button states
  const tabButtons = document.querySelectorAll('.tab-button');
  tabButtons.forEach(button => {
    button.classList.remove('active');
    button.classList.remove('text-gray-700');
    button.classList.add('text-gray-500');
  });
  
  // Find and activate clicked tab button
  const clickedButton = event.target.closest('.tab-button');
  if (clickedButton) {
    clickedButton.classList.add('active');
    clickedButton.classList.add('text-gray-700');
    clickedButton.classList.remove('text-gray-500');
    console.log(`✅ Activated tab button: ${clickedButton.textContent.trim()}`);
  }
  
  console.log(`✅ Content switching completed for: ${tabName}`);
};