const express = require('express');
const router = express.Router();
const {
  getContacts,
  getContact,
  createContact,
  updateContact,
  deleteContact,
  exportContactsCsv,
} = require('../controllers/contactController');
const { protect } = require('../middleware/authMiddleware');
const { contactValidation, paginationValidation } = require('../middleware/validators');

router.use(protect);

router.get('/export/csv', exportContactsCsv);

router.route('/')
  .get(paginationValidation, getContacts)
  .post(contactValidation, createContact);

router.route('/:id')
  .get(getContact)
  .put(contactValidation, updateContact)
  .delete(deleteContact);

module.exports = router;
