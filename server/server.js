// Load environment variables first
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth');
const bookingRoutes = require('./routes/bookings');
const invoiceRoutes = require('./routes/invoices');
const dashboardRoutes = require('./routes/dashboard');
const weatherRoutes = require('./routes/weather');
const trackingRoutes = require('./routes/tracking');
const portRoutes = require('./routes/ports');
const operationsRoutes = require('./routes/operations');
const shipRoutes = require('./routes/ships');
const containerRoutes = require('./routes/containers');
const supplierRoutes = require('./routes/suppliers');
const productRoutes = require('./routes/products');
const registrationRoutes = require('./routes/registrationRoutes');
const cargoRoutes = require('./routes/cargo');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'], // Support both Vite ports
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/shipments', trackingRoutes); // Add shipments route that uses tracking controller
app.use('/api/ports', portRoutes);
app.use('/api/operations', operationsRoutes);
app.use('/api/ships', shipRoutes);
app.use('/api/containers', containerRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cargo', cargoRoutes);
app.use('/api', registrationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ message: 'LogiPro API is running!' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});





 
