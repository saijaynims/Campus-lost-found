const express = require('express');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();
router.use(protect, adminOnly);

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const [users, items, lost, found, open, returned, claims, pending] = await Promise.all([
      User.countDocuments(),
      Item.countDocuments(),
      Item.countDocuments({ type: 'lost' }),
      Item.countDocuments({ type: 'found' }),
      Item.countDocuments({ status: 'open' }),
      Item.countDocuments({ status: 'returned' }),
      Claim.countDocuments(),
      Claim.countDocuments({ status: 'pending' })
    ]);
    res.json({ users, items, lost, found, open, returned, claims, pendingClaims: pending });
  } catch (err) {
    res.status(500).json({ message: 'Could not load statistics' });
  }
});

// GET /api/admin/items and /api/admin/claims
router.get('/items', async (req, res) => {
  const items = await Item.find().sort({ createdAt: -1 }).populate('owner', 'name email');
  res.json(items);
});

router.get('/claims', async (req, res) => {
  const claims = await Claim.find().sort({ createdAt: -1 })
    .populate('item', 'name type status')
    .populate('claimant', 'name email');
  res.json(claims);
});

module.exports = router;
