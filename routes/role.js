const express = require('express');
const { body, validationResult } = require('express-validator');
const Role = require('../models/Role');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const router = express.Router();

// Get all roles
router.get('/', auth, authorize('admin', 'mod'), async (req, res) => {
  try {
    const roles = await Role.find();
    res.send(roles);
  } catch (e) {
    res.status(500).send(e);
  }
});

// Get role by id
router.get('/:id', auth, authorize('admin', 'mod'), async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).send();
    res.send(role);
  } catch (e) {
    res.status(500).send(e);
  }
});

// Create role
router.post('/', auth, authorize('admin'), [
  body('name').isLength({ min: 3 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const role = new Role(req.body);
    await role.save();
    res.status(201).send(role);
  } catch (e) {
    if (e.code === 11000) res.status(400).send({ error: 'Role name already exists' });
    else res.status(500).send(e);
  }
});

// Update role
router.patch('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const role = await Role.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!role) return res.status(404).send();
    res.send(role);
  } catch (e) {
    res.status(400).send(e);
  }
});

// Soft delete role (assuming soft delete by setting a flag, but since no status, just delete)
router.delete('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const role = await Role.findByIdAndDelete(req.params.id);
    if (!role) return res.status(404).send();
    res.send(role);
  } catch (e) {
    res.status(500).send(e);
  }
});

module.exports = router;