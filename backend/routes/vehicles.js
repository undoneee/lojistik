const express = require('express');
const router = express.Router();

// @route   GET /api/vehicles/types
// @desc    Get vehicle types
// @access  Public
router.get('/types', (req, res) => {
  const vehicleTypes = [
    {
      id: 'kamyonet',
      name: 'Kamyonet',
      description: '1-2 ton yük kapasitesi',
      capacity: '1-2 ton',
      basePrice: 50,
      distancePrice: 2, // TL per km
      weightPrice: 0.5, // TL per kg
      icon: 'fas fa-truck',
      features: ['Küçük yükler', 'Hızlı teslimat', 'Şehir içi']
    },
    {
      id: 'kamyon',
      name: 'Kamyon',
      description: '5-10 ton yük kapasitesi',
      capacity: '5-10 ton',
      basePrice: 120,
      distancePrice: 3, // TL per km
      weightPrice: 0.3, // TL per kg
      icon: 'fas fa-truck-moving',
      features: ['Orta boy yükler', 'Uzun mesafe', 'Endüstriyel']
    },
    {
      id: 'tir',
      name: 'TIR',
      description: '20+ ton yük kapasitesi',
      capacity: '20+ ton',
      basePrice: 300,
      distancePrice: 4, // TL per km
      weightPrice: 0.2, // TL per kg
      icon: 'fas fa-truck-loading',
      features: ['Büyük yükler', 'Uluslararası', 'Konteyner']
    }
  ];

  res.json({
    success: true,
    data: { vehicleTypes }
  });
});

// @route   GET /api/vehicles/pricing
// @desc    Calculate vehicle pricing
// @access  Public
router.get('/pricing', (req, res) => {
  const { vehicleType, distance, weight, specialRequirements = [] } = req.query;

  if (!vehicleType || !distance || !weight) {
    return res.status(400).json({
      success: false,
      message: 'Araç tipi, mesafe ve ağırlık gereklidir'
    });
  }

  const pricing = calculatePricing(vehicleType, parseFloat(distance), parseFloat(weight), specialRequirements);

  res.json({
    success: true,
    data: { pricing }
  });
});

// @route   GET /api/vehicles/availability
// @desc    Check vehicle availability
// @access  Public
router.get('/availability', (req, res) => {
  const { vehicleType, location } = req.query;

  // Simulate availability check
  const availability = {
    available: Math.random() > 0.3, // 70% chance of availability
    estimatedWaitTime: Math.floor(Math.random() * 15) + 5, // 5-20 minutes
    nearbyDrivers: Math.floor(Math.random() * 10) + 1, // 1-10 drivers
    vehicleType,
    location
  };

  res.json({
    success: true,
    data: { availability }
  });
});

// Helper function to calculate pricing
function calculatePricing(vehicleType, distance, weight, specialRequirements = []) {
  let basePrice = 0;
  let distancePrice = 0;
  let weightPrice = 0;
  let specialPrice = 0;

  // Base prices by vehicle type
  switch (vehicleType) {
    case 'kamyonet':
      basePrice = 50;
      distancePrice = distance * 2; // 2 TL per km
      weightPrice = weight * 0.5; // 0.5 TL per kg
      break;
    case 'kamyon':
      basePrice = 120;
      distancePrice = distance * 3; // 3 TL per km
      weightPrice = weight * 0.3; // 0.3 TL per kg
      break;
    case 'tir':
      basePrice = 300;
      distancePrice = distance * 4; // 4 TL per km
      weightPrice = weight * 0.2; // 0.2 TL per kg
      break;
    default:
      return null;
  }

  // Special requirements pricing
  specialRequirements.forEach(req => {
    switch (req) {
      case 'soğuk_taşıma':
        specialPrice += 50;
        break;
      case 'hassas_yük':
        specialPrice += 30;
        break;
      case 'hızlı_teslimat':
        specialPrice += 40;
        break;
      case 'sigortalı':
        specialPrice += 25;
        break;
      case 'paketleme':
        specialPrice += 20;
        break;
    }
  });

  const totalPrice = basePrice + distancePrice + weightPrice + specialPrice;

  return {
    basePrice,
    distancePrice: Math.round(distancePrice),
    weightPrice: Math.round(weightPrice),
    specialPrice,
    totalPrice: Math.round(totalPrice),
    currency: 'TRY',
    breakdown: {
      base: basePrice,
      distance: Math.round(distancePrice),
      weight: Math.round(weightPrice),
      special: specialPrice
    }
  };
}

module.exports = router; 