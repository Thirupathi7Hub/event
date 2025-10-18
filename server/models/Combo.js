import mongoose from 'mongoose';

const comboPackageSchema = new mongoose.Schema({
  // Basic Information
  name: {
    type: String,
    required: [true, 'Package name is required'],
    trim: true,
    maxlength: [100, 'Package name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Package description is required'],
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  
  // Pricing
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  originalPrice: {
    type: Number,
    min: [0, 'Original price cannot be negative']
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP']
  },
  
  // Category & Type
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['wedding', 'corporate', 'birthday', 'anniversary', 'all-inclusive'],
    default: 'all-inclusive'
  },
  type: {
    type: String,
    enum: ['basic', 'premium', 'luxury', 'custom'],
    default: 'premium'
  },
  
  // Features & Inclusions
  features: [{
    name: {
      type: String,
      required: true,
      maxlength: [100, 'Feature name too long']
    },
    description: String,
    included: {
      type: Boolean,
      default: true
    }
  }],
  
  // Capacity & Duration
  minGuests: {
    type: Number,
    min: 1,
    default: 50
  },
  maxGuests: {
    type: Number,
    min: 1,
    default: 200
  },
  duration: {
    type: String,
    enum: ['4-hours', '6-hours', '8-hours', 'full-day', 'multi-day'],
    default: 'full-day'
  },
  
  // Visuals
  images: [{
    url: String,
    altText: String,
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  
  // Popularity & Status
  isPopular: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // SEO & Display
  displayOrder: {
    type: Number,
    default: 0
  },
  tags: [String],
  
  // Terms & Conditions
  terms: {
    cancellationPolicy: {
      type: String,
      default: '50% refund if cancelled 30 days before event'
    },
    paymentTerms: {
      type: String,
      default: '50% advance, 50% on event day'
    },
    validity: {
      type: Number, // in days
      default: 365
    }
  },
  
  // Analytics
  viewCount: {
    type: Number,
    default: 0
  },
  bookingCount: {
    type: Number,
    default: 0
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Update updatedAt before saving
comboPackageSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes for better performance
comboPackageSchema.index({ category: 1, isActive: 1 });
comboPackageSchema.index({ price: 1 });
comboPackageSchema.index({ isPopular: 1 });
comboPackageSchema.index({ isActive: 1 });

// Virtual for discount percentage
comboPackageSchema.virtual('discountPercentage').get(function() {
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
  }
  return 0;
});

// Virtual for formatted price
comboPackageSchema.virtual('formattedPrice').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  }).format(this.price);
});

// Instance method to check availability
comboPackageSchema.methods.isAvailable = function() {
  return this.isActive;
};

// Static method to get active packages by category
comboPackageSchema.statics.getActiveByCategory = function(category) {
  return this.find({ 
    category: category, 
    isActive: true 
  }).sort({ displayOrder: 1, price: 1 });
};

// Static method to get popular packages
comboPackageSchema.statics.getPopularPackages = function() {
  return this.find({ 
    isPopular: true, 
    isActive: true 
  }).sort({ displayOrder: 1 });
};

const Combo = mongoose.model('Combo', comboPackageSchema);

export default Combo;