const User = require('../models/User');

const PROFILE_FIELDS = [
  'name',
  'diabetesType',
  'dateOfBirth',
  'gender',
  'bloodGroup',
  'heightCm',
  'weightKg',
  'phone',
  'address',
  'emergencyContact',
  'familyDoctor',
];

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch profile', error: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const updates = {};
    PROFILE_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.userId, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update profile', error: err.message });
  }
};

exports.addAllergy = async (req, res) => {
  try {
    const { allergen, reaction, severity } = req.body;
    if (!allergen || !allergen.trim()) {
      return res.status(400).json({ message: 'allergen is required' });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $push: { allergies: { allergen: allergen.trim(), reaction: reaction || '', severity: severity || 'mild' } } },
      { new: true, runValidators: true }
    ).select('-password');

    res.status(201).json(user);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add allergy', error: err.message });
  }
};

exports.removeAllergy = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $pull: { allergies: { _id: req.params.allergyId } } },
      { new: true }
    ).select('-password');

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove allergy', error: err.message });
  }
};
