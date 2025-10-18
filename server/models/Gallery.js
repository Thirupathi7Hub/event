import mongoose from 'mongoose';

const gallerySchema = new mongoose.Schema({
  // Image Information
  title: {
    type: String,
    required: [true, 'Image title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    maxlength: [300, 'Description cannot exceed 300 characters']
  },
  
  // Image URLs
  imageUrl: {
    type: String,
    required: [true, 'Image URL is required']
  },
  thumbnailUrl: String,
  
  // Categorization
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['wedding', 'corporate', 'birthday', 'anniversary', 'venue', 'decoration', 'food'],
    default: 'wedding'
  },
  tags: [String],
  
  // Event Details (if applicable)
  eventType: String,
  eventDate: Date,
  venue: String,
  
  // Display Properties
  displayOrder: {
    type: Number,
    default: 0
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Technical Details
  imageSize: Number, // in bytes
  dimensions: {
    width: Number,
    height: Number
  },
  format: String, // jpg, png, etc.
  
  // SEO & Metadata
  altText: String,
  caption: String,
  
  // Analytics
  viewCount: {
    type: Number,
    default: 0
  },
  likeCount: {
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
gallerySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes for better performance
gallerySchema.index({ category: 1, isActive: 1 });
gallerySchema.index({ isFeatured: 1 });
gallerySchema.index({ createdAt: -1 });
gallerySchema.index({ tags: 1 });

// Virtual for image dimensions ratio
gallerySchema.virtual('aspectRatio').get(function() {
  if (this.dimensions && this.dimensions.width && this.dimensions.height) {
    return (this.dimensions.width / this.dimensions.height).toFixed(2);
  }
  return 1;
});

// Instance method to increment view count
gallerySchema.methods.incrementViewCount = function() {
  this.viewCount += 1;
  return this.save();
};

// Static method to get featured images
gallerySchema.statics.getFeaturedImages = function() {
  return this.find({ 
    isFeatured: true, 
    isActive: true 
  }).sort({ displayOrder: 1, createdAt: -1 }).limit(12);
};

// Static method to get images by category
gallerySchema.statics.getByCategory = function(category, limit = 20) {
  return this.find({ 
    category: category, 
    isActive: true 
  }).sort({ displayOrder: 1, createdAt: -1 }).limit(limit);
};

// Static method to get random images for showcase
gallerySchema.statics.getRandomShowcase = function(limit = 8) {
  return this.aggregate([
    { $match: { isActive: true } },
    { $sample: { size: limit } },
    { $sort: { displayOrder: 1 } }
  ]);
};

const Gallery = mongoose.model('Gallery', gallerySchema);

export default Gallery;