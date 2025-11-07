const jwt = require('jsonwebtoken');
const db = require('../config/db');

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    
    if (!token) {
      console.log('❌ Auth failed: No token provided');
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('🔍 Token decoded:', { userId: decoded.userId, userType: decoded.userType });
    
    // Check if user exists in database
    let user;
    if (decoded.userType === 'admin') {
      const [rows] = await db.execute(
        'SELECT User_ID as id, Name as name, Email as email, Role as role FROM admin_user WHERE User_ID = ?',
        [decoded.userId]
      );
      user = rows[0];
      if (user) user.userType = 'admin';
    } else {
      const [rows] = await db.execute(
        'SELECT Customer_ID as id, CONCAT(First_Name, " ", Last_Name) as name, Email as email FROM customer WHERE Customer_ID = ?',
        [decoded.userId]
      );
      user = rows[0];
      if (user) {
        user.userType = 'customer';
        user.role = 'Customer';
      }
    }

    if (!user) {
      console.log('❌ Auth failed: User not found in database');
      return res.status(401).json({ message: 'User not found' });
    }

    console.log('✅ Auth success:', { id: user.id, name: user.name, role: user.role, userType: user.userType });
    req.user = user;
    next();
  } catch (error) {
    console.error('❌ Auth middleware error:', error);
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      console.log('❌ Role check failed: No user in request');
      return res.status(401).json({ message: 'Authentication required' });
    }

    console.log(`🔍 Role check: User role "${req.user.role}" against required roles [${roles.join(', ')}]`);
    
    if (!roles.includes(req.user.role)) {
      console.log(`❌ Role check failed: User role "${req.user.role}" not in required roles [${roles.join(', ')}]`);
      return res.status(403).json({ 
        message: 'Insufficient permissions',
        userRole: req.user.role,
        requiredRoles: roles
      });
    }

    console.log(`✅ Role check passed: User role "${req.user.role}" is authorized`);
    next();
  };
};

module.exports = { authMiddleware, requireRole };