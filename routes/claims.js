const express = require('express');
const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const { protect } = require('../middleware/auth');

const router = express.Router();
const validId = (id) => mongoose.Types.ObjectId.isValid(id);

// POST /api/claims  — submit a claim on an item
router.post('/', protect, async (req, res) => {
  try {
    const { itemId, message } = req.body;
    if (!itemId || !message) return res.status(400).json({ message: 'itemId and message are required' });
    if (!validId(itemId)) return res.status(400).json({ message: 'Invalid item id' });
    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    if (item.status !== 'open') return res.status(400).json({ message: 'This item is no longer open for claims' });
    if (item.owner.equals(req.user._id)) return res.status(400).json({ message: 'You cannot claim your own listing' });
    if (await Claim.findOne({ item: itemId, claimant: req.user._id })) {
      return res.status(409).json({ message: 'You have already submitted a claim for this item' });
    }
    const claim = await Claim.create({ item: itemId, claimant: req.user._id, message });
    res.status(201).json(claim);
  } catch (err) {
    res.status(500).json({ message: 'Could not submit claim' });
  }
});

// GET /api/claims/mine  — claims I submitted
router.get('/mine', protect, async (req, res) => {
  try {
    const claims = await Claim.find({ claimant: req.user._id }).sort({ createdAt: -1 }).populate('item', 'name type status');
    res.json(claims);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch claims' });
  }
});

// GET /api/claims/received  — claims on items I posted
router.get('/received', protect, async (req, res) => {
  try {
    const myItems = await Item.find({ owner: req.user._id }).select('_id');
    const claims = await Claim.find({ item: { $in: myItems.map((i) => i._id) } })
      .sort({ createdAt: -1 })
      .populate('item', 'name type status')
      .populate('claimant', 'name email');
    res.json(claims);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch received claims' });
  }
});

// PATCH /api/claims/:id  — approve / reject (item owner or admin)
router.patch('/:id', protect, async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid claim id' });
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'status must be approved or rejected' });
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    const item = await Item.findById(claim.item);
    if (!item) return res.status(404).json({ message: 'Item no longer exists' });
    if (!item.owner.equals(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the item owner or an admin can review this claim' });
    }
    claim.status = status;
    await claim.save();
    if (status === 'approved') {
      item.status = 'claimed';
      await item.save();
      await Claim.updateMany({ item: item._id, _id: { $ne: claim._id }, status: 'pending' }, { status: 'rejected' });
    }
    res.json(claim);
  } catch (err) {
    res.status(500).json({ message: 'Could not update claim' });
  }
});

module.exports = router;
