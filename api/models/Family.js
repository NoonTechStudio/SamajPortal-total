// server/models/Family.js
const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  street: String,
  area: String,
  city: String,
  state: String,
  pincode: String,
  landmark: String
});

const contactSchema = new mongoose.Schema({
  mobile: String,
  alternateMobile: String,
  email: String,
  emergencyContact: String
});

const formFillerSchema = new mongoose.Schema({
  memberNo: String,
  name: String,
  signature: String,
  date: String
});

const familySchema = new mongoose.Schema({
  familyId: {
    type: String,
    unique: true,
    required: true
  },
  serialNumber: {
    type: String,
    unique: true,
    required: true
  },
  
  // Head of Family Details
  headOfFamily: {
    fullName: String,
    dateOfBirth: Date,
    aadharNumber: String,
    panNumber: String,
    voterId: String,
    occupation: String,
    officeAddress: addressSchema,
    income: Number
  },
  
  // Family Details
  homeAddress: addressSchema,
  correspondenceAddress: addressSchema,
  contact: contactSchema,
  
  // Form Filler Information (ADDED)
  formFiller: formFillerSchema,
  
  // Additional Family Info
  nativePlace: String,
  currentCity: String,
  yearsInCity: Number,
  familyType: {
    type: String,
    enum: ['Nuclear', 'Joint', 'Extended']
  },
  
  // Family Assets (optional)
  vehicles: [String],
  properties: [String],
  
  // Meta Data
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
familySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Add indexes for better query performance
familySchema.index({ serialNumber: 1 });
familySchema.index({ familyId: 1 });
familySchema.index({ 'headOfFamily.fullName': 1 });
familySchema.index({ 'contact.mobile': 1 });
familySchema.index({ isActive: 1 });

module.exports = mongoose.model('Family', familySchema);