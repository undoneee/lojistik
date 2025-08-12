const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Trip = require('../models/Trip');
const { auth, driverAuth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/drivers/nearby-trips
// @desc    Get nearby trips for drivers
// @access  Private (Driver only)
router.get('/nearby-trips', driverAuth, async (req, res) => {
  try {
    const { lat, lng, maxDistance = 10000 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Konum bilgisi gereklidir'
      });
    }

    const coordinates = [parseFloat(lng), parseFloat(lat)];
    const trips = await Trip.findNearby(coordinates, parseInt(maxDistance));

    res.json({
      success: true,
      data: { trips }
    });

  } catch (error) {
    console.error('Get nearby trips error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   POST /api/drivers/accept-trip/:tripId
// @desc    Accept a trip
// @access  Private (Driver only)
router.post('/accept-trip/:tripId', driverAuth, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.tripId);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Yolculuk bulunamadı'
      });
    }

    if (trip.status !== 'pending' && trip.status !== 'searching') {
      return res.status(400).json({
        success: false,
        message: 'Bu yolculuk artık kabul edilemez'
      });
    }

    // Check if driver is already assigned to another active trip
    const activeTrip = await Trip.findOne({
      driver: req.user.id,
      status: { $in: ['accepted', 'arriving', 'arrived', 'in_progress'] }
    });

    if (activeTrip) {
      return res.status(400).json({
        success: false,
        message: 'Zaten aktif bir yolculuğunuz var'
      });
    }

    // Accept the trip
    trip.driver = req.user.id;
    await trip.updateStatus('accepted');

    // Populate user data
    await trip.populate('user', 'name phone');
    await trip.populate('driver', 'name phone avatar');

    res.json({
      success: true,
      message: 'Yolculuk kabul edildi',
      data: { trip }
    });

  } catch (error) {
    console.error('Accept trip error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   PUT /api/drivers/trip-status/:tripId
// @desc    Update trip status
// @access  Private (Driver only)
router.put('/trip-status/:tripId', [
  body('status')
    .isIn(['arriving', 'arrived', 'in_progress', 'completed'])
    .withMessage('Geçersiz durum')
], driverAuth, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { status, location } = req.body;

    const trip = await Trip.findById(req.params.tripId);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Yolculuk bulunamadı'
      });
    }

    // Check if driver owns this trip
    if (trip.driver.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bu yolculuğu güncelleme yetkiniz yok'
      });
    }

    // Update trip status
    await trip.updateStatus(status);

    // Update location if provided
    if (location && location.lat && location.lng) {
      await trip.addTrackingPoint(location.lat, location.lng);
    }

    // Populate data
    await trip.populate('user', 'name phone');
    await trip.populate('driver', 'name phone avatar');

    res.json({
      success: true,
      message: 'Yolculuk durumu güncellendi',
      data: { trip }
    });

  } catch (error) {
    console.error('Update trip status error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   GET /api/drivers/my-trips
// @desc    Get driver's trips
// @access  Private (Driver only)
router.get('/my-trips', driverAuth, async (req, res) => {
  try {
    const { status, page = 1, limit = 10, sort = '-createdAt' } = req.query;

    const query = { driver: req.user.id };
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
    console.error('Get driver trips error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   PUT /api/drivers/location
// @desc    Update driver location
// @access  Private (Driver only)
router.put('/location', [
  body('lat')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Geçerli bir enlem değeri giriniz'),
  body('lng')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Geçerli bir boylam değeri giriniz'),
  body('address')
    .optional()
    .isString()
    .withMessage('Geçerli bir adres giriniz')
], driverAuth, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { lat, lng, address } = req.body;

    const driver = await User.findById(req.user.id);
    await driver.updateLocation(lat, lng, address);

    res.json({
      success: true,
      message: 'Konum güncellendi',
      data: { location: driver.lastLocation }
    });

  } catch (error) {
    console.error('Update driver location error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   GET /api/drivers/earnings
// @desc    Get driver earnings
// @access  Private (Driver only)
router.get('/earnings', driverAuth, async (req, res) => {
  try {
    const { timeRange = '30d' } = req.query;

    const now = new Date();
    let startDate;

    switch (timeRange) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(0);
    }

    const earnings = await Trip.aggregate([
      {
        $match: {
          driver: req.user._id,
          status: 'completed',
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalTrips: { $sum: 1 },
          totalEarnings: { $sum: '$pricing.totalPrice' },
          averageRating: { $avg: '$rating.driverRating' }
        }
      }
    ]);

    const result = earnings[0] || {
      totalTrips: 0,
      totalEarnings: 0,
      averageRating: 0
    };

    res.json({
      success: true,
      data: { earnings: result }
    });

  } catch (error) {
    console.error('Get driver earnings error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

module.exports = router; 