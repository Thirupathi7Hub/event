import express from 'express';
import Testimonial from '../models/Testimonial.js';

const router = express.Router();

// @desc    Get all approved testimonials
// @route   GET /api/testimonials
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { featured, eventType, limit = 20, page = 1 } = req.query;
    
    // Build filter object
    const filter = { isApproved: true };
    
    if (featured === 'true') {
      filter.isFeatured = true;
    }
    
    if (eventType && eventType !== 'all') {
      filter.eventType = eventType;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const testimonials = await Testimonial.find(filter)
      .sort({ displayOrder: 1, overallRating: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('-__v');

    const total = await Testimonial.countDocuments(filter);

    res.json({
      success: true,
      data: testimonials,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get testimonials error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching testimonials'
    });
  }
});

// @desc    Get featured testimonials
// @route   GET /api/testimonials/featured
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 6;
    
    const featuredTestimonials = await Testimonial.getFeaturedTestimonials(limit);

    res.json({
      success: true,
      data: featuredTestimonials,
      count: featuredTestimonials.length
    });

  } catch (error) {
    console.error('Get featured testimonials error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching featured testimonials'
    });
  }
});

// @desc    Get testimonials by event type
// @route   GET /api/testimonials/event-type/:eventType
// @access  Public
router.get('/event-type/:eventType', async (req, res) => {
  try {
    const { eventType } = req.params;
    const limit = parseInt(req.query.limit) || 10;

    const validEventTypes = ['wedding', 'corporate', 'birthday', 'anniversary', 'other'];
    
    if (!validEventTypes.includes(eventType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid event type. Must be one of: ${validEventTypes.join(', ')}`
      });
    }

    const testimonials = await Testimonial.getByEventType(eventType, limit);

    res.json({
      success: true,
      data: testimonials,
      eventType: eventType,
      count: testimonials.length
    });

  } catch (error) {
    console.error('Get testimonials by event type error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching testimonials by event type'
    });
  }
});

// @desc    Get testimonial statistics
// @route   GET /api/testimonials/stats/overview
// @access  Public
router.get('/stats/overview', async (req, res) => {
  try {
    const totalTestimonials = await Testimonial.countDocuments({ isApproved: true });
    const featuredTestimonials = await Testimonial.countDocuments({ 
      isApproved: true, 
      isFeatured: true 
    });

    const averageRatingResult = await Testimonial.getAverageRating();
    const averageRating = averageRatingResult.length > 0 ? averageRatingResult[0].averageRating : 0;
    const totalReviews = averageRatingResult.length > 0 ? averageRatingResult[0].totalReviews : 0;

    const ratingDistribution = await Testimonial.aggregate([
      { $match: { isApproved: true } },
      {
        $group: {
          _id: '$overallRating',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } }
    ]);

    const eventTypeDistribution = await Testimonial.aggregate([
      { $match: { isApproved: true } },
      {
        $group: {
          _id: '$eventType',
          count: { $sum: 1 },
          averageRating: { $avg: '$overallRating' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        total: totalTestimonials,
        featured: featuredTestimonials,
        averageRating: Math.round(averageRating * 10) / 10,
        totalReviews,
        ratingDistribution,
        eventTypeDistribution
      }
    });

  } catch (error) {
    console.error('Get testimonial stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching testimonial statistics'
    });
  }
});

// @desc    Submit a new testimonial
// @route   POST /api/testimonials
// @access  Public
router.post('/', async (req, res) => {
  try {
    const {
      clientName,
      clientEmail,
      eventType,
      eventDate,
      testimonialText,
      overallRating,
      categoryRatings
    } = req.body;

    // Validate required fields
    if (!clientName || !eventType || !testimonialText || !overallRating) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: name, event type, testimonial text, and rating'
      });
    }

    // Validate rating
    if (overallRating < 1 || overallRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    // Create testimonial (initially not approved)
    const testimonial = new Testimonial({
      clientName,
      clientEmail,
      eventType,
      eventDate: eventDate ? new Date(eventDate) : new Date(),
      testimonialText,
      overallRating,
      categoryRatings,
      isApproved: false // Requires admin approval
    });

    const savedTestimonial = await testimonial.save();

    res.status(201).json({
      success: true,
      message: 'Thank you for your testimonial! It will be reviewed before publishing.',
      data: {
        testimonialId: savedTestimonial._id,
        clientName: savedTestimonial.clientName,
        status: 'pending review'
      }
    });

  } catch (error) {
    console.error('Create testimonial error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while submitting testimonial'
    });
  }
});

// @desc    Get testimonial by ID
// @route   GET /api/testimonials/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const testimonial = await Testimonial.findOne({ 
      _id: req.params.id, 
      isApproved: true 
    });

    if (!testimonial) {
      return res.status(404).json({
        success: false,
        message: 'Testimonial not found or not approved'
      });
    }

    res.json({
      success: true,
      data: testimonial
    });

  } catch (error) {
    console.error('Get testimonial error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid testimonial ID'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while fetching testimonial'
    });
  }
});

export default router;