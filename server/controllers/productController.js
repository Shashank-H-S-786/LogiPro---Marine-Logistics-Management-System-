const db = require('../config/db');

// Get all products
const getAllProducts = async (req, res) => {
  try {
    console.log('Getting products...');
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
    
    const [products] = await db.execute(query);
    console.log('Products fetched:', products.length);
    res.json(products);
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ message: 'Error fetching products' });
  }
};

// Add new product
const addProduct = async (req, res) => {
  try {
    const { Product_Name, Product_Type, Quantity, Supplier_ID, PricePerItem } = req.body;
    console.log('Adding product:', { Product_Name, Product_Type, Quantity, Supplier_ID, PricePerItem });
    
    const query = `
      INSERT INTO product (Product_Name, Product_Type, Quantity, Supplier_ID, PricePerItem, Created_At)
      VALUES (?, ?, ?, ?, ?, NOW())
    `;
    
    const [result] = await db.execute(query, [
      Product_Name, 
      Product_Type, 
      Quantity, 
      Supplier_ID, 
      PricePerItem
    ]);
    
    console.log('Product added with ID:', result.insertId);
    res.status(201).json({ 
      message: 'Product added successfully',
      productId: result.insertId
    });
  } catch (err) {
    console.error('Error adding product:', err);
    res.status(500).json({ message: 'Error adding product' });
  }
};

// Update product
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { Product_Name, Product_Type, Quantity, Supplier_ID, PricePerItem } = req.body;
    console.log('Updating product:', id, { Product_Name, Product_Type, Quantity, Supplier_ID, PricePerItem });
    
    const query = `
      UPDATE product 
      SET Product_Name=?, Product_Type=?, Quantity=?, Supplier_ID=?, PricePerItem=? 
      WHERE Product_ID=?
    `;
    
    const [result] = await db.execute(query, [
      Product_Name, 
      Product_Type, 
      Quantity, 
      Supplier_ID, 
      PricePerItem, 
      id
    ]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    console.log('Product updated successfully');
    res.json({ message: 'Product updated successfully' });
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ message: 'Error updating product' });
  }
};

module.exports = {
  getAllProducts,
  addProduct,
  updateProduct
};