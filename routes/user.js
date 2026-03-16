const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Role = require('../models/Role');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

// Login
router.post('/login', [
  body('username').notEmpty(),
  body('password').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const user = await User.findOne({ username: req.body.username }).populate('role');
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
      return res.status(400).send({ error: 'Invalid credentials' });
    }
    if (!user.status) return res.status(403).send({ error: 'Account disabled' });

    user.loginCount += 1;
    await user.save();

    const token = jwt.sign({ _id: user._id }, process.env.JWT_SECRET || 'secret');
    res.send({ user, token });
  } catch (e) {
    res.status(500).send(e);
  }
});

// Get all users
router.get('/', auth, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().populate('role');
    res.send(users);
  } catch (e) {
    res.status(500).send(e);
  }
});

// Get user by id
router.get('/:id', auth, authorize('admin', 'mod'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('role');
    if (!user) return res.status(404).send();
    res.send(user);
  } catch (e) {
    res.status(500).send(e);
  }
});

// Create user
router.post('/', auth, authorize('admin'), [
  body('username').isLength({ min: 3 }),
  body('password').isLength({ min: 6 }),
  body('email').isEmail(),
  body('role').isMongoId()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const role = await Role.findById(req.body.role);
    if (!role) return res.status(400).send({ error: 'Invalid role' });

    const hashedPassword = await bcrypt.hash(req.body.password, 8);
    const user = new User({ ...req.body, password: hashedPassword });
    await user.save();
    res.status(201).send(user);
  } catch (e) {
    if (e.code === 11000) res.status(400).send({ error: 'Username or email already exists' });
    else res.status(500).send(e);
  }
});

// Update user
router.patch('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!user) return res.status(404).send();
    res.send(user);
  } catch (e) {
    res.status(400).send(e);
  }
});

// Soft delete user
router.delete('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { status: false }, { new: true });
    if (!user) return res.status(404).send();
    res.send(user);
  } catch (e) {
    res.status(500).send(e);
  }
});

// Enable user
router.post('/enable', auth, authorize('admin'), [
  body('email').isEmail(),
  body('username').notEmpty()
], async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { email: req.body.email, username: req.body.username },
      { status: true },
      { new: true }
    );
    if (!user) return res.status(404).send({ error: 'User not found' });
    res.send(user);
  } catch (e) {
    res.status(500).send(e);
  }
});

// Disable user
router.post('/disable', auth, authorize('admin'), [
  body('email').isEmail(),
  body('username').notEmpty()
], async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { email: req.body.email, username: req.body.username },
      { status: false },
      { new: true }
    );
    if (!user) return res.status(404).send({ error: 'User not found' });
    res.send(user);
  } catch (e) {
    res.status(500).send(e);
  }
});

// Change password
router.post('/change-password', auth, [
  body('oldPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    if (!(await bcrypt.compare(req.body.oldPassword, req.user.password))) {
      return res.status(400).send({ error: 'Old password is incorrect' });
    }
    const hashedPassword = await bcrypt.hash(req.body.newPassword, 8);
    req.user.password = hashedPassword;
    await req.user.save();
    res.send({ message: 'Password changed successfully' });
  } catch (e) {
    res.status(500).send(e);
  }
});

module.exports = router;