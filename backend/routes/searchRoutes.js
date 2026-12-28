const express = require('express');
const searchController = require('../controllers/searchController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, searchController.globalSearch);

module.exports = router;
