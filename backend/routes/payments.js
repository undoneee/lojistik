const express = require('express');
const { body, validationResult } = require('express-validator');
const Trip = require('../models/Trip');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/payments/process/:tripId
// @desc    Process payment for a trip
// @access  Private
router.post('/process/:tripId', [
  body('method')
    .isIn(['cash', 'card', 'online'])
    .withMessage('Geçersiz ödeme yöntemi'),
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Geçerli bir tutar giriniz')
], auth, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { method, amount } = req.body;
    const tripId = req.params.tripId;

    const trip = await Trip.findById(tripId);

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
        message: 'Bu yolculuk için ödeme yapma yetkiniz yok'
      });
    }

    // Check if trip is completed
    if (trip.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Sadece tamamlanan yolculuklar için ödeme yapılabilir'
      });
    }

    // Check if payment is already completed
    if (trip.payment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Bu yolculuk için ödeme zaten yapılmış'
      });
    }

    // Validate amount
    if (amount !== trip.pricing.totalPrice) {
      return res.status(400).json({
        success: false,
        message: 'Ödeme tutarı yolculuk tutarı ile eşleşmiyor'
      });
    }

    // Simulate payment processing
    const paymentResult = await processPayment(method, amount, trip);

    if (paymentResult.success) {
      // Update trip payment status
      trip.payment.method = method;
      trip.payment.status = 'completed';
      trip.payment.transactionId = paymentResult.transactionId;
      trip.payment.paidAt = new Date();
      await trip.save();

      res.json({
        success: true,
        message: 'Ödeme başarıyla tamamlandı',
        data: {
          payment: trip.payment,
          transactionId: paymentResult.transactionId
        }
      });
    } else {
      // Update trip payment status to failed
      trip.payment.status = 'failed';
      await trip.save();

      res.status(400).json({
        success: false,
        message: 'Ödeme işlemi başarısız',
        error: paymentResult.error
      });
    }

  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   GET /api/payments/history
// @desc    Get payment history
// @access  Private
router.get('/history', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    const query = { user: req.user.id };
    if (status) {
      query['payment.status'] = status;
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: '-createdAt',
      populate: [
        { path: 'user', select: 'name phone' },
        { path: 'driver', select: 'name phone avatar' }
      ]
    };

    const trips = await Trip.paginate(query, options);

    // Format payment history
    const paymentHistory = trips.docs.map(trip => ({
      id: trip._id,
      tripId: trip._id,
      amount: trip.pricing.totalPrice,
      method: trip.payment.method,
      status: trip.payment.status,
      transactionId: trip.payment.transactionId,
      paidAt: trip.payment.paidAt,
      tripDetails: {
        pickup: trip.pickup.address,
        destination: trip.destination.address,
        vehicleType: trip.vehicleType,
        status: trip.status
      }
    }));

    res.json({
      success: true,
      data: {
        payments: paymentHistory,
        pagination: {
          page: trips.page,
          limit: trips.limit,
          totalPages: trips.totalPages,
          totalDocs: trips.totalDocs
        }
      }
    });

  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   GET /api/payments/statistics
// @desc    Get payment statistics
// @access  Private
router.get('/statistics', auth, async (req, res) => {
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

    const stats = await Trip.aggregate([
      {
        $match: {
          user: req.user._id,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$payment.status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$pricing.totalPrice' }
        }
      }
    ]);

    const paymentStats = {
      total: 0,
      completed: 0,
      pending: 0,
      failed: 0,
      totalAmount: 0,
      completedAmount: 0
    };

    stats.forEach(stat => {
      paymentStats.total += stat.count;
      paymentStats.totalAmount += stat.totalAmount;

      switch (stat._id) {
        case 'completed':
          paymentStats.completed = stat.count;
          paymentStats.completedAmount = stat.totalAmount;
          break;
        case 'pending':
          paymentStats.pending = stat.count;
          break;
        case 'failed':
          paymentStats.failed = stat.count;
          break;
      }
    });

    res.json({
      success: true,
      data: { statistics: paymentStats }
    });

  } catch (error) {
    console.error('Get payment statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// @route   POST /api/payments/refund/:tripId
// @desc    Request refund for a trip
// @access  Private
router.post('/refund/:tripId', [
  body('reason')
    .isLength({ min: 10, max: 500 })
    .withMessage('İade sebebi 10-500 karakter arasında olmalıdır')
], auth, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { reason } = req.body;
    const tripId = req.params.tripId;

    const trip = await Trip.findById(tripId);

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
        message: 'Bu yolculuk için iade talebinde bulunma yetkiniz yok'
      });
    }

    // Check if payment is completed
    if (trip.payment.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Sadece ödenmiş yolculuklar için iade talep edilebilir'
      });
    }

    // Check if refund is already requested
    if (trip.payment.status === 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'Bu yolculuk için iade zaten talep edilmiş'
      });
    }

    // Simulate refund processing
    const refundResult = await processRefund(trip.payment.transactionId, trip.pricing.totalPrice);

    if (refundResult.success) {
      // Update trip payment status
      trip.payment.status = 'refunded';
      await trip.save();

      res.json({
        success: true,
        message: 'İade talebi başarıyla işlendi',
        data: {
          refundId: refundResult.refundId,
          amount: trip.pricing.totalPrice
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'İade işlemi başarısız',
        error: refundResult.error
      });
    }

  } catch (error) {
    console.error('Request refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Sunucu hatası'
    });
  }
});

// Helper function to simulate payment processing
async function processPayment(method, amount, trip) {
  // Simulate payment processing delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Simulate payment success/failure
  const success = Math.random() > 0.1; // 90% success rate

  if (success) {
    return {
      success: true,
      transactionId: `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  } else {
    return {
      success: false,
      error: 'Ödeme işlemi başarısız oldu. Lütfen tekrar deneyin.'
    };
  }
}

// Helper function to simulate refund processing
async function processRefund(transactionId, amount) {
  // Simulate refund processing delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Simulate refund success/failure
  const success = Math.random() > 0.05; // 95% success rate

  if (success) {
    return {
      success: true,
      refundId: `REF_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  } else {
    return {
      success: false,
      error: 'İade işlemi başarısız oldu. Lütfen müşteri hizmetleri ile iletişime geçin.'
    };
  }
}

module.exports = router; 