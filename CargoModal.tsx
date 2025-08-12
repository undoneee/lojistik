import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface FormData {
  urgentDelivery: boolean;
  vehicleType: string;
  weight: string;
  volume: string;
  cargoContent: string;
  senderName: string;
  senderPhone: string;
  receiverName: string;
  receiverPhone: string;
  deliveryDate: string;
  deliveryTime: string;
  cargoInsurance: boolean;
  specialRequests: string;
}

interface DeliveryPoint {
  id: number;
  address: string;
  color: string;
}

interface CargoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CargoModal: React.FC<CargoModalProps> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState<FormData>({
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

  const [deliveryPoints, setDeliveryPoints] = useState<DeliveryPoint[]>([
    { id: 1, address: 'Meşrutiyet Mahh., Ankara', color: '#4ade80' }
  ]);

  // Reset form data when modal opens
  useEffect(() => {
    if (isOpen) {
      console.log('Modal opened - resetting form data');
      setFormData({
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
      setDeliveryPoints([
        { id: 1, address: 'Meşrutiyet Mahh., Ankara', color: '#4ade80' }
      ]);
    }
  }, [isOpen]);

  const vehicleTypes: string[] = [
    'Kamyon',
    'Kamyonet', 
    'Tır',
    'Pickup',
    'Minibüs'
  ];

  const cargoContents: string[] = [
    'Elektronik',
    'Gıda',
    'Tekstil',
    'Mobilya',
    'İnşaat Malzemesi',
    'Diğer'
  ];

  const timeSlots: string[] = [
    '08:00', '09:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'
  ];

  const handleInputChange = (field: keyof FormData, value: string | boolean): void => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addDeliveryPoint = (): void => {
    const newPoint: DeliveryPoint = {
      id: deliveryPoints.length + 1,
      address: 'Yeni Teslimat Noktası',
      color: '#8b5cf6'
    };
    setDeliveryPoints([...deliveryPoints, newPoint]);
  };

  const removeDeliveryPoint = (id: number): void => {
    if (deliveryPoints.length > 1) {
      setDeliveryPoints(deliveryPoints.filter(point => point.id !== id));
    }
  };

  const calculateEstimatedPrice = (): number => {
    let basePrice = 150;
    if (formData.urgentDelivery) basePrice += 50;
    if (formData.cargoInsurance) basePrice += 30;
    if (parseInt(formData.weight) > 100) basePrice += 25;
    if (deliveryPoints.length > 1) basePrice += (deliveryPoints.length - 1) * 20;
    return basePrice;
  };

  const handleSubmit = (): void => {
    // Here you would typically send the data to your backend
    console.log('Form submitted:', formData);
    onClose();
  };

  const handleClose = (): void => {
    console.log('Modal close requested');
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
            transition={{ 
              duration: 0.3,
              ease: "easeOut"
            }}
            className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <button
                onClick={handleClose}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div className="flex items-center gap-2">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <h2 className="text-lg font-semibold">Kargo Detayları</h2>
              </div>
              <div className="w-10"></div>
            </div>

            <div className="p-4 space-y-6">
              {/* Urgent Delivery Section */}
              <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <div>
                    <div className="font-medium">Acil Teslimat</div>
                    <div className="text-sm text-gray-600">2 saat içinde teslim</div>
                  </div>
                </div>
                <button
                  onClick={() => handleInputChange('urgentDelivery', !formData.urgentDelivery)}
                  className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors ${
                    formData.urgentDelivery ? 'bg-blue-600' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      formData.urgentDelivery ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Cargo Information Section */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  <h3 className="font-semibold">Yük Bilgileri</h3>
                </div>

                <div className="space-y-4">
                  {/* Vehicle Type */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Araç Türü</label>
                    <select
                      value={formData.vehicleType}
                      onChange={(e) => handleInputChange('vehicleType', e.target.value)}
                      className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Araç türünü seçin</option>
                      {vehicleTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>

                  {/* Weight and Volume */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">Ağırlık (kg)</label>
                      <input
                        type="number"
                        value={formData.weight}
                        onChange={(e) => handleInputChange('weight', e.target.value)}
                        placeholder="0"
                        className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">Hacim (m³)</label>
                      <input
                        type="number"
                        value={formData.volume}
                        onChange={(e) => handleInputChange('volume', e.target.value)}
                        placeholder="0"
                        className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {/* Cargo Content */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Yük İçeriği</label>
                    <select
                      value={formData.cargoContent}
                      onChange={(e) => handleInputChange('cargoContent', e.target.value)}
                      className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">İçerik türünü seçin</option>
                      {cargoContents.map(content => (
                        <option key={content} value={content}>{content}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <hr className="border-gray-200" />

              {/* Customer Information Section */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <h3 className="font-semibold">Müşteri Bilgileri</h3>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Gönderen</label>
                    <input
                      type="text"
                      value={formData.senderName}
                      onChange={(e) => handleInputChange('senderName', e.target.value)}
                      placeholder="Adınız Soyadınız"
                      className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500 mb-2"
                    />
                    <input
                      type="tel"
                      value={formData.senderPhone}
                      onChange={(e) => handleInputChange('senderPhone', e.target.value)}
                      placeholder="Telefon"
                      className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Alıcı</label>
                    <input
                      type="text"
                      value={formData.receiverName}
                      onChange={(e) => handleInputChange('receiverName', e.target.value)}
                      placeholder="Alıcı Adı"
                      className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500 mb-2"
                    />
                    <input
                      type="tel"
                      value={formData.receiverPhone}
                      onChange={(e) => handleInputChange('receiverPhone', e.target.value)}
                      placeholder="Telefon"
                      className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-gray-200" />

              {/* Delivery Timing Section */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <h3 className="font-semibold">Teslimat Zamanlaması</h3>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Tarih</label>
                    <input
                      type="date"
                      value={formData.deliveryDate}
                      onChange={(e) => handleInputChange('deliveryDate', e.target.value)}
                      className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Saat</label>
                    <select
                      value={formData.deliveryTime}
                      onChange={(e) => handleInputChange('deliveryTime', e.target.value)}
                      className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Saat seçin</option>
                      {timeSlots.map(time => (
                        <option key={time} value={time}>{time}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <hr className="border-gray-200" />

              {/* Multi-Point Delivery Section */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <h3 className="font-semibold">Çok Noktalı Teslimat</h3>
                </div>

                <div className="space-y-3">
                  {deliveryPoints.map((point, index) => (
                    <div key={point.id} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: point.color }}
                      />
                      <span className="flex-1">{point.address}</span>
                      {deliveryPoints.length > 1 && (
                        <button
                          onClick={() => removeDeliveryPoint(point.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                  
                  <button
                    onClick={addDeliveryPoint}
                    className="w-full p-3 border border-gray-200 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Teslimat Noktası Ekle
                  </button>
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
                <button
                  onClick={() => handleInputChange('cargoInsurance', !formData.cargoInsurance)}
                  className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors ${
                    formData.cargoInsurance ? 'bg-blue-600' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      formData.cargoInsurance ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <hr className="border-gray-200" />

              {/* Documents Section */}
              <div>
                <h3 className="font-semibold mb-4">Belgeler</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Belge Yükle
                  </button>
                  <button className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Fotoğraf
                  </button>
                </div>
              </div>

              <hr className="border-gray-200" />

              {/* Special Requests */}
              <div>
                <label className="block text-sm text-gray-600 mb-2">Özel Talepler / Not</label>
                <textarea
                  value={formData.specialRequests}
                  onChange={(e) => handleInputChange('specialRequests', e.target.value)}
                  placeholder="Özel talimatlarınızı buraya yazın (kat, kapı kodu, vb.)"
                  rows={3}
                  className="w-full p-3 bg-gray-100 rounded-lg border-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              {/* Estimated Price */}
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Tahmini Fiyat:</span>
                  <span className="text-2xl font-bold text-blue-600">₺{calculateEstimatedPrice()}</span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                onClick={handleSubmit}
                className="w-full bg-blue-600 text-white py-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Araç Çağır
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CargoModal; 