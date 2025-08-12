const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const tripSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  vehicleType: {
    type: String,
    enum: ['kamyonet', 'kamyon', 'tir'],
    required: true
  },
  status: {
    type: String,
    enum: [
      'pending',      // Beklemede
      'searching',    // Sürücü aranıyor
      'accepted',     // Kabul edildi
      'arriving',     // Sürücü geliyor
      'arrived',      // Sürücü geldi
      'in_progress',  // Yolda
      'completed',    // Tamamlandı
      'cancelled',    // İptal edildi
      'expired'       // Süresi doldu
    ],
    default: 'pending'
  },
  pickup: {
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        required: true
      }
    },
    address: {
      type: String,
      required: true
    },
    instructions: String,
    contactPhone: String
  },
  destination: {
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        required: true
      }
    },
    address: {
      type: String,
      required: true
    },
    instructions: String,
    contactPhone: String
  },
  cargo: {
    type: String,
    required: true,
    enum: ['yük', 'eşya', 'mobilya', 'elektronik', 'gıda', 'diğer']
  },
  weight: {
    type: Number,
    required: true,
    min: [0.1, 'Ağırlık en az 0.1 kg olmalıdır']
  },
  dimensions: {
    length: { type: Number, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true }
  },
  specialRequirements: [{
    type: String,
    enum: ['soğuk_taşıma', 'hassas_yük', 'hızlı_teslimat', 'sigortalı', 'paketleme']
  }],
  pricing: {
    basePrice: {
      type: Number,
      required: true
    },
    distancePrice: {
      type: Number,
      default: 0
    },
    weightPrice: {
      type: Number,
      default: 0
    },
    specialPrice: {
      type: Number,
      default: 0
    },
    totalPrice: {
      type: Number,
      required: true
    },
    currency: {
      type: String,
      default: 'TRY'
    }
  },
  distance: {
    type: Number, // kilometers
    required: true
  },
  estimatedDuration: {
    type: Number, // minutes
    required: true
  },
  actualDuration: {
    type: Number, // minutes
    default: null
  },
  scheduledTime: {
    type: Date,
    default: null
  },
  acceptedAt: {
    type: Date,
    default: null
  },
  startedAt: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  cancelledAt: {
    type: Date,
    default: null
  },
  cancellationReason: {
    type: String,
    enum: ['user_cancelled', 'driver_cancelled', 'no_driver_available', 'system_cancelled'],
    default: null
  },
  rating: {
    userRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    driverRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    userReview: String,
    driverReview: String
  },
  payment: {
    method: {
      type: String,
      enum: ['cash', 'card', 'online'],
      default: 'cash'
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    transactionId: String,
    paidAt: Date
  },
  tracking: {
    currentLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: [Number]
    },
    route: [{
      location: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point'
        },
        coordinates: [Number]
      },
      timestamp: {
        type: Date,
        default: Date.now
      }
    }]
  },
  notes: {
    user: String,
    driver: String,
    system: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
tripSchema.index({ 'pickup.location.coordinates': '2dsphere' });
tripSchema.index({ 'destination.location.coordinates': '2dsphere' });
tripSchema.index({ status: 1, createdAt: -1 });
tripSchema.index({ user: 1, createdAt: -1 });
tripSchema.index({ driver: 1, createdAt: -1 });

// Virtual for trip duration
tripSchema.virtual('duration').get(function() {
  if (this.startedAt && this.completedAt) {
    return Math.round((this.completedAt - this.startedAt) / (1000 * 60)); // minutes
  }
  return null;
});

// Virtual for is active
tripSchema.virtual('isActive').get(function() {
  return ['pending', 'searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(this.status);
});

// Virtual for can be cancelled
tripSchema.virtual('canBeCancelled').get(function() {
  return ['pending', 'searching', 'accepted', 'arriving'].includes(this.status);
});

// Pre-save middleware to calculate total price
tripSchema.pre('save', function(next) {
  if (this.isModified('pricing.basePrice') || this.isModified('pricing.distancePrice') || 
      this.isModified('pricing.weightPrice') || this.isModified('pricing.specialPrice')) {
    this.pricing.totalPrice = 
      this.pricing.basePrice + 
      this.pricing.distancePrice + 
      this.pricing.weightPrice + 
      this.pricing.specialPrice;
  }
  next();
});

// Method to update status
tripSchema.methods.updateStatus = function(newStatus, additionalData = {}) {
  this.status = newStatus;
  
  // Update timestamps based on status
  switch (newStatus) {
    case 'accepted':
      this.acceptedAt = new Date();
      break;
    case 'in_progress':
      this.startedAt = new Date();
      break;
    case 'completed':
      this.completedAt = new Date();
      this.actualDuration = this.startedAt ? 
        Math.round((new Date() - this.startedAt) / (1000 * 60)) : null;
      break;
    case 'cancelled':
      this.cancelledAt = new Date();
      this.cancellationReason = additionalData.reason;
      break;
  }
  
  return this.save();
};

// Method to add tracking point
tripSchema.methods.addTrackingPoint = function(lat, lng) {
  this.tracking.currentLocation.coordinates = [lng, lat];
  this.tracking.route.push({
    location: {
      type: 'Point',
      coordinates: [lng, lat]
    },
    timestamp: new Date()
  });
  
  return this.save();
};

// Static method to find nearby trips
tripSchema.statics.findNearby = function(coordinates, maxDistance = 10000) {
  return this.find({
    'pickup.location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: coordinates
        },
        $maxDistance: maxDistance
      }
    },
    status: { $in: ['pending', 'searching'] }
  }).populate('user', 'name phone');
};

// Static method to get trip statistics
tripSchema.statics.getStats = function(userId, timeRange = '30d') {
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
  
  return this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: null,
        totalTrips: { $sum: 1 },
        totalSpent: { $sum: '$pricing.totalPrice' },
        completedTrips: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        cancelledTrips: {
          $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
        },
        averageRating: { $avg: '$rating.userRating' }
      }
    }
  ]);
};

// Add pagination plugin
tripSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Trip', tripSchema); 