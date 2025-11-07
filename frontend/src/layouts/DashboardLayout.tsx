import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Menu, 
  X, 
  Home, 
  Package, 
  FileText, 
  Users, 
  Settings, 
  LogOut,
  Ship,
  Anchor,
  Wrench,
  Cloud,
  Container,
  UserPlus
} from 'lucide-react';

const DashboardLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getNavigationItems = () => {
    const baseItems = [
      { name: 'Dashboard', href: '/dashboard', icon: Home },
    ];

    if (user?.userType === 'customer') {
      return [
        { name: 'New Booking', href: '/dashboard/new-booking', icon: Package },
        { name: 'My Bookings', href: '/dashboard/bookings', icon: Ship },
        { name: 'Invoices', href: '/dashboard/invoices', icon: FileText },
        { name: 'Track Shipment', href: '/dashboard/tracking', icon: Anchor },
      ];
    }

    // Admin navigation based on role
    const adminItems = [
      ...baseItems,
      { name: 'Bookings', href: '/dashboard/bookings', icon: Ship },
    ];

    // Add Invoices for non-Port Authority roles
    if (user?.role !== 'Port Authority') {
      adminItems.push({ name: 'Invoices', href: '/dashboard/invoices', icon: FileText });
    }

    // Helper function to conditionally add Cargo Allocation menu item
    const addCargoAllocationIfAuthorized = (items: any[]) => {
      // Hide Cargo Allocation for Port Authority and Finance users
      if (user?.role !== 'Port Authority' && user?.role !== 'Finance') {
        items.push({ name: 'Cargo Allocation', href: '/dashboard/cargo-allocation', icon: Container });
      }
      return items;
    };

    // Helper function to conditionally add Settings menu item
    const addSettingsIfAuthorized = (items: any[]) => {
      // Hide Settings only for Operations Manager users
      if (user?.role !== 'Operations Manager') {
        items.push({ name: 'Settings', href: '/dashboard/settings', icon: Settings });
      }
      return items;
    };

    switch (user?.role) {
      case 'Admin':
        return addSettingsIfAuthorized(addCargoAllocationIfAuthorized([
          ...adminItems,
          { name: 'Users', href: '/dashboard/users', icon: Users },
          { name: 'Ports', href: '/dashboard/ports', icon: Ship },
        ]));
      case 'Operations Manager':
        return addSettingsIfAuthorized(addCargoAllocationIfAuthorized([
          ...adminItems,
          { name: 'Registrations', href: '/dashboard/registrations', icon: UserPlus },
        ]));
      case 'Finance':
        return addSettingsIfAuthorized(addCargoAllocationIfAuthorized([
          ...adminItems,
        ]));

      case 'Port Authority':
        return addSettingsIfAuthorized([
          ...baseItems,
          { name: 'Port Operations', href: '/dashboard/port-operations', icon: Anchor },
          // Note: Cargo Allocation is intentionally hidden for Port Authority users
          { name: 'Ports', href: '/dashboard/ports', icon: Ship },
          { name: 'Weather', href: '/dashboard/weather', icon: Cloud },
        ]);
      default:
        return addSettingsIfAuthorized(addCargoAllocationIfAuthorized(adminItems));
    }
  };

  const navigation = getNavigationItems();

  return (
    <div className="h-screen flex overflow-hidden bg-gray-100">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 flex z-40 md:hidden ${sidebarOpen ? '' : 'pointer-events-none'}`}>
        <div className={`fixed inset-0 bg-gray-600 bg-opacity-75 ${sidebarOpen ? 'opacity-100' : 'opacity-0'} transition-opacity ease-linear duration-300`} onClick={() => setSidebarOpen(false)}></div>
        <div className={`relative flex-1 flex flex-col max-w-xs w-full bg-white ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition ease-in-out duration-300 transform`}>
          <div className="absolute top-0 right-0 -mr-12 pt-2">
            <button
              className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-6 w-6 text-white" />
            </button>
          </div>
          <SidebarContent navigation={navigation} user={user} onLogout={handleLogout} />
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:flex md:flex-shrink-0">
        <div className="flex flex-col w-64">
          <SidebarContent navigation={navigation} user={user} onLogout={handleLogout} />
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col w-0 flex-1 overflow-hidden">
        <div className="md:hidden pl-1 pt-1 sm:pl-3 sm:pt-3">
          <button
            className="-ml-0.5 -mt-0.5 h-12 w-12 inline-flex items-center justify-center rounded-md text-gray-500 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
        <main className="flex-1 relative z-0 overflow-y-auto focus:outline-none">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

const SidebarContent: React.FC<{
  navigation: any[];
  user: any;
  onLogout: () => void;
}> = ({ navigation, user, onLogout }) => {
  const location = useLocation();

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      <div className="flex items-center h-16 flex-shrink-0 px-4 bg-primary-600">
        <Ship className="h-8 w-8 text-white" />
        <span className="ml-2 text-xl font-semibold text-white">LogiPro</span>
      </div>
      <div className="flex-1 flex flex-col overflow-y-auto">
        <nav className="flex-1 px-2 py-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`${
                  isActive
                    ? 'bg-primary-100 border-primary-500 text-primary-700'
                    : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                } group flex items-center px-2 py-2 text-sm font-medium border-l-4 transition-colors`}
              >
                <item.icon className="mr-3 h-5 w-5" />
                {item.name}
              </Link>
            );
          })}
        </nav>
        <div className="flex-shrink-0 flex border-t border-gray-200 p-4">
          <div className="flex-shrink-0 w-full group block">
            <div className="flex items-center">
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-700">{user?.name}</p>
                <p className="text-xs font-medium text-gray-500">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="mt-3 w-full flex items-center px-2 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md transition-colors"
            >
              <LogOut className="mr-3 h-5 w-5" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;