import mongoose from 'mongoose';

const testimonialSchema = new mongoose.Schema({
  // Client Information
  clientName: {
    type: String,
    required: [true, 'Client name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  clientEmail: {
    type: String,
    trim: true,
    lowercase: true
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
    required: [true, 'Event date is required']
  },
  
  // Testimonial Content
  testimonialText: {
    type: String,
    required: [true, 'Testimonial text is required'],
    maxlength: [1000, 'Testimonial cannot exceed 1000 characters']
  },
  
  // Ratings
  overallRating: {
    type: Number,
    required: [true, 'Overall rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5']
  },
  categoryRatings: {
    planning: { type: Number, min: 1, max: 5 },
    execution: { type: Number, min: 1, max: 5 },
    value: { type: Number, min: 1, max: 5 },
    communication: { type: Number, min: 1, max: 5 }
  },
  
  // Media
  clientPhoto: String,
  eventPhotos: [String],
  
  // Display Properties
  isFeatured: {
    type: Boolean,
    default: false
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  displayOrder: {
    type: Number,
    default: 0
  },
  
  // Verification
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDate: Date,
  
  // Social Media
  socialMedia: {
    platform: String,
    handle: String
  },
  
  // Admin
  adminNotes: String,
  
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
testimonialSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes for better performance
testimonialSchema.index({ isApproved: 1, isFeatured: 1 });
testimonialSchema.index({ eventType: 1 });
testimonialSchema.index({ overallRating: -1 });
testimonialSchema.index({ createdAt: -1 });

// Virtual for formatted event date
testimonialSchema.virtual('formattedEventDate').get(function() {
  return this.eventDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long'
  });
});

// Virtual for star rating display
testimonialSchema.virtual('starRating').get(function() {
  return '★'.repeat(this.overallRating) + '☆'.repeat(5 - this.overallRating);
});

// Instance method to calculate average category rating
testimonialSchema.methods.getAverageCategoryRating = function() {
  const ratings = Object.values(this.categoryRatings || {});
  if (ratings.length === 0) return this.overallRating;
  
  const sum = ratings.reduce((acc, rating) => acc + (rating || 0), 0);
  return (sum / ratings.length).toFixed(1);
};

// Static method to get featured testimonials
testimonialSchema.statics.getFeaturedTestimonials = function(limit = 6) {
  return this.find({ 
    isApproved: true, 
    isFeatured: true 
  }).sort({ displayOrder: 1, createdAt: -1 }).limit(limit);
};

// Static method to get testimonials by event type
testimonialSchema.statics.getByEventType = function(eventType, limit = 10) {
  return this.find({ 
    eventType: eventType, 
    isApproved: true 
  }).sort({ overallRating: -1, createdAt: -1 }).limit(limit);
};

// Static method to get average rating
testimonialSchema.statics.getAverageRating = function() {
  return this.aggregate([
    { $match: { isApproved: true } },
    { $group: { 
        _id: null, 
        averageRating: { $avg: '$overallRating' },
        totalReviews: { $sum: 1 }
    }}
  ]);
};

const Testimonial = mongoose.model('Testimonial', testimonialSchema);

export default Testimonial;