const express = require('express');
const path = require('path');
const multer = require('multer');
const mongoose = require('mongoose');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { CATEGORIES } = require('../models/Item');
const { protect } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(file.originalname).toLowerCase())
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(jpeg|png|gif|webp)$/.test(file.mimetype);
    cb(ok ? null : new Error('Only JPG, PNG, GIF or WEBP images are allowed'), ok);
  }
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const validId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /api/items  — search, filter, sort (public)
router.get('/', async (req, res) => {
  try {
    const { q, category, location, type, status, sort, limit } = req.query;
    const filter = {};
    if (type && ['lost', 'found'].includes(type)) filter.type = type;
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (location) filter.location = new RegExp(escapeRegex(location), 'i');
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { description: rx }];
    }
    const order = sort === 'oldest' ? 1 : -1; // date sorting
    const items = await Item.find(filter)
      .sort({ date: order, createdAt: order })
      .limit(Math.min(parseInt(limit, 10) || 100, 200))
      .populate('owner', 'name');
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch items' });
  }
});

// GET /api/items/categories
router.get('/categories', (req, res) => res.json(CATEGORIES));

// GET /api/items/mine  — current user's listings
router.get('/mine', protect, async (req, res) => {
  try {
    const items = await Item.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch your items' });
  }
});

// GET /api/items/duplicates  — CUSTOM FEATURE: duplicate-item alert
// Looks for existing open items that share the category and at least one keyword in the name.
router.get('/duplicates', protect, async (req, res) => {
  try {
    const { name = '', category, location = '' } = req.query;
    const words = name.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
    if (!words.length) return res.json([]);
    const filter = { status: 'open', $or: words.map((w) => ({ name: new RegExp(escapeRegex(w), 'i') })) };
    if (category) filter.category = category;
    const candidates = await Item.find(filter).limit(20).populate('owner', 'name');
    const loc = location.toLowerCase();
    const scored = candidates
      .map((it) => {
        const itWords = it.name.toLowerCase().split(/\W+/);
        let score = words.filter((w) => itWords.some((x) => x.includes(w))).length;
        if (loc && it.location.toLowerCase().includes(loc)) score += 1;
        return { item: it, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((s) => s.item);
    res.json(scored);
  } catch (err) {
    res.status(500).json({ message: 'Duplicate check failed' });
  }
});

// GET /api/items/:id
router.get('/:id', async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid item id' });
    const item = await Item.findById(req.params.id).populate('owner', 'name');
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch item' });
  }
});

// POST /api/items  — create (auth)
router.post('/', protect, (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    next();
  });
}, async (req, res) => {
  try {
    const { type, name, category, description, location, date } = req.body;
    if (!type || !name || !category || !description || !location || !date) {
      return res.status(400).json({ message: 'type, name, category, description, location and date are required' });
    }
    if (!['lost', 'found'].includes(type)) return res.status(400).json({ message: 'type must be lost or found' });
    if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Invalid category' });
    const when = new Date(date);
    if (isNaN(when.getTime())) return res.status(400).json({ message: 'Invalid date' });
    if (when > new Date()) return res.status(400).json({ message: 'Date cannot be in the future' });
    const item = await Item.create({
      type, name, category, description, location, date: when,
      image: req.file ? '/uploads/' + req.file.filename : '',
      owner: req.user._id
    });
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ message: 'Could not create item' });
  }
});

// PUT /api/items/:id  — owner or admin
router.put('/:id', protect, async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid item id' });
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    const isOwner = item.owner.equals(req.user._id);
    if (!isOwner && req.user.role !== 'admin') return res.status(403).json({ message: 'Not allowed' });

    const editable = ['name', 'category', 'description', 'location', 'date', 'status'];
    for (const key of editable) {
      if (req.body[key] === undefined) continue;
      if (key === 'category' && !CATEGORIES.includes(req.body[key])) return res.status(400).json({ message: 'Invalid category' });
      if (key === 'status' && !['open', 'claimed', 'returned'].includes(req.body[key])) return res.status(400).json({ message: 'Invalid status' });
      item[key] = req.body[key];
    }
    await item.save();
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: 'Could not update item' });
  }
});

// DELETE /api/items/:id  — owner or admin
router.delete('/:id', protect, async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid item id' });
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    if (!item.owner.equals(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'Not allowed' });
    await Claim.deleteMany({ item: item._id });
    await item.deleteOne();
    res.json({ message: 'Item deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Could not delete item' });
  }
});

module.exports = router;
