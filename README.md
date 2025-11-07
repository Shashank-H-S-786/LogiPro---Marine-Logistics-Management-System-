# LogiPro Dashboard

A comprehensive full-stack marine logistics management system built with React, TypeScript, Node.js, Express, and MySQL.

## 🚀 Features

### Frontend (React + TypeScript + Vite + TailwindCSS)
- **Authentication**: JWT-based login/register for customers and admin users
- **Role-based Dashboards**: Different interfaces for Admin, Operations Manager, Finance, Port Authority, and Customers
- **Booking Management**: Create, track, and manage shipment bookings
- **Invoice System**: View invoices with mock UPI payment integration
- **Responsive Design**: Mobile-friendly interface with TailwindCSS
- **Interactive Charts**: Analytics visualization with Recharts
- **Port Mapping**: Integration ready for react-leaflet maps

### Backend (Node.js + Express + MySQL)
- **RESTful API**: Clean API structure with proper error handling
- **JWT Authentication**: Secure token-based authentication with HttpOnly cookies
- **Role-based Access Control**: Middleware for protecting routes based on user roles
- **Database Integration**: MySQL with connection pooling
- **Password Security**: Bcrypt hashing for secure password storage

### Database (MySQL)
- **Comprehensive Schema**: 9 tables with proper relationships
- **Triggers**: Automated business logic for bookings, invoices, and inventory
- **Stored Procedures**: Complex queries for weather and shipment status
- **Functions**: Utility functions for calculations and reporting

## 📁 Project Structure

```
logipro-dashboard/
├── frontend/                 # React TypeScript frontend
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # React context (Auth)
│   │   ├── hooks/           # Custom React hooks
│   │   ├── layouts/         # Layout components
│   │   ├── pages/           # Page components
│   │   ├── routes/          # Route protection
│   │   ├── services/        # API services
│   │   └── types.ts         # TypeScript definitions
│   └── package.json
├── server/                  # Node.js Express backend
│   ├── config/             # Database configuration
│   ├── controllers/        # Route controllers
│   ├── middleware/         # Custom middleware
│   ├── models/             # Database models
│   ├── routes/             # API routes
│   ├── utils/              # Utility functions
│   └── server.js
├── database/               # Database files
│   ├── schema.sql         # Complete database schema
│   └── seed.sql           # Sample data
└── package.json           # Root package.json
```

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

### 1. Clone the Repository
```bash
git clone <repository-url>
cd logipro-dashboard
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install all dependencies (frontend + backend)
npm run install-all
```

### 3. Database Setup
```bash
# Create and setup the database
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 4. Environment Configuration
Create a `.env` file in the `server/` directory:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=logisticsdb
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
PORT=5000
NODE_ENV=development
```

### 5. Start the Application

#### Development Mode (Both servers)
```bash
npm start
```

#### Individual Servers
```bash
# Frontend only (http://localhost:5173)
npm run dev

# Backend only (http://localhost:5000)
npm run api
```

## 🔐 Demo Credentials

### Customer Login
- **Email**: alice@example.com
- **Password**: password (Note: Use actual hashed password from seed data)

### Admin Logins
- **Admin**: admin@logipro.com / password
- **Operations**: operations@logipro.com / password
- **Finance**: finance@logipro.com / password

- **Port Authority**: port@logipro.com / password

## 🎯 User Roles & Permissions

### Customer
- View personal dashboard with booking/invoice stats
- Create new bookings
- View and manage personal bookings
- View and pay invoices (mock UPI payment)

### Admin
- Full system access
- User management
- System analytics
- All booking and invoice management

### Operations Manager
- Booking management
- Port operations
- Analytics dashboard
- Status updates

### Finance
- Invoice management
- Financial reporting
- Payment tracking
- Revenue analytics



### Port Authority
- Port operations management
- Weather monitoring
- Port utilization tracking

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Customer registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile

### Bookings
- `GET /api/bookings` - Get bookings (filtered by user role)
- `POST /api/bookings` - Create new booking (customers only)
- `PUT /api/bookings/:id/status` - Update booking status (admin only)
- `GET /api/bookings/products` - Get available products
- `GET /api/bookings/ports` - Get all ports

### Invoices
- `GET /api/invoices` - Get invoices (filtered by user role)
- `GET /api/invoices/:id` - Get specific invoice
- `PUT /api/invoices/:id/payment` - Update payment status

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/activity` - Get recent activity

## 🎨 UI Components

### Core Components
- **Button**: Customizable button with loading states
- **Card**: Container component with optional title
- **Table**: Data table with sorting and pagination
- **Modal**: Overlay modal for forms and confirmations
- **Spinner**: Loading indicator

### Specialized Components
- **PaymentModal**: Mock UPI payment interface
- **DashboardLayout**: Main application layout with sidebar
- **ProtectedRoute**: Route protection based on authentication and roles

## 📊 Database Schema

### Key Tables
- **admin_user**: System administrators and staff
- **customer**: Customer accounts
- **booking**: Shipment bookings
- **invoice**: Billing and payments
- **product**: Available products for shipping
- **port**: Global port network
- **tracking**: Shipment tracking information

- **weather**: Port weather conditions

### Triggers
- Automatic booking date setting
- Product quantity reduction on booking
- Invoice generation on booking creation
- Payment status updates
- Tracking audit trail

## 🚀 Deployment

### Frontend Build
```bash
cd frontend
npm run build
```

### Production Environment
1. Set `NODE_ENV=production` in server `.env`
2. Configure production database
3. Set secure JWT secret
4. Enable HTTPS
5. Configure CORS for production domain

## 🔮 Future Enhancements

- Real-time tracking with WebSocket integration
- Actual payment gateway integration (Stripe, PayPal)
- Interactive port maps with react-leaflet
- Email notifications for booking updates
- Advanced analytics and reporting
- Mobile app development
- Multi-language support
- Document management system

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

---

**LogiPro Dashboard** - Streamlining marine logistics management with modern web technologies.