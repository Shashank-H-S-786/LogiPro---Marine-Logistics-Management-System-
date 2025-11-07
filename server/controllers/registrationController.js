const db = require('../config/db');

// ✅ Get all containers
const getContainers = async (req, res) => {
  try {
    console.log('Getting containers from registration controller...');
    const query = `
      SELECT 
        c.Container_ID,
        c.Container_No,
        c.Type,
        c.Capacity_Tons,
        c.Status,
        c.Current_Ship_ID,
        c.Created_At,
        s.Ship_Name
      FROM container c
      LEFT JOIN ship s ON c.Current_Ship_ID = s.Ship_ID
      ORDER BY c.Container_ID ASC
    `;
    
    const [rows] = await db.execute(query);
    console.log('Containers fetched:', rows.length);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching containers:', err);
    res.status(500).json({ message: 'Server error fetching containers' });
  }
};

// ✅ Get all suppliers
const getSuppliers = async (req, res) => {
  try {
    console.log('Getting suppliers from registration controller...');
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
    
    const [rows] = await db.execute(query);
    console.log('Suppliers fetched:', rows.length);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching suppliers:', err);
    res.status(500).json({ message: 'Server error fetching suppliers' });
  }
};

// ✅ Get all products
const getProducts = async (req, res) => {
  try {
    console.log('Getting products from registration controller...');
    const query = `
      SELECT 
        p.Product_ID,
        p.Product_Name,
        p.Product_Type,
        p.Quantity,
        p.Supplier_ID,
        p.PricePerItem,
        p.Created_At,
        s.Company_Name as Supplier_Name
      FROM product p
      LEFT JOIN supplier s ON p.Supplier_ID = s.Supplier_ID
      ORDER BY p.Product_ID ASC
    `;
    
    const [rows] = await db.execute(query);
    console.log('Products fetched:', rows.length);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ message: 'Server error fetching products' });
  }
};

// ✅ Get all ships (already connected)
const getShips = async (req, res) => {
  try {
    console.log('Getting ships from registration controller...');
    const query = `
      SELECT 
        s.Ship_ID,
        s.Ship_Name,
        s.Port_ID,
        s.Capacity,
        s.Current_Status,
        s.Created_At,
        p.Port_Name
      FROM ship s
      LEFT JOIN port p ON s.Port_ID = p.Port_ID
      ORDER BY s.Ship_ID ASC
    `;
    
    const [rows] = await db.execute(query);
    console.log('Ships fetched:', rows.length);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching ships:', err);
    res.status(500).json({ message: 'Server error fetching ships' });
  }
};

// 🔹 Update Container
const updateContainer = async (req, res) => {
  try {
    const { id } = req.params;
    const { Container_No, Type, Capacity_Tons, Status, Current_Ship_ID } = req.body;
    console.log('Updating container:', id, { Container_No, Type, Capacity_Tons, Status, Current_Ship_ID });
    
    const query = `
      UPDATE container 
      SET Container_No=?, Type=?, Capacity_Tons=?, Status=?, Current_Ship_ID=?
      WHERE Container_ID=?
    `;
    
    const [result] = await db.execute(query, [
      Container_No, 
      Type, 
      Capacity_Tons, 
      Status, 
      Current_Ship_ID || null, 
      id
    ]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Container not found' });
    }
    
    console.log('Container updated successfully');
    res.json({ success: true, message: 'Container updated successfully' });
  } catch (err) {
    console.error('Error updating container:', err);
    res.status(500).json({ message: 'Error updating container' });
  }
};

// 🔹 Update Ship
const updateShip = async (req, res) => {
  try {
    const { id } = req.params;
    const { Ship_Name, Port_ID, Capacity, Current_Status } = req.body;
    console.log('Updating ship:', id, { Ship_Name, Port_ID, Capacity, Current_Status });
    
    const query = `
      UPDATE ship 
      SET Ship_Name=?, Port_ID=?, Capacity=?, Current_Status=?
      WHERE Ship_ID=?
    `;
    
    const [result] = await db.execute(query, [
      Ship_Name, 
      Port_ID || null, 
      Capacity, 
      Current_Status, 
      id
    ]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Ship not found' });
    }
    
    console.log('Ship updated successfully');
    res.json({ success: true, message: 'Ship updated successfully' });
  } catch (err) {
    console.error('Error updating ship:', err);
    res.status(500).json({ message: 'Error updating ship' });
  }
};

// 🔹 Update Supplier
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
    res.json({ success: true, message: 'Supplier updated successfully' });
  } catch (err) {
    console.error('Error updating supplier:', err);
    res.status(500).json({ message: 'Error updating supplier' });
  }
};

// 🔹 Update Product
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { Product_Name, Product_Type, Quantity, PricePerItem, Supplier_ID } = req.body;
    console.log('Updating product:', id, { Product_Name, Product_Type, Quantity, PricePerItem, Supplier_ID });
    
    const query = `
      UPDATE product 
      SET Product_Name=?, Product_Type=?, Quantity=?, PricePerItem=?, Supplier_ID=?
      WHERE Product_ID=?
    `;
    
    const [result] = await db.execute(query, [
      Product_Name, 
      Product_Type, 
      Quantity, 
      PricePerItem, 
      Supplier_ID || null, 
      id
    ]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    console.log('Product updated successfully');
    res.json({ success: true, message: 'Product updated successfully' });
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ message: 'Error updating product' });
  }
};

module.exports = {
  getContainers,
  getSuppliers,
  getProducts,
  getShips,
  updateContainer,
  updateShip,
  updateSupplier,
  updateProduct
};