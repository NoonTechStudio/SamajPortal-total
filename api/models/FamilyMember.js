// server/models/FamilyMember.js
const mongoose = require('mongoose');

const familyMemberSchema = new mongoose.Schema({
  family: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Family',
    required: true
  },
  serialNumber: {
    type: 'String',
    required: true
  },
  fullName: {
    type: String,
    required: true
  },
  relationToHead: {
    type: String,
    enum: [
      'Self', 'Spouse', 'Son', 'Daughter', 'Father', 'Mother', 
      'Brother', 'Sister', 'Grandfather', 'Grandmother', 
      'Grandson', 'Granddaughter', 'Uncle', 'Aunt', 
      'Nephew', 'Niece', 'Cousin', 'Other'
    ],
    required: true
  },
  dateOfBirth: Date,
  dateOfDeath: Date,
  aadharNumber: String,
  panNumber: String, 
  // ADDED: PAN card number
  gender: {  // ADD THIS FIELD
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true,
    default: 'Male'
  },
  maritalStatus: {
    type: String,
    enum: ['Single', 'Married', 'Divorced', 'Widowed', 'Separated']
  },
  anniversaryDate: Date,
  education: {
    type: String,
    enum: [
      'Illiterate', 'Primary School', 'Secondary School', 'High School',
      'Diploma', 'Bachelor\'s Degree', 'Master\'s Degree', 'Doctorate', 'Other'
    ]
  },
  
  occupation: String,
  businessActivity: String, // ADDED: Separate field for business/activity
  memberNo: String, // ADDED: Member number (different from serial number)
  nativePlace: String, // ADDED: Native place of the member
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown']
  },
  mobileNumber: String,
  email: String,
  isHead: {
    type: Boolean,
    default: false
  },
  isLiving: {
    type: Boolean,
    default: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
familyMemberSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Add index for faster queries
familyMemberSchema.index({ family: 1, serialNumber: 1 });
familyMemberSchema.index({ aadharNumber: 1 });
familyMemberSchema.index({ panNumber: 1 });

module.exports = mongoose.model('FamilyMember', familyMemberSchema);