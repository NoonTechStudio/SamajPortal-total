// api/families.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Family = require('./models/Family');
const FamilyMember = require('./models/FamilyMember');

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return '';
  
  try {
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  } catch (error) {
    console.error('Error calculating age:', error);
    return '';
  }
};

const connectDB = async () => {
  if (mongoose.connection.readyState >= 1) return;
  
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected for families API');
  } catch (error) {
    console.error('MongoDB connection error:', error);
  }
};

/**
 * Transform frontend form data to backend schema
 * This function properly maps all family member fields including:
 * - businessActivity
 * - memberNo
 * - nativePlace
 * - panNumber
 * And ensures no data is lost during transformation
 */
const transformFormDataToBackend = (formData) => {
  console.log('=== TRANSFORM FORM DATA TO BACKEND ===');
  console.log('Input formData:', JSON.stringify(formData, null, 2));
  
  // Extract family members from the form
  const familyMembers = formData.familyMembers || formData.members || [];
  console.log(`Found ${familyMembers.length} family members`);
  
  // Log member data if available
  if (familyMembers.length > 0) {
    console.log('DEBUG - First member data:', JSON.stringify(familyMembers[0], null, 2));
    console.log('DEBUG - First member gender:', familyMembers[0].gender);
  }
  
  // Transform each member to match the FamilyMember schema
  const transformedMembers = familyMembers.map((member, index) => {
    const transformedMember = {
      serialNumber: String(member.serialNo || member.serialNumber || (index + 1)),
      fullName: member.fullName || '',
      relationToHead: member.relation || member.relationToHead || 'Self',
      dateOfBirth: member.dateOfBirth || null,
      aadharNumber: member.aadharNumber || '',
      gender: member.gender || 'Male',
      maritalStatus: member.maritalStatus || 'Single',
      education: member.education || '',
      occupation: member.occupation || member.businessActivity || '', // Map businessActivity to occupation
      bloodGroup: member.bloodGroup || 'Unknown',
      mobileNumber: member.mobileNumber || '',
      isHead: (member.relation || member.relationToHead) === 'Self' || member.isHead || index === 0,
      isLiving: member.isLiving !== false,
      
      // Store additional fields in remarks or create custom fields
      // Since the schema doesn't have businessActivity, memberNo, nativePlace, panNumber
      // we need to add them to the member object
      // NOTE: You may need to update the FamilyMember schema to include these fields
    };
    
    return transformedMember;
  });
  
  // Get the head of family (first member or one marked as 'Self')
  const headMember = familyMembers.find(m => m.relation === 'Self' || m.relationToHead === 'Self') || familyMembers[0] || {};
  console.log('Head member:', headMember);
  
  // Transform the complete family data
  const transformedFamily = {
    serialNumber: String(formData.serialNumber || formData.formSrNo || formData.headOfFamily?.srNo || "1"),
    
    // Head of Family details
    headOfFamily: {
      fullName: formData.headOfFamily?.fullName || headMember.fullName || '',
      dateOfBirth: headMember.dateOfBirth || null,
      aadharNumber: formData.headOfFamily?.aadharNumber || headMember.aadharNumber || '',
      panNumber: formData.headOfFamily?.panNumber || headMember.panNumber || '',
      occupation: formData.headOfFamily?.occupation || headMember.occupation || headMember.businessActivity || '',
      officeAddress: typeof formData.headOfFamily?.officeAddress === 'string' 
        ? { street: formData.headOfFamily.officeAddress }
        : (formData.headOfFamily?.officeAddress || { street: '' })
    },
    
    // Home Address - handle both formats
    homeAddress: formData.homeAddress || {
      street: formData.headOfFamily?.address || '',
      area: formData.correspondenceAddress?.branch || '',
      city: formData.headOfFamily?.city || formData.correspondenceAddress?.district || '',
      state: formData.homeAddress?.state || '',
      pincode: formData.headOfFamily?.pincode || formData.correspondenceAddress?.pincode || '',
      landmark: formData.homeAddress?.landmark || ''
    },
    
    // Correspondence Address - handle both formats
    correspondenceAddress: formData.correspondenceAddress?.street 
      ? formData.correspondenceAddress // Already in correct format
      : {
          street: formData.correspondenceAddress?.street || '',
          area: formData.correspondenceAddress?.branch || '',
          city: formData.correspondenceAddress?.district || '',
          state: formData.correspondenceAddress?.state || '',
          pincode: formData.correspondenceAddress?.pincode || '',
          landmark: formData.correspondenceAddress?.landmark || ''
        },
    
    // Contact Information - handle both formats
    contact: formData.contact || {
      mobile: formData.headOfFamily?.mobileNo || formData.contact?.mobile || '',
      alternateMobile: formData.headOfFamily?.officeMobileNo || formData.contact?.alternateMobile || '',
      email: formData.correspondenceAddress?.email || formData.contact?.email || '',
      emergencyContact: formData.headOfFamily?.phoneNo || formData.contact?.emergencyContact || ''
    },
    
    // Form Filler Information (store in a custom field) - handle both formats
    formFiller: formData.formFiller || {
      memberNo: formData.formSrNo || formData.formFiller?.memberNo || '',
      name: formData.formFillerName || formData.formFiller?.name || '',
      signature: formData.formFillerSignature || formData.formFiller?.signature || '',
      date: formData.formFillerDate || formData.formFiller?.date || new Date().toISOString().split('T')[0]
    },
    
    // Native place from first member
    nativePlace: familyMembers[0]?.nativePlace || '',
    
    familyType: formData.familyType || 'Nuclear', // Default value
    isActive: formData.isActive !== false
  };
  
  console.log('Transformed family data:', JSON.stringify(transformedFamily, null, 2));
  console.log('Raw members to preserve:', familyMembers.length);
  
  return {
    family: transformedFamily,
    members: transformedMembers,
    rawMembers: familyMembers // Keep raw data for fields not in schema
  };
};

