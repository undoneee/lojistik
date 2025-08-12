const express = require('express');
const { body, validationResult } = require('express-validator');
const Trip = require('../models/Trip');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/trips
// @desc    Create new trip
// @access  Private
router.post('/', [
  body('vehicleType')
    .isIn(['kamyonet', 'kamyon', 'tir'])
    .withMessage('Geçersiz araç tipi'),
  body('pickup.address')
    .notEmpty()
    .withMessage('Alış adresi gereklidir'),
  body('pickup.coordinates')
    .isArray({ min: 2, max: 2 })
    .withMessage('Alış koordinatları gereklidir'),
  body('destination.address')
    .notEmpty()
    .withMessage('Varış adresi gereklidir'),
  body('destination.coordinates')
    .isArray({ min: 2, max: 2 })
    .withMessage('Varış koordinatları gereklidir'),
  body('cargo')
    .isIn(['yük', 'eşya', 'mobilya', 'elektronik', 'gıda', 'diğer'])
    .withMessage('Geçersiz yük tipi'),
  body('weight')
    .isFloat({ min: 0.1 })
    .withMessage('Ağırlık en az 0.1 kg olmalıdır'),
  body('dimensions.length')
    .isFloat({ min: 0.1 })
    .withMessage('Uzunluk gereklidir'),
  body('dimensions.width')
    .isFloat({ min: 0.1 })
    .withMessage('Genişlik gereklidir'),
  body('dimensions.height')
    .isFloat({ min: 0.1 })
    .withMessage('Yükseklik gereklidir')
], auth, async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const {
      vehicleType,
      pickup,
      destination,
      cargo,
      weight,
      dimensions,
      specialRequirements,
      scheduledTime,
      notes
    } = req.body;

    // Calculate distance (simplified - in real app use Google Maps API)
    const distance = calculateDistance(
      pickup.coordinates[1], pickup.coordinates[0],
      destination.coordinates[1], destination.coordinates[0]
    );

    // Calculate estimated duration (simplified)
    const estimatedDuration = Math.round(distance * 2); // 2 minutes per km

    // Calculate pricing
    const pricing = calculatePricing(vehicleType, distance, weight, specialRequirements);

    // Create trip
    const trip = await Trip.create({
      user: req.user.id,
      vehicleType,
      pickup: {
        location: {
          type: 'Point',
          coordinates: pickup.coordinates
        },
        address: pickup.address,
        instructions: pickup.instructions,
        contactPhone: pickup.contactPhone
      },
      destination: {
        location: {
          type: 'Point',
          coordinates: destination.coordinates
        },
        address: destination.address,
        instructions: destination.instructions,
        contactPhone: destination.contactPhone
      },
      cargo,
      weight,
      dimensions,
      specialRequirements: specialRequirements || [],
      distance,
      estimatedDuration,
      pricing,
      scheduledTime: scheduledTime || null,
      notes: {
        user: notes?.user || null
      }
    });

    // Populate user data
    await trip.populate('user', 'name phone');

    res.status(201).json({
      success: true,
      message: 'Yolculuk talebi oluşturuldu',
      data: { trip }
    });

  } catch (error) {
    console.error('Create trip error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   GET /api/trips
// @desc    Get user trips
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 10, sort = '-createdAt' } = req.query;

    const query = { user: req.user.id };
    if (status) {
      query.status = status;
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort,
      populate: [
        { path: 'user', select: 'name phone' },
        { path: 'driver', select: 'name phone avatar' }
      ]
    };

    const trips = await Trip.paginate(query, options);

    res.json({
      success: true,
      data: trips
    });

  } catch (error) {
    console.error('Get trips error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   GET /api/trips/:id
// @desc    Get single trip
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('user', 'name phone')
      .populate('driver', 'name phone avatar');

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Yolculuk bulunamadı'
      });
    }

    // Check if user owns this trip or is the driver
    if (trip.user._id.toString() !== req.user.id && 
        (!trip.driver || trip.driver._id.toString() !== req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Bu yolculuğa erişim yetkiniz yok'
      });
    }

    res.json({
      success: true,
      data: { trip }
    });

  } catch (error) {
    console.error('Get trip error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   PUT /api/trips/:id/cancel
// @desc    Cancel trip
// @access  Private
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Yolculuk bulunamadı'
      });
    }

    // Check if user owns this trip
    if (trip.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bu yolculuğu iptal etme yetkiniz yok'
      });
    }

    // Check if trip can be cancelled
    if (!trip.canBeCancelled) {
      return res.status(400).json({
        success: false,
        message: 'Bu yolculuk artık iptal edilemez'
      });
    }

    await trip.updateStatus('cancelled', { reason: 'user_cancelled' });

    res.json({
      success: true,
      message: 'Yolculuk iptal edildi',
      data: { trip }
    });

  } catch (error) {
    console.error('Cancel trip error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   POST /api/trips/:id/rate
// @desc    Rate trip
// @access  Private
router.post('/:id/rate', [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Puan 1-5 arasında olmalıdır'),
  body('review')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Yorum 500 karakterden uzun olamaz')
], auth, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { rating, review } = req.body;

    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Yolculuk bulunamadı'
      });
    }

    // Check if user owns this trip
    if (trip.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bu yolculuğu puanlama yetkiniz yok'
      });
    }

    // Check if trip is completed
    if (trip.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Sadece tamamlanan yolculuklar puanlanabilir'
      });
    }

    // Check if already rated
    if (trip.rating.userRating) {
      return res.status(400).json({
        success: false,
        message: 'Bu yolculuk zaten puanlanmış'
      });
    }

    // Update trip rating
    trip.rating.userRating = rating;
    trip.rating.userReview = review;
    await trip.save();

    // Update driver stats if driver exists
    if (trip.driver) {
      const driver = await User.findById(trip.driver);
      if (driver) {
        await driver.updateStats(trip.pricing.totalPrice, rating);
      }
    }

    res.json({
      success: true,
      message: 'Yolculuk puanlandı',
      data: { trip }
    });

  } catch (error) {
    console.error('Rate trip error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   GET /api/trips/stats
// @desc    Get trip statistics
// @access  Private
router.get('/stats', auth, async (req, res) => {
  try {
    const { timeRange = '30d' } = req.query;

    const stats = await Trip.getStats(req.user.id, timeRange);

    res.json({
      success: true,
      data: { stats: stats[0] || {} }
    });

  } catch (error) {
    console.error('Get trip stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// Helper function to calculate distance
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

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
    currency: 'TRY'
  };
}

module.exports = router; 