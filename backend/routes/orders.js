const express = require('express');
const auth = require('../middleware/auth');
const Order = require('../models/Order');
const Listing = require('../models/Listing');

const router = express.Router();

// POST /api/orders
router.post('/', auth, async (req, res) => {
  try {
    const { listingId, amount } = req.body;
    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    const order = new Order({
      userId: req.user._id,
      listingId,
      amount: amount || listing.price,
      paymentStatus: 'unpaid',
      status: 'pending'
    });
    await order.save();
    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/orders/user/:userId  (fetch user orders)
router.get('/user/:userId', auth, async (req, res) => {
  try {
    if (req.user._id.toString() !== req.params.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const orders = await Order.find({ userId: req.params.userId }).populate('listingId');
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/orders/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('listingId').populate('userId', '-password');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.userId._id && order.userId._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
