const jwt = require('jsonwebtoken');
const db = require('../config/db');

const generateToken = (userId, userType, role) => {
  return jwt.sign(
    { userId, userType, role },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
};

const login = async (req, res) => {
  try {
    const { email, password, userType } = req.body;

    if (!email || !password || !userType) {
      return res.status(400).json({ message: 'Email, password, and user type are required' });
    }

    let user;
    let query;
    let userRole;

    if (userType === 'admin') {
      query = 'SELECT User_ID as id, Name as name, Email as email, Password as password, Role as role FROM admin_user WHERE Email = ?';
    } else {
      query = 'SELECT Customer_ID as id, CONCAT(First_Name, " ", Last_Name) as name, Email as email, Password as password FROM customer WHERE Email = ?';
    }

    const [rows] = await db.execute(query, [email]);
    user = rows[0];

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Direct password comparison (no hashing)
    if (password !== user.password) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    userRole = userType === 'admin' ? user.role : 'Customer';
    const token = generateToken(user.id, userType, userRole);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: userRole,
        userType
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const register = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, address, password } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }

    // Check if customer already exists
    const [existingUser] = await db.execute(
      'SELECT Customer_ID FROM customer WHERE Email = ?',
      [email]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Store password as plain text
    const [result] = await db.execute(
      'INSERT INTO customer (First_Name, Last_Name, Email, Phone, Address, Password) VALUES (?, ?, ?, ?, ?, ?)',
      [firstName, lastName, email, phone, address, password]
    );

    const token = generateToken(result.insertId, 'customer', 'Customer');

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000
    });

    res.status(201).json({
      message: 'Registration successful',
      user: {
        id: result.insertId,
        name: `${firstName} ${lastName}`,
        email,
        role: 'Customer',
        userType: 'customer'
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createAdminUser = async (req, res) => {
  try {
    const { name, email, role, password } = req.body;

    if (!name || !email || !role || !password) {
      return res.status(400).json({ message: 'Name, email, role, and password are required' });
    }

    // Validate role
    const validRoles = ['Admin', 'Operations Manager', 'Finance', 'Port Authority'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role selected' });
    }

    // Check if admin user already exists
    const [existingUser] = await db.execute(
      'SELECT User_ID FROM admin_user WHERE Email = ?',
      [email]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Store password as plain text (matching current system)
    const [result] = await db.execute(
      'INSERT INTO admin_user (Name, Email, Role, Password) VALUES (?, ?, ?, ?)',
      [name, email, role, password]
    );

    res.status(201).json({
      message: 'Admin user created successfully',
      user: {
        id: result.insertId,
        name,
        email,
        role,
        userType: 'admin'
      }
    });
  } catch (error) {
    console.error('Create admin user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const logout = (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logout successful' });
};

const getProfile = async (req, res) => {
  try {
    res.json({ user: req.user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getAdminUsers = async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT User_ID as id, Name as name, Email as email, Role as role, created_at as dateCreated FROM admin_user ORDER BY created_at DESC'
    );

    res.json(rows);
  } catch (error) {
    console.error('Get admin users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateAdminUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role } = req.body;

    if (!name || !email || !role) {
      return res.status(400).json({ message: 'Name, email, and role are required' });
    }

    // Validate role
    const validRoles = ['Admin', 'Operations Manager', 'Finance', 'Port Authority'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role selected' });
    }

    // Check if email is already taken by another user
    const [existingUser] = await db.execute(
      'SELECT User_ID FROM admin_user WHERE Email = ? AND User_ID != ?',
      [email, id]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    // Update the admin user
    const [result] = await db.execute(
      'UPDATE admin_user SET Name = ?, Email = ?, Role = ? WHERE User_ID = ?',
      [name, email, role, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    res.json({ message: 'Admin details updated successfully' });
  } catch (error) {
    console.error('Update admin user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteAdminUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if the admin user exists
    const [existingUser] = await db.execute(
      'SELECT User_ID, Name FROM admin_user WHERE User_ID = ?',
      [id]
    );

    if (existingUser.length === 0) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    // Delete the admin user
    const [result] = await db.execute(
      'DELETE FROM admin_user WHERE User_ID = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    res.json({ 
      message: 'Admin user deleted successfully',
      deletedUser: existingUser[0].Name
    });
  } catch (error) {
    console.error('Delete admin user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  login,
  register,
  createAdminUser,
  logout,
  getProfile,
  getAdminUsers,
  updateAdminUser,
  deleteAdminUser
};