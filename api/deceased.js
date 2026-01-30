// server/routes/deceased.js
const express = require('express');
const router = express.Router();
const Deceased = require('../models/Deceased');

// Get all deceased records
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, year } = req.query;
    
    const query = {};
    
    if (year) {
      const startDate = new Date(`${year}-01-01`);
      const endDate = new Date(`${year}-12-31`);
      query.dateOfDeath = { $gte: startDate, $lte: endDate };
    }
    
    const deceased = await Deceased.find(query)
      .sort({ dateOfDeath: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Deceased.countDocuments(query);
    
    res.json({
      deceased,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      totalRecords: total
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add deceased record
router.post('/', async (req, res) => {
  try {
    const deceasedData = req.body;
    
    // Calculate age if both dates are provided
    if (deceasedData.dateOfBirth && deceasedData.dateOfDeath) {
      const birthDate = new Date(deceasedData.dateOfBirth);
      const deathDate = new Date(deceasedData.dateOfDeath);
      const age = deathDate.getFullYear() - birthDate.getFullYear();
      deceasedData.ageAtDeath = age;
    }
    
    const deceased = new Deceased(deceasedData);
    await deceased.save();
    
    res.status(201).json({
      message: 'Deceased record added successfully',
      deceased
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update deceased record
router.put('/:id', async (req, res) => {
  try {
    const deceased = await Deceased.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!deceased) {
      return res.status(404).json({ error: 'Record not found' });
    }
    
    res.json({
      message: 'Record updated successfully',
      deceased
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete deceased record
router.delete('/:id', async (req, res) => {
  try {
    const deceased = await Deceased.findByIdAndDelete(req.params.id);
    
    if (!deceased) {
      return res.status(404).json({ error: 'Record not found' });
    }
    
    res.json({ message: 'Record deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;