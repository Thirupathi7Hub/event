import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  // Client Information
  clientName: {
    type: String,
    required: [true, 'Client name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  clientEmail: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  clientPhone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  
  // Event Details
  eventType: {
    type: String,
    required: [true, 'Event type is required'],
    enum: ['wedding', 'corporate', 'birthday', 'anniversary', 'other'],
    default: 'other'
  },
  eventDate: {
    type: Date,
    required: [true, 'Event date is required'],
    validate: {
      validator: function(date) {
        return date > new Date();
      },
      message: 'Event date must be in the future'
    }
  },
  guestCount: {
    type: Number,
    min: [1, 'Guest count must be at least 1'],
    max: [1000, 'Guest count cannot exceed 1000']
  },
  
  // Package Information
  selectedPackage: {
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Combo'
    },
    packageName: String,
    packagePrice: Number
  },
  
  // Custom Requirements
  customRequirements: {
    type: String,
    maxlength: [1000, 'Requirements cannot exceed 1000 characters']
  },
  
  // Budget Information
  budgetRange: {
    type: String,
    enum: ['5000-10000', '10000-25000', '25000-50000', '50000+', 'custom']
  },
  customBudget: Number,
  
  // Status Tracking
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  
  // Admin Notes
  adminNotes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  
  // Communication Log
  communication: [{
    type: {
      type: String,
      enum: ['email', 'call', 'meeting', 'note']
    },
    message: String,
    date: {
      type: Date,
      default: Date.now
    },
    by: String // admin name or system
  }],
  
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
bookingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for better query performance
bookingSchema.index({ eventDate: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ clientEmail: 1 });
bookingSchema.index({ createdAt: -1 });

// Virtual for formatted event date
bookingSchema.virtual('formattedEventDate').get(function() {
  return this.eventDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
});

// Instance method to check if booking is upcoming
bookingSchema.methods.isUpcoming = function() {
  return this.eventDate > new Date() && this.status !== 'cancelled';
};

// Static method to get pending bookings
bookingSchema.statics.getPendingBookings = function() {
  return this.find({ status: 'pending' }).sort({ createdAt: -1 });
};

const Booking = mongoose.model('Booking', bookingSchema);

export default Booking;