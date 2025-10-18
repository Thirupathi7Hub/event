import express from 'express';
import Gallery from '../models/Gallery.js';

const router = express.Router();

// @desc    Get all gallery images
// @route   GET /api/gallery
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category, featured, limit = 20, page = 1 } = req.query;
    
    // Build filter object
    const filter = { isActive: true };
    
    if (category && category !== 'all') {
      filter.category = category;
    }
    
    if (featured === 'true') {
      filter.isFeatured = true;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const gallery = await Gallery.find(filter)
      .sort({ displayOrder: 1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('-__v');

    const total = await Gallery.countDocuments(filter);

    res.json({
      success: true,
      data: gallery,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get gallery error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching gallery images'
    });
  }
});

// @desc    Get featured gallery images
// @route   GET /api/gallery/featured
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 12;
    
    const featuredImages = await Gallery.getFeaturedImages().limit(limit);

    res.json({
      success: true,
      data: featuredImages,
      count: featuredImages.length
    });

  } catch (error) {
    console.error('Get featured gallery error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching featured images'
    });
  }
});

// @desc    Get gallery images by category
// @route   GET /api/gallery/category/:category
// @access  Public
router.get('/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const limit = parseInt(req.query.limit) || 20;

    const validCategories = ['wedding', 'corporate', 'birthday', 'anniversary', 'venue', 'decoration', 'food'];
    
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${validCategories.join(', ')}`
      });
    }

    const images = await Gallery.getByCategory(category, limit);

    res.json({
      success: true,
      data: images,
      category: category,
      count: images.length
    });

  } catch (error) {
    console.error('Get gallery by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching images by category'
    });
  }
});

// @desc    Get random images for showcase
// @route   GET /api/gallery/showcase/random
// @access  Public
router.get('/showcase/random', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 8;
    
    const randomImages = await Gallery.getRandomShowcase(limit);

    res.json({
      success: true,
      data: randomImages,
      count: randomImages.length
    });

  } catch (error) {
    console.error('Get random showcase error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching random images'
    });
  }
});

// @desc    Get gallery image by ID
// @route   GET /api/gallery/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const image = await Gallery.findOne({ 
      _id: req.params.id, 
      isActive: true 
    });

    if (!image) {
      return res.status(404).json({
        success: false,
        message: 'Image not found or inactive'
      });
    }

    // Increment view count
    await image.incrementViewCount();

    res.json({
      success: true,
      data: image
    });

  } catch (error) {
    console.error('Get gallery image error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while fetching image'
    });
  }
});

// @desc    Get gallery categories
// @route   GET /api/gallery/categories/all
// @access  Public
router.get('/categories/all', async (req, res) => {
  try {
    const categories = await Gallery.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          featuredCount: {
            $sum: { $cond: ['$isFeatured', 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      data: categories
    });

  } catch (error) {
    console.error('Get gallery categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching categories'
    });
  }
});

// @desc    Create new gallery image (Admin only)
// @route   POST /api/gallery
// @access  Private/Admin
router.post('/', async (req, res) => {
  try {
    const gallery = new Gallery(req.body);
    const savedGallery = await gallery.save();

    res.status(201).json({
      success: true,
      message: 'Image added to gallery successfully',
      data: savedGallery
    });

  } catch (error) {
    console.error('Create gallery error:', error);
    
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
      message: 'Server error while adding image to gallery'
    });
  }
});

export default router;