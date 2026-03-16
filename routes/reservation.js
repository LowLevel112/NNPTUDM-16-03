const express = require('express');
const { body, validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Reservation = require('../models/Reservation');
const Product = require('../models/Product');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all reservations for user
router.get('/', auth, async (req, res) => {
  try {
    const reservations = await Reservation.find({ user: req.user._id }).populate('items.product');
    res.send(reservations);
  } catch (e) {
    res.status(500).send(e);
  }
});

// Get one reservation for user
router.get('/:id', auth, async (req, res) => {
  try {
    const reservation = await Reservation.findOne({ _id: req.params.id, user: req.user._id }).populate('items.product');
    if (!reservation) return res.status(404).send();
    res.send(reservation);
  } catch (e) {
    res.status(500).send(e);
  }
});

// Reserve a cart (assuming cart is a list of items)
router.post('/reserveACart', auth, [
  body('items').isArray({ min: 1 }),
  body('items.*.product').isMongoId(),
  body('items.*.quantity').isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    // Check stock
    for (const item of req.body.items) {
      const product = await Product.findById(item.product).session(session);
      if (!product || product.stock < item.quantity) {
        await session.abortTransaction();
        return res.status(400).send({ error: 'Insufficient stock' });
      }
    }

    // Create reservation
    const reservation = new Reservation({ user: req.user._id, items: req.body.items });
    await reservation.save({ session });

    // Update stock
    for (const item of req.body.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } }, { session });
    }

    await session.commitTransaction();
    res.status(201).send(reservation);
  } catch (e) {
    await session.abortTransaction();
    res.status(500).send(e);
  } finally {
    session.endSession();
  }
});

// Reserve items
router.post('/reserveItems', auth, [
  body('items').isArray({ min: 1 }),
  body('items.*.product').isMongoId(),
  body('items.*.quantity').isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    // Check stock
    for (const item of req.body.items) {
      const product = await Product.findById(item.product).session(session);
      if (!product || product.stock < item.quantity) {
        await session.abortTransaction();
        return res.status(400).send({ error: 'Insufficient stock' });
      }
    }

    // Create reservation
    const reservation = new Reservation({ user: req.user._id, items: req.body.items });
    await reservation.save({ session });

    // Update stock
    for (const item of req.body.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } }, { session });
    }

    await session.commitTransaction();
    res.status(201).send(reservation);
  } catch (e) {
    await session.abortTransaction();
    res.status(500).send(e);
  } finally {
    session.endSession();
  }
});

// Cancel reserve
router.post('/cancelReserve/:id', auth, async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const reservation = await Reservation.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, status: 'active' },
      { status: 'cancelled' },
      { new: true, session }
    );
    if (!reservation) {
      await session.abortTransaction();
      return res.status(404).send({ error: 'Reservation not found or already cancelled' });
    }

    // Restore stock
    for (const item of reservation.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } }, { session });
    }

    await session.commitTransaction();
    res.send(reservation);
  } catch (e) {
    await session.abortTransaction();
    res.status(500).send(e);
  } finally {
    session.endSession();
  }
});

module.exports = router;