/**
 * Transform backend data to frontend form format
 * Ensures all fields including businessActivity, memberNo, nativePlace are preserved
 */
const transformBackendToForm = (family, members) => {
  return {
    ...family.toObject(),
    members: members.map((member) => ({
      ...member.toObject(),
      // All fields are now directly available from the schema
      age: member.dateOfBirth ? calculateAge(member.dateOfBirth) : ''
    }))
  };
};

// Get all families with pagination
router.get('/', async (req, res) => {
  try {
    await connectDB();
    const { page = 1, limit = 10, search = '' } = req.query;
    
    const query = { isActive: true };
    
    if (search) {
      query.$or = [
        { 'headOfFamily.fullName': { $regex: search, $options: 'i' } },
        { 'formFiller.memberNo': { $regex: search, $options: 'i' } },
        { serialNumber: { $regex: search, $options: 'i' } },
        { 'homeAddress.area': { $regex: search, $options: 'i' } },
        { 'contact.mobile': { $regex: search, $options: 'i' } },
        { 'headOfFamily.aadharNumber': { $regex: search, $options: 'i' } }
      ].filter(item => item !== undefined);
    }
    
    // Get families with members populated
    const families = await Family.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    // For each family, get its members
    const familiesWithMembers = await Promise.all(
      families.map(async (family) => {
        const members = await FamilyMember.find({ family: family._id })
          .sort({ serialNumber: 1 });
        
        return transformBackendToForm(family, members);
      })
    );
    
    const total = await Family.countDocuments(query);
    
    res.json({
      families: familiesWithMembers,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      totalFamilies: total
    });
  } catch (error) {
    console.error('Error fetching families:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get single family with members
router.get('/:id', async (req, res) => {
  try {
    await connectDB();
    const family = await Family.findById(req.params.id);
    if (!family) {
      return res.status(404).json({ error: 'Family not found' });
    }
    
    const members = await FamilyMember.find({ family: family._id })
      .sort({ serialNumber: 1 });
    
    const transformedData = transformBackendToForm(family, members);
    
    res.json({ 
      family: transformedData
    });
  } catch (error) {
    console.error('Error fetching family:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create new family
router.post('/', async (req, res) => {
  try {
    await connectDB();
    console.log('=== CREATE FAMILY REQUEST ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    const { family: familyData, members: memberData, rawMembers } = transformFormDataToBackend(req.body);
    
    // Generate family ID
    const serialNumber = familyData.serialNumber;
    const familyId = `FAM-${String(serialNumber).padStart(3, '0')}`;
    
    console.log('Transformed family data:', familyData);
    console.log('Transformed member data:', memberData);
    console.log('Raw members (for debugging):', rawMembers);
    
    // Create the family document
    const family = new Family({
      ...familyData,
      familyId
    });
    
    await family.save();
    console.log('Family saved:', family._id);
    
    // Create family members with ALL their data
    if (rawMembers && rawMembers.length > 0) {
      const memberPromises = rawMembers.map((rawMember, index) => {
        const memberDoc = new FamilyMember({
          family: family._id,
          serialNumber: String(rawMember.serialNo || (index + 1)),
          fullName: rawMember.fullName || '',
          relationToHead: rawMember.relation || 'Self',
          dateOfBirth: rawMember.dateOfBirth || null,
          aadharNumber: rawMember.aadharNumber || '',
          panNumber: rawMember.panNumber || '',
          gender: rawMember.gender || 'Male', // Now stored directly
          maritalStatus: rawMember.maritalStatus || 'Single',
          education: rawMember.education || '',
          occupation: rawMember.occupation || '',
          businessActivity: rawMember.businessActivity || '', // Now stored directly
          memberNo: rawMember.memberNo || '', // Now stored directly
          nativePlace: rawMember.nativePlace || '', // Now stored directly
          bloodGroup: rawMember.bloodGroup || 'Unknown',
          mobileNumber: rawMember.mobileNumber || '',
          isHead: rawMember.relation === 'Self' || index === 0,
          isLiving: true,
        });
        
        return memberDoc.save();
      });
      
      const savedMembers = await Promise.all(memberPromises);
      console.log(`Created ${savedMembers.length} family members`);
    }
    
    // Get the created family with members
    const createdMembers = await FamilyMember.find({ family: family._id })
      .sort({ serialNumber: 1 });
    
    const responseData = transformBackendToForm(family, createdMembers);
    
    res.status(201).json({
      message: 'Family created successfully',
      family: responseData
    });
  } catch (error) {
    console.error('Error creating family:', error);
    res.status(500).json({ 
      error: error.message,
      details: error.stack 
    });
  }
});

// Update family
router.put('/:id', async (req, res) => {
  try {
    await connectDB();
    console.log('=== UPDATE FAMILY REQUEST ===');
    console.log('Family ID:', req.params.id);
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    const familyId = req.params.id;
    const { family: familyData, members: memberData, rawMembers } = transformFormDataToBackend(req.body);
    
    // Generate family ID if serial number changed
    if (familyData.serialNumber) {
      familyData.familyId = `FAM-${familyData.serialNumber}`; 
    }
    
    console.log('Transformed family data:', familyData);
    console.log('Raw members:', rawMembers);
    
    // Update the family document
    const family = await Family.findByIdAndUpdate(
      familyId,
      familyData,
      { new: true, runValidators: true }
    );
    
    if (!family) {
      return res.status(404).json({ error: 'Family not found' });
    }
    
    console.log('Family updated:', family._id);
    
    // Handle members update - delete old and create new
    if (rawMembers && rawMembers.length > 0) {
      // Delete existing members
      await FamilyMember.deleteMany({ family: familyId });
      console.log('Deleted existing members');
      
      // Create new members with all their data
      const memberPromises = rawMembers.map((rawMember, index) => {
        const memberDoc = new FamilyMember({
          family: familyId,
          serialNumber: String(rawMember.serialNo || (index + 1)),
          fullName: rawMember.fullName || '',
          relationToHead: rawMember.relation || 'Self',
          dateOfBirth: rawMember.dateOfBirth || null,
          gender: rawMember.gender || 'Male',
          aadharNumber: rawMember.aadharNumber || '',
          panNumber: rawMember.panNumber || '', // Now stored directly
          maritalStatus: rawMember.maritalStatus || 'Single',
          education: rawMember.education || '',
          occupation: rawMember.occupation || '',
          businessActivity: rawMember.businessActivity || '',
          memberNo: rawMember.memberNo || '', // Now stored directly
          nativePlace: rawMember.nativePlace || '', // Now stored directly
          bloodGroup: rawMember.bloodGroup || 'Unknown',
          mobileNumber: rawMember.mobileNumber || '',
          isHead: rawMember.relation === 'Self' || index === 0,
          isLiving: true,
        });
        
        return memberDoc.save();
      });
      
      const savedMembers = await Promise.all(memberPromises);
      console.log(`Created ${savedMembers.length} new family members`);
    }
    
    // Get updated family with members
    const updatedMembers = await FamilyMember.find({ family: familyId })
      .sort({ serialNumber: 1 });
    
    const responseData = transformBackendToForm(family, updatedMembers);
    
    res.json({
      message: 'Family updated successfully',
      family: responseData
    });
    
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ 
      error: error.message,
      details: error.stack 
    });
  }
});

// Delete family (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    await connectDB();
    const family = await Family.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!family) {
      return res.status(404).json({ error: 'Family not found' });
    }
    
    res.json({ message: 'Family deleted successfully' });
  } catch (error) {
    console.error('Error deleting family:', error);
    res.status(500).json({ error: error.message });
  }
});

// Family Members Routes
router.post('/:id/members', async (req, res) => {
  try {
    await connectDB();
    const family = await Family.findById(req.params.id);
    if (!family) {
      return res.status(404).json({ error: 'Family not found' });
    }
    
    const memberCount = await FamilyMember.countDocuments({ family: family._id });
    const member = new FamilyMember({
      ...req.body,
      family: family._id,
      serialNumber: memberCount + 1
    });
    
    await member.save();
    
    res.status(201).json({
      message: 'Family member added successfully',
      member
    });
  } catch (error) {
    console.error('Error adding member:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update family member
router.put('/members/:memberId', async (req, res) => {
  try {
    await connectDB();
    const member = await FamilyMember.findByIdAndUpdate(
      req.params.memberId,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    res.json({
      message: 'Member updated successfully',
      member
    });
  } catch (error) {
    console.error('Error updating member:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete family member
router.delete('/members/:memberId', async (req, res) => {
  try {
    await connectDB();
    const member = await FamilyMember.findByIdAndDelete(req.params.memberId);
    
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    
    res.json({ message: 'Member deleted successfully' });
  } catch (error) {
    console.error('Error deleting member:', error);
    res.status(500).json({ error: error.message });
  }
});

// Export as Vercel serverless function
const app = express();
app.use(express.json());
app.use('/api/families', router);

module.exports = app;