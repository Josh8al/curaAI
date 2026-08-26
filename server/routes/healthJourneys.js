const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  createJourney,
  getJourneys,
  updateJourney,
  deleteJourney,
} = require('../controllers/healthJourneyController');

router.use(auth);

router.post('/', createJourney);
router.get('/', getJourneys);
router.put('/:id', updateJourney);
router.delete('/:id', deleteJourney);

module.exports = router;
