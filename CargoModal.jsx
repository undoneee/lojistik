import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Simple custom select for nicer dropdown UI
const NiceSelect = ({ options = [], value, onChange, placeholder = 'Seçin' }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className="w-full px-3 py-3 bg-gray-100 rounded-lg border border-gray-200 text-left flex items-center justify-between hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <span className={`${value ? 'text-gray-800' : 'text-gray-500'}`}>{value || placeholder}</span>
        <svg
          className={`w-4 h-4 ml-2 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="absolute z-50 mt-2 w-full bg-white border border-gray-100 rounded-xl shadow-2xl max-h-56 overflow-auto">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => { onChange(opt); setOpen(false); }}
              className={`w-full text-left px-4 py-3 hover:bg-blue-50 ${value === opt ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-800'}`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const kmDistance = (a, b) => {
  if (!a || !b) return 0;
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const x = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
  const c = 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1-x));
  return +(R * c).toFixed(2);
};

const CargoModal = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    urgentDelivery: false,
    vehicleType: '',
    weight: '',
    volume: '',
    cargoContent: '',
    senderName: '',
    senderPhone: '',
    receiverName: '',
    receiverPhone: '',
    deliveryDate: '',
    deliveryTime: '',
    cargoInsurance: false,
    specialRequests: ''
  });

  const [deliveryPoints, setDeliveryPoints] = useState([]); // waypoints selected on map

  const [dropoff, setDropoff] = useState(null);
  const [distanceKm, setDistanceKm] = useState(0); // legacy single hop
  const [routeDistanceKm, setRouteDistanceKm] = useState(0); // pickup -> waypoints -> dropoff
  const pickup = typeof window !== 'undefined' ? window.currentPickup : null;
  const [addressQuery, setAddressQuery] = useState('');
  const [addressResults, setAddressResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // On open, only sync map-based selections; do not reset form fields to preserve user input
  useEffect(() => {
    if (isOpen) {
      const existingDrop = (window && window.currentDropoff) ? window.currentDropoff : null;
      const existingWps = (window && window.deliveryPoints) ? window.deliveryPoints : [];
      setDropoff(existingDrop);
      setDeliveryPoints(existingWps);
    }
  }, [isOpen]);

  // Recompute distance when pickup, dropoff or points change
  useEffect(() => {
    if (window && window.currentPickup && dropoff) {
      setDistanceKm(kmDistance(window.currentPickup, dropoff));
    }
  }, [dropoff, isOpen]);

  // Listen map events for dropoff and waypoints
  useEffect(() => {
    const onDrop = (e) => {
      setDropoff(e.detail);
    };
    const onWpAdd = (e) => {
      setDeliveryPoints(prev => {
        const exists = prev.some(p => p.id === e.detail.id);
        if (exists) return prev;
        return [...prev, e.detail];
      });
    };
    const onWpRemoved = (e) => {
      setDeliveryPoints(prev => prev.filter(p => p.id !== e.detail.id));
    };
    const onCleared = () => {
      setDropoff(null);
      setDeliveryPoints([]);
    };
    window.addEventListener('dropoffSelected', onDrop);
    window.addEventListener('waypointAdded', onWpAdd);
    window.addEventListener('waypointRemoved', onWpRemoved);
    window.addEventListener('routeCleared', onCleared);
    return () => {
      window.removeEventListener('dropoffSelected', onDrop);
      window.removeEventListener('waypointAdded', onWpAdd);
      window.removeEventListener('waypointRemoved', onWpRemoved);
      window.removeEventListener('routeCleared', onCleared);
    };
  }, []);

  // Recompute full route distance
  useEffect(() => {
    const onUpdated = (e) => {
      if (e?.detail?.distanceKm != null) setRouteDistanceKm(e.detail.distanceKm);
      else {
        // fallback: local compute
        const pts = [];
        if (window && window.currentPickup) pts.push(window.currentPickup);
        if (deliveryPoints && deliveryPoints.length) pts.push(...deliveryPoints);
        if (dropoff) pts.push(dropoff);
        let sum = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          sum += kmDistance(pts[i], pts[i + 1]);
        }
        setRouteDistanceKm(+sum.toFixed(2));
      }
    };
    window.addEventListener('routeUpdated', onUpdated);
    // initial fallback compute
    onUpdated();
    return () => window.removeEventListener('routeUpdated', onUpdated);
  }, [deliveryPoints, dropoff, isOpen]);

  const vehicleTypes = [
    'Kamyon',
    'Kamyonet',
    'Tır',
    'Pickup',
    'Minibüs'
  ];

  const cargoContents = [
    'Ev Eşyası',
    'Ofis Eşyası',
    'Elektronik',
    'Gıda',
    'Tekstil',
    'İnşaat Malzemesi',
    'Diğer'
  ];

  const timeSlots = [
    '08:00 - 10:00',
    '10:00 - 12:00',
    '12:00 - 14:00',
    '14:00 - 16:00',
    '16:00 - 18:00',
    '18:00 - 20:00'
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addDeliveryPoint = () => {
    if (window && window.startAddDeliveryPoint) window.startAddDeliveryPoint();
  };

  const removeDeliveryPoint = (id) => {
    if (window && window.removeWaypoint) window.removeWaypoint(id);
  };

  const computeFare = () => {
    let price = 80 + routeDistanceKm * 9;
    const weight = parseFloat(formData.weight || '0');
    const volume = parseFloat(formData.volume || '0');
    if (formData.urgentDelivery) price += 70;
    if (weight > 100) price += 30;
    if (volume > 5) price += 25;
    if (formData.cargoInsurance) price += 20;
    if (deliveryPoints.length >= 1) price += (deliveryPoints.length) * 20;
    return Math.max(0, Math.round(price));
  };

  // Address search (Nominatim)
  const searchAddress = async (q) => {
    const query = q.trim();
    if (!query || query.length < 2) { setAddressResults([]); return; }
    setIsSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=6&countrycodes=tr&addressdetails=1`;
      const res = await fetch(url, { headers: { 'Accept-Language': 'tr' } });
      const data = await res.json();
      setAddressResults(Array.isArray(data) ? data : []);
    } catch {
      setAddressResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const chooseAsDropoff = async (item) => {
    const lat = parseFloat(item.lat), lng = parseFloat(item.lon);
    if (window && window.setDropoffLocation) await window.setDropoffLocation(lat, lng);
    setAddressQuery('');
    setAddressResults([]);
  };

  const addAsWaypoint = async (item) => {
    const lat = parseFloat(item.lat), lng = parseFloat(item.lon);
    if (window && window.addWaypointByCoords) await window.addWaypointByCoords(lat, lng);
    setAddressQuery('');
    setAddressResults([]);
  };

  const isValid = () => {
    if (!formData.vehicleType) return false;
    if (!formData.weight || parseFloat(formData.weight) <= 0) return false;
    if (!formData.senderName || !formData.senderPhone) return false;
    if (!formData.receiverName || !formData.receiverPhone) return false;
    if (!formData.deliveryDate || !formData.deliveryTime) return false;
    if (!window || !window.currentPickup) return false;
    if (!dropoff) return false;
    return true;
  };

  const handleSubmit = async () => {
    if (!isValid()) {
      if (window && window.showToast) window.showToast('Lütfen zorunlu alanları doldurun');
      return;
    }
    const payload = {
      pickup: window.currentPickup,
      dropoff,
      waypoints: deliveryPoints,
      distanceKm: routeDistanceKm,
      estimatedPrice: computeFare(),
      vehicleType: formData.vehicleType,
      weight: parseFloat(formData.weight || '0'),
      volume: parseFloat(formData.volume || '0'),
      cargoContent: formData.cargoContent,
      urgentDelivery: formData.urgentDelivery,
      cargoInsurance: formData.cargoInsurance,
      deliveryDate: formData.deliveryDate,
      deliveryTime: formData.deliveryTime,
      sender: { name: formData.senderName, phone: formData.senderPhone },
      receiver: { name: formData.receiverName, phone: formData.receiverPhone },
      notes: formData.specialRequests
    };

    try {
      if (window && window.api && window.api.createTrip) {
        const res = await window.api.createTrip(payload);
        if (window.showToast) window.showToast('Sipariş oluşturuldu');
        console.log('Order response', res);
      } else {
        console.log('Mock order payload', payload);
        if (window.showToast) window.showToast('Sipariş (mock) oluşturuldu');
      }
      // Notify app for driver matching simulation
      try { window && window.dispatchEvent(new CustomEvent('orderCreated', { detail: payload })); } catch {}
      onClose();
    } catch (e) {
      console.error(e);
      if (window.showToast) window.showToast('Sipariş oluşturulamadı');
    }
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <AnimatePresence mode="wait" onExitComplete={() => console.log('Modal exit animation completed')}>
      {isOpen && (
        <motion.div
          key="modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={handleClose}
        >
          <motion.div
            key="modal-content"
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="bg-white rounded-2xl w-full max-w-md max-h-[78vh] overflow-y-auto mb-16"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <h2 className="text-lg font-semibold">Kargo Detayları</h2>
              </div>
              <button onClick={handleClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              {/* Urgent Delivery Section */}
              <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <div>
                    <div className="font-medium">Acil Teslimat</div>
                    <div className="text-sm text-gray-600">2 saat içinde teslim</div>
                  </div>
                </div>
                <button onClick={() => handleInputChange('urgentDelivery', !formData.urgentDelivery)} className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors ${formData.urgentDelivery ? 'bg-blue-600' : 'bg-gray-300'}`}>
                  <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${formData.urgentDelivery ? 'translate-x-4' : 'translate-x-1'}`} />
                </button>
              </div>

              {/* Cargo Details Section */}
              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  Yük Bilgileri
                </h3>
                <div className="space-y-4">
                  {/* Vehicle Type (NiceSelect) */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Araç Türü</label>
                    <NiceSelect
                      options={vehicleTypes}
                      value={formData.vehicleType}
                      onChange={(v) => handleInputChange('vehicleType', v)}
                      placeholder="Araç türünü seçin"
                    />
                  </div>

                  {/* Weight and Volume */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">Ağırlık (kg)</label>
                      <input type="number" value={formData.weight} onChange={(e) => handleInputChange('weight', e.target.value)} placeholder="0" className="w-full p-3 bg-gray-100 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">Hacim (m³)</label>
                      <input type="number" value={formData.volume} onChange={(e) => handleInputChange('volume', e.target.value)} placeholder="0" className="w-full p-3 bg-gray-100 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>

                  {/* Cargo Content (NiceSelect) */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Yük İçeriği</label>
                    <NiceSelect
                      options={cargoContents}
                      value={formData.cargoContent}
                      onChange={(v) => handleInputChange('cargoContent', v)}
                      placeholder="İçerik türünü seçin"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-gray-200" />

              {/* Customer Information Section */}
              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Müşteri Bilgileri
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Gönderen</label>
                    <input value={formData.senderName} onChange={(e) => handleInputChange('senderName', e.target.value)} placeholder="Adınız Soyadınız" className="w-full p-3 bg-gray-100 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 mb-2" />
                    <input type="tel" value={formData.senderPhone} onChange={(e) => handleInputChange('senderPhone', e.target.value)} placeholder="Telefon" className="w-full p-3 bg-gray-100 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Alıcı</label>
                    <input value={formData.receiverName} onChange={(e) => handleInputChange('receiverName', e.target.value)} placeholder="Alıcı Adı" className="w-full p-3 bg-gray-100 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 mb-2" />
                    <input type="tel" value={formData.receiverPhone} onChange={(e) => handleInputChange('receiverPhone', e.target.value)} placeholder="Telefon" className="w-full p-3 bg-gray-100 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              </div>

              <hr className="border-gray-200" />

            {/* Delivery Schedule Section */}
              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Teslimat Zamanlaması
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Tarih</label>
                    <input type="date" value={formData.deliveryDate} onChange={(e) => handleInputChange('deliveryDate', e.target.value)} className="w-full p-3 bg-gray-100 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Saat</label>
                    <NiceSelect
                      options={timeSlots}
                      value={formData.deliveryTime}
                      onChange={(v) => handleInputChange('deliveryTime', v)}
                      placeholder="Saat seçin"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-gray-200" />

              {/* Map-based Dropoff & Multi-Point Delivery Section */}
              <div>
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Teslimat Konumu ve Çok Noktalı Teslimat
                </h3>
                <div className="space-y-3">
                  {/* Address search inside modal */}
                  <div className="">
                    <div className="bg-gray-100 rounded-lg border border-gray-200 flex items-center px-3 py-2">
                      <svg className="w-4 h-4 text-gray-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                      <input value={addressQuery} onChange={(e)=>{ setAddressQuery(e.target.value); searchAddress(e.target.value); }} placeholder="Adres ara veya seç..." className="flex-1 bg-transparent outline-none text-sm text-gray-800" />
                    </div>
                    {addressResults.length > 0 && (
                      <div className="mt-2 border border-gray-100 rounded-xl shadow-2xl max-h-60 overflow-auto bg-white">
                        {addressResults.map((r) => (
                          <div key={`${r.place_id}`} className="px-4 py-3 hover:bg-gray-50">
                            <div className="text-sm font-medium text-gray-800 truncate">{(r.display_name || '').split(',')[0]}</div>
                            <div className="text-xs text-gray-500 truncate">{r.display_name}</div>
                            <div className="mt-2 flex gap-2">
                              <button onClick={()=>chooseAsDropoff(r)} className="px-2 py-1 text-xs rounded-md bg-blue-600 text-white hover:bg-blue-700">Drop-off olarak seç</button>
                              <button onClick={()=>addAsWaypoint(r)} className="px-2 py-1 text-xs rounded-md border border-gray-200 text-gray-700 hover:bg-gray-50">Ara nokta ekle</button>
                            </div>
                          </div>
                        ))}
                        {isSearching && <div className="px-4 py-2 text-xs text-gray-500">Aranıyor...</div>}
                      </div>
                    )}
                  </div>

                  {/* Dropoff selector */}
                  <div className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-emerald-500" />
                      <span className="text-sm flex-1">
                        {dropoff?.address || (dropoff ? `${dropoff.lat?.toFixed(5)}, ${dropoff.lng?.toFixed(5)}` : 'Teslimat konumu seçilmedi')}
                      </span>
                      <button onClick={() => { if (window && window.enableDropoffSelect) window.enableDropoffSelect(); if (onClose) onClose(); }} className="ml-auto text-blue-600 hover:text-blue-800 text-sm font-medium">
                        Haritadan Seç
                      </button>
                    </div>
                  </div>

                  {/* Waypoints list */}
                  {deliveryPoints.map((point) => (
                    <div key={point.id} className="border border-gray-200 rounded-lg p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-amber-500" />
                        <span className="text-sm flex-1">{point.address || `${point.lat?.toFixed(5)}, ${point.lng?.toFixed(5)}`}</span>
                        <button onClick={() => removeDeliveryPoint(point.id)} className="ml-auto text-red-500 hover:text-red-700">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => (window && window.startAddDeliveryPoint && window.startAddDeliveryPoint())} className="p-3 border border-gray-200 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors flex items-center justify-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Nokta Ekle
                    </button>
                    <button onClick={() => (window && window.clearRoute && window.clearRoute())} className="p-3 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors">
                      Temizle
                    </button>
                  </div>
                </div>
              </div>

              <hr className="border-gray-200" />

              {/* Cargo Insurance Section */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  <div>
                    <div className="font-medium">Yük Sigortası</div>
                    <div className="text-sm text-gray-600">Yük değerinin %2'si</div>
                  </div>
                </div>
                <button onClick={() => handleInputChange('cargoInsurance', !formData.cargoInsurance)} className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors ${formData.cargoInsurance ? 'bg-blue-600' : 'bg-gray-300'}`}>
                  <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${formData.cargoInsurance ? 'translate-x-4' : 'translate-x-1'}`} />
                </button>
              </div>

              <hr className="border-gray-200" />

              {/* Special Requests */}
              <div>
                <label className="block text-sm text-gray-600 mb-2">Özel Talepler / Not</label>
                <textarea value={formData.specialRequests} onChange={(e) => handleInputChange('specialRequests', e.target.value)} placeholder="Özel talimatlarınızı buraya yazın (kat, kapı kodu, vb.)" rows="3" className="w-full p-3 bg-gray-100 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>

              {/* Estimated Price */}
              <div className="bg-blue-50 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Mesafe</span>
                  <span className="text-sm text-blue-700">{routeDistanceKm} km</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Tahmini Fiyat</span>
                  <span className="text-2xl font-bold text-blue-600">₺{computeFare()}</span>
                </div>
              </div>

              {/* Submit Button */}
              <button onClick={handleSubmit} className="w-full bg-blue-600 text-white py-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors">Araç Çağır</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CargoModal; 