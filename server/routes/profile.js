const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getProfile,
  updateProfile,
  addAllergy,
  removeAllergy,
} = require('../controllers/profileController');

router.use(auth);

router.get('/', getProfile);
router.put('/', updateProfile);
router.post('/allergies', addAllergy);
router.delete('/allergies/:allergyId', removeAllergy);

module.exports = router;
