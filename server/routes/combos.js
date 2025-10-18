import express from 'express';
import Combo from '../models/Combo.js';

const router = express.Router();

// @desc    Get all active combo packages
// @route   GET /api/combos
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category, type, featured, limit = 20, page = 1 } = req.query;
    
    // Build filter object
    const filter = { isActive: true };
    
    if (category && category !== 'all') {
      filter.category = category;
    }
    
    if (type) {
      filter.type = type;
    }
    
    if (featured === 'true') {
      filter.isPopular = true;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const combos = await Combo.find(filter)
      .sort({ displayOrder: 1, price: 1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('-__v');

    const total = await Combo.countDocuments(filter);

    res.json({
      success: true,
      data: combos,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get combos error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching packages'
    });
  }
});

// @desc    Get combo package by ID
// @route   GET /api/combos/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const combo = await Combo.findOne({ 
      _id: req.params.id, 
      isActive: true 
    });

    if (!combo) {
      return res.status(404).json({
        success: false,
        message: 'Package not found or inactive'
      });
    }

    // Increment view count
    combo.viewCount += 1;
    await combo.save();

    res.json({
      success: true,
      data: combo
    });

  } catch (error) {
    console.error('Get combo error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid package ID'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while fetching package'
    });
  }
});

// @desc    Get popular combo packages
// @route   GET /api/combos/featured/popular
// @access  Public
router.get('/featured/popular', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 6;
    
    const popularCombos = await Combo.getPopularPackages().limit(limit);

    res.json({
      success: true,
      data: popularCombos
    });

  } catch (error) {
    console.error('Get popular combos error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching popular packages'
    });
  }
});

// @desc    Get combo packages by category
// @route   GET /api/combos/category/:category
// @access  Public
router.get('/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const limit = parseInt(req.query.limit) || 12;

    const validCategories = ['wedding', 'corporate', 'birthday', 'anniversary', 'all-inclusive'];
    
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${validCategories.join(', ')}`
      });
    }

    const combos = await Combo.getActiveByCategory(category).limit(limit);

    res.json({
      success: true,
      data: combos,
      category: category,
      count: combos.length
    });

  } catch (error) {
    console.error('Get combos by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching packages by category'
    });
  }
});

// @desc    Create new combo package (Admin only)
// @route   POST /api/combos
// @access  Private/Admin
router.post('/', async (req, res) => {
  try {
    const combo = new Combo(req.body);
    const savedCombo = await combo.save();

    res.status(201).json({
      success: true,
      message: 'Package created successfully',
      data: savedCombo
    });

  } catch (error) {
    console.error('Create combo error:', error);
    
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
      message: 'Server error while creating package'
    });
  }
});

// @desc    Update combo package (Admin only)
// @route   PUT /api/combos/:id
// @access  Private/Admin
router.put('/:id', async (req, res) => {
  try {
    const combo = await Combo.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!combo) {
      return res.status(404).json({
        success: false,
        message: 'Package not found'
      });
    }

    res.json({
      success: true,
      message: 'Package updated successfully',
      data: combo
    });

  } catch (error) {
    console.error('Update combo error:', error);
    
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
      message: 'Server error while updating package'
    });
  }
});

// @desc    Get combo package statistics
// @route   GET /api/combos/stats/overview
// @access  Private/Admin
router.get('/stats/overview', async (req, res) => {
  try {
    const totalPackages = await Combo.countDocuments();
    const activePackages = await Combo.countDocuments({ isActive: true });
    const popularPackages = await Combo.countDocuments({ isPopular: true });

    const categoryStats = await Combo.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          averagePrice: { $avg: '$price' }
        }
      }
    ]);

    const priceRangeStats = await Combo.aggregate([
      {
        $bucket: {
          groupBy: '$price',
          boundaries: [0, 5000, 15000, 30000, 50000, 100000],
          default: 'Other',
          output: {
            count: { $sum: 1 },
            packages: { $push: '$name' }
          }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        total: totalPackages,
        active: activePackages,
        popular: popularPackages,
        categoryStats,
        priceRangeStats
      }
    });

  } catch (error) {
    console.error('Get combo stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching package statistics'
    });
  }
});

export default router;