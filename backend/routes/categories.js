const express = require('express');
const Category = require('../models/Category');
const Listing = require('../models/Listing');

const router = express.Router();

// GET /api/categories
router.get('/', async (req, res) => {
  try {
    const cats = await Category.find();
    res.json(cats);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/categories/:id/listings
router.get('/:id/listings', async (req, res) => {
  try {
    const listings = await Listing.find({ category: req.params.id }).populate('sellerId', 'name avatarUrl');
    res.json(listings);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
