// server/models/Deceased.js
const mongoose = require('mongoose');

const deceasedSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true
  },
  dateOfBirth: Date,
  dateOfDeath: {
    type: Date,
    required: true
  },
  // ADD Vikram Samvat dates
  dateOfBirthVikramSamvat: String,
  dateOfDeathVikramSamvat: String,
  ageAtDeath: Number,
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other']
  },
  city: String,
  area: String,
  // ADD Village field
  village: String,
  relationToHead: String,
  familyId: {
    type: String,
    ref: 'Family'
  },
  causeOfDeath: String,
  lastRitesPlace: String,
  remarks: String,
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Deceased', deceasedSchema);