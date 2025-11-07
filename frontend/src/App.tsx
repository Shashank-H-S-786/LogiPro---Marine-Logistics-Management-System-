import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import ErrorBoundary from './components/ErrorBoundary';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import CreateAdminUser from './pages/CreateAdminUser';
import Dashboard from './pages/Dashboard';
import Bookings from './pages/Bookings';
import NewBooking from './pages/NewBooking';
import Invoices from './pages/Invoices';
import Weather from './pages/Weather';
import Tracking from './pages/Tracking';
import PortOperations from './pages/PortOperations';
import UpdateBooking from './pages/UpdateBooking';
import Ports from './pages/Ports';
import OperationsBookings from './pages/OperationsBookings';
import CargoAllocation from './pages/CargoAllocation';
import Registrations from './pages/Registrations';
import AddProduct from './pages/AddProduct';
import AddShip from './pages/AddShip';
import AddSupplier from './pages/AddSupplier';
import AddContainer from './pages/AddContainer';
import UpdateProduct from './pages/UpdateProduct';
import UpdateShip from './pages/UpdateShip';
import UpdateSupplier from './pages/UpdateSupplier';
import UpdateContainer from './pages/UpdateContainer';
import EditProduct from './pages/EditProduct';
import UserManagement from './pages/UserManagement';

// Component to handle default route based on user type
const CustomerDefaultRoute: React.FC = () => {
  const { user } = useAuth();
  
  if (user?.userType === 'customer') {
    return <Navigate to="/dashboard/new-booking" replace />;
  }
  
  return <Dashboard />;
};

// Component to route bookings based on user role
const BookingsRouter: React.FC = () => {
  const { user } = useAuth();
  
  if (user?.role === 'Operations Manager') {
    return <OperationsBookings />;
  }
  
  return <Bookings />;
};

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
      <Router 
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true
        }}
      >
        <div className="App">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/admin/create" element={<CreateAdminUser />} />
            
            {/* Protected routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }>
              <Route index element={<CustomerDefaultRoute />} />
              <Route path="bookings" element={
                <ProtectedRoute>
                  <BookingsRouter />
                </ProtectedRoute>
              } />
              <Route path="new-booking" element={
                <ProtectedRoute allowedRoles={['Customer']}>
                  <NewBooking />
                </ProtectedRoute>
              } />
              <Route path="invoices" element={<Invoices />} />
              
              {/* Admin-only routes */}
              <Route path="users" element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <UserManagement />
                </ProtectedRoute>
              } />
              

              
              <Route path="port-operations" element={
                <ProtectedRoute allowedRoles={['Port Authority']}>
                  <PortOperations />
                </ProtectedRoute>
              } />
              
              <Route path="port-operations/update-booking/:bookingId" element={
                <ProtectedRoute allowedRoles={['Port Authority']}>
                  <UpdateBooking />
                </ProtectedRoute>
              } />
              
              <Route path="ports" element={
                <ProtectedRoute allowedRoles={['Port Authority', 'Admin']}>
                  <Ports />
                </ProtectedRoute>
              } />
              
              <Route path="cargo-allocation" element={
                <ProtectedRoute allowedRoles={['Operations Manager', 'Admin', 'Port Authority']}>
                  <CargoAllocation />
                </ProtectedRoute>
              } />
              
              <Route path="registrations" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <Registrations />
                </ProtectedRoute>
              } />
              
              {/* Registration Add Routes */}
              <Route path="registrations/product/add" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <AddProduct />
                </ProtectedRoute>
              } />
              <Route path="registrations/ship/add" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <AddShip />
                </ProtectedRoute>
              } />
              <Route path="registrations/supplier/add" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <AddSupplier />
                </ProtectedRoute>
              } />
              <Route path="registrations/container/add" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <AddContainer />
                </ProtectedRoute>
              } />
              
              {/* Registration Update Routes */}
              <Route path="registrations/product/update" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <UpdateProduct />
                </ProtectedRoute>
              } />
              <Route path="registrations/product/update/:id" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <EditProduct />
                </ProtectedRoute>
              } />
              <Route path="registrations/ship/update" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <UpdateShip />
                </ProtectedRoute>
              } />
              <Route path="registrations/ship/update/:id" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <UpdateShip />
                </ProtectedRoute>
              } />
              <Route path="registrations/supplier/update" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <UpdateSupplier />
                </ProtectedRoute>
              } />
              <Route path="registrations/supplier/update/:id" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <UpdateSupplier />
                </ProtectedRoute>
              } />
              <Route path="registrations/container/update" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <UpdateContainer />
                </ProtectedRoute>
              } />
              <Route path="registrations/container/update/:id" element={
                <ProtectedRoute allowedRoles={['Operations Manager']}>
                  <UpdateContainer />
                </ProtectedRoute>
              } />
              

              
              <Route path="weather" element={
                <ProtectedRoute allowedRoles={['Port Authority', 'Admin']}>
                  <Weather />
                </ProtectedRoute>
              } />
              
              <Route path="tracking" element={<Tracking />} />
              
              <Route path="settings" element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <div className="p-6">
                    <h1 className="text-2xl font-semibold">Settings</h1>
                    <p className="text-gray-600 mt-2">System settings and configuration would be implemented here.</p>
                  </div>
                </ProtectedRoute>
              } />
            </Route>
            
            {/* Redirect root to login */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            
            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;