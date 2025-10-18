import Combo from '../models/Combo.js';

// Get all active combos
export const getCombos = async (req, res) => {
  try {
    const { category, type, featured } = req.query;
    
    const filter = { isActive: true };
    if (category) filter.category = category;
    if (type) filter.type = type;
    if (featured) filter.isPopular = featured === 'true';
    
    const combos = await Combo.find(filter).sort({ displayOrder: 1, price: 1 });
    
    res.json({
      success: true,
      data: combos
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get combo statistics
export const getComboStats = async (req, res) => {
  try {
    const total = await Combo.countDocuments();
    const active = await Combo.countDocuments({ isActive: true });
    const popular = await Combo.countDocuments({ isPopular: true });
    
    const categoryStats = await Combo.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' }
        }
      }
    ]);
    
    res.json({
      success: true,
      data: {
        total,
        active,
        popular,
        categoryStats
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export default {
  getCombos,
  getComboStats
};