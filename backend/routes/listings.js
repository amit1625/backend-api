const express = require('express');
const auth = require('../middleware/auth');
const Listing = require('../models/Listing');
const Category = require('../models/Category');
const { listingCreate } = require('../validators/listings');

const router = express.Router();

// GET /api/listings  (with filters & sort & pagination)
router.get('/', async (req, res) => {
  try {
    const { price, location, sort, category, page = 1, limit = 20, q } = req.query;
    const filter = {};

    if (price) {
      const parts = price.split('-');
      const min = parts[0] ? Number(parts[0]) : 0;
      const max = parts[1] ? Number(parts[1]) : Infinity;
      filter.price = { $gte: min };
      if (isFinite(max)) filter.price.$lte = max;
    }
    if (location) filter.location = { $regex: new RegExp(location, 'i') };
    if (category) filter.category = category;
    if (q) filter.$text = { $search: q };

    let query = Listing.find(filter).populate('category').populate('sellerId', 'name email avatarUrl');

    if (sort === 'latest') query = query.sort({ createdAt: -1 });
    else if (sort === 'price_low') query = query.sort({ price: 1 });
    else if (sort === 'price_high') query = query.sort({ price: -1 });
    else if (sort === 'popular') query = query.sort({ rating: -1 });

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Listing.countDocuments(filter);
    const listings = await query.skip(skip).limit(Number(limit));

    res.json({ total, page: Number(page), limit: Number(limit), listings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/listings/:id
router.get('/:id', async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).populate('category').populate('sellerId', 'name email avatarUrl');
    if (!listing) return res.status(404).json({ message: 'Listing not found' });
    res.json(listing);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/listings  (protected)
router.post('/', auth, async (req, res) => {
  try {
    const { error, value } = listingCreate.validate(req.body);
    if (error) return res.status(400).json({ message: error.details[0].message });

    const newListing = new Listing({
      ...value,
      sellerId: req.user._id
    });
    await newListing.save();
    res.status(201).json(newListing);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/listings/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (listing.sellerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }

    Object.assign(listing, req.body);
    await listing.save();
    res.json(listing);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/listings/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (listing.sellerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await listing.deleteOne();
    res.json({ message: 'Listing deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
