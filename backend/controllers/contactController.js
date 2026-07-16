const asyncHandler = require('express-async-handler');
const Contact = require('../models/Contact');
const ActivityLog = require('../models/ActivityLog');

// @desc    Get paginated contacts (with optional search & status filter)
// @route   GET /api/contacts?page=1&limit=10&search=&status=
// @access  Private
const getContacts = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  const filter = { owner: req.user._id };

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [contacts, total] = await Promise.all([
    Contact.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Contact.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: contacts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      hasNextPage: skip + contacts.length < total,
      hasPrevPage: page > 1,
    },
  });
});

// @desc    Get single contact
// @route   GET /api/contacts/:id
// @access  Private
const getContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findOne({ _id: req.params.id, owner: req.user._id });
  if (!contact) {
    res.status(404);
    throw new Error('Contact not found');
  }
  res.status(200).json({ success: true, data: contact });
});

// @desc    Create a contact
// @route   POST /api/contacts
// @access  Private
const createContact = asyncHandler(async (req, res) => {
  const { name, email, phone, company, status, notes } = req.body;

  const contact = await Contact.create({
    owner: req.user._id,
    name,
    email,
    phone,
    company,
    status,
    notes,
  });

  await ActivityLog.create({
    user: req.user._id,
    action: 'CREATE',
    contact: contact._id,
    contactName: contact.name,
    message: `Created contact "${contact.name}"`,
  });

  res.status(201).json({ success: true, data: contact });
});

// @desc    Update a contact
// @route   PUT /api/contacts/:id
// @access  Private
const updateContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findOne({ _id: req.params.id, owner: req.user._id });
  if (!contact) {
    res.status(404);
    throw new Error('Contact not found');
  }

  const { name, email, phone, company, status, notes } = req.body;
  if (name !== undefined) contact.name = name;
  if (email !== undefined) contact.email = email;
  if (phone !== undefined) contact.phone = phone;
  if (company !== undefined) contact.company = company;
  if (status !== undefined) contact.status = status;
  if (notes !== undefined) contact.notes = notes;

  await contact.save();

  await ActivityLog.create({
    user: req.user._id,
    action: 'UPDATE',
    contact: contact._id,
    contactName: contact.name,
    message: `Updated contact "${contact.name}"`,
  });

  res.status(200).json({ success: true, data: contact });
});

// @desc    Delete a contact
// @route   DELETE /api/contacts/:id
// @access  Private
const deleteContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findOne({ _id: req.params.id, owner: req.user._id });
  if (!contact) {
    res.status(404);
    throw new Error('Contact not found');
  }

  await contact.deleteOne();

  await ActivityLog.create({
    user: req.user._id,
    action: 'DELETE',
    contactName: contact.name,
    message: `Deleted contact "${contact.name}"`,
  });

  res.status(200).json({ success: true, message: 'Contact deleted', data: { id: req.params.id } });
});

// @desc    Export contacts as CSV
// @route   GET /api/contacts/export/csv
// @access  Private
const exportContactsCsv = asyncHandler(async (req, res) => {
  const contacts = await Contact.find({ owner: req.user._id }).sort({ createdAt: -1 });

  const header = ['Name', 'Email', 'Phone', 'Company', 'Status', 'Notes', 'CreatedAt', 'UpdatedAt'];
  const escape = (val = '') => `"${String(val).replace(/"/g, '""')}"`;

  const rows = contacts.map((c) =>
    [c.name, c.email, c.phone, c.company, c.status, c.notes, c.createdAt.toISOString(), c.updatedAt.toISOString()]
      .map(escape)
      .join(',')
  );

  const csv = [header.join(','), ...rows].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="contacts.csv"');
  res.status(200).send(csv);
});

module.exports = {
  getContacts,
  getContact,
  createContact,
  updateContact,
  deleteContact,
  exportContactsCsv,
};
