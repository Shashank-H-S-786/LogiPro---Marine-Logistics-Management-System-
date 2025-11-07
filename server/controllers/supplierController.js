const db = require('../config/db');

// Get all suppliers
const getAllSuppliers = async (req, res) => {
  try {
    console.log('Getting suppliers...');
    const query = `
      SELECT 
        Supplier_ID,
        Company_Name,
        Contact_Person,
        Email,
        Phone
      FROM supplier
      ORDER BY Supplier_ID ASC
    `;
    
    const [suppliers] = await db.execute(query);
    console.log('Suppliers fetched:', suppliers.length);
    res.json(suppliers);
  } catch (err) {
    console.error('Error fetching suppliers:', err);
    res.status(500).json({ message: 'Error fetching suppliers' });
  }
};

// Add new supplier
const addSupplier = async (req, res) => {
  try {
    const { Company_Name, Contact_Person, Email, Phone } = req.body;
    console.log('Adding supplier:', { Company_Name, Contact_Person, Email, Phone });
    
    const query = `
      INSERT INTO supplier (Company_Name, Contact_Person, Email, Phone)
      VALUES (?, ?, ?, ?)
    `;
    
    const [result] = await db.execute(query, [
      Company_Name, 
      Contact_Person, 
      Email, 
      Phone
    ]);
    
    console.log('Supplier added with ID:', result.insertId);
    res.status(201).json({ 
      message: 'Supplier added successfully',
      supplierId: result.insertId
    });
  } catch (err) {
    console.error('Error adding supplier:', err);
    res.status(500).json({ message: 'Error adding supplier' });
  }
};

// Update supplier
const updateSupplier = async (req, res) => {
  try {
    const { id } = req.params;
    const { Company_Name, Contact_Person, Email, Phone } = req.body;
    console.log('Updating supplier:', id, { Company_Name, Contact_Person, Email, Phone });
    
    const query = `
      UPDATE supplier 
      SET Company_Name=?, Contact_Person=?, Email=?, Phone=? 
      WHERE Supplier_ID=?
    `;
    
    const [result] = await db.execute(query, [
      Company_Name, 
      Contact_Person, 
      Email, 
      Phone, 
      id
    ]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Supplier not found' });
    }
    
    console.log('Supplier updated successfully');
    res.json({ message: 'Supplier updated successfully' });
  } catch (err) {
    console.error('Error updating supplier:', err);
    res.status(500).json({ message: 'Error updating supplier' });
  }
};

module.exports = {
  getAllSuppliers,
  addSupplier,
  updateSupplier
};