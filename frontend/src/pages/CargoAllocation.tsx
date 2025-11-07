import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import AccessDenied from '../components/AccessDenied';

import { operationsAPI, shipsAPI, dashboardAPI, bookingAPI, cargoAPI } from '../services/api';
import api from '../services/api';
import { CargoAllocation, UnallocatedBooking, Ship, Container, AllocatedShipBooking } from '../types';
import { 
  Ship as ShipIcon, 
  Package, 
  MapPin, 
  Calendar, 
  User, 
  Container as ContainerIcon,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  AlertCircle,
  Search,
  DollarSign
} from 'lucide-react';

const CargoAllocationPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Role-based access control: Hide from Port Authority and Finance users
  if (user?.role === 'Port Authority' || user?.role === 'Finance') {
    return (
      <AccessDenied
        title="Cargo Allocation Access Restricted"
        message="This feature is only available for Operations Managers and Administrators. Finance and Port Authority users don't have access to cargo allocation functionality."
        allowedRoles={['Operations Manager', 'Admin']}
        currentRole={user.role}
      />
    );
  }
  const [unallocatedBookings, setUnallocatedBookings] = useState<UnallocatedBooking[]>([]);

  const [cargoAllocations, setCargoAllocations] = useState<CargoAllocation[]>([]);
  const [allocatedShipBookings, setAllocatedShipBookings] = useState<AllocatedShipBooking[]>([]);
  const [ships, setShips] = useState<Ship[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [captains, setCaptains] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAllocationModal, setShowAllocationModal] = useState(false);
  const [editingAllocation, setEditingAllocation] = useState<CargoAllocation | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<UnallocatedBooking | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [portFilter, setPortFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Form state
  const [allocationForm, setAllocationForm] = useState({
    bookingId: 0,
    containerId: 0,
    shipId: 0,
    captainId: 0,
    departureDate: '',
    estimatedArrival: '',
    remarks: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch pending bookings using the specified endpoint
      const [pendingBookings, shipsData, containersData, captainsData] = await Promise.all([
        bookingAPI.getBookings('Pending').catch(() => []),
        shipsAPI.getShips().catch(() => []),
        shipsAPI.getContainers().catch(() => []),
        shipsAPI.getCaptains().catch(() => [])
      ]);
      
      // Debug: Log the first booking to see available fields
      if (pendingBookings.length > 0) {
        console.log('Sample booking data:', pendingBookings[0]);
      }
      
      // Transform booking data to match UnallocatedBooking interface
      const transformedBookings = pendingBookings.map(booking => {
        // Calculate total amount: Handle Amount as string or number, fallback to Quantity * PricePerItem
        let calculatedAmount = null;
        if (booking.Amount) {
          // Handle Amount as either string or number
          const amountValue = typeof booking.Amount === 'string' ? parseFloat(booking.Amount) : booking.Amount;
          if (!isNaN(amountValue) && amountValue > 0) {
            calculatedAmount = amountValue;
          }
        }
        
        // Fallback to calculation if Amount is not available or invalid
        if (!calculatedAmount && booking.Quantity && booking.PricePerItem && 
            typeof booking.Quantity === 'number' && 
            typeof booking.PricePerItem === 'number') {
          calculatedAmount = booking.Quantity * booking.PricePerItem;
        }
        
        return {
          Booking_ID: booking.Booking_ID,
          Status: booking.Status,
          Booking_Date: booking.Booking_Date,
          Quantity: booking.Quantity,
          Amount: calculatedAmount,
          Customer_Name: booking.Customer_Name || 'Unknown Customer',
          Product_Name: booking.Product_Name || 'Unknown Product',
          Origin_Port: booking.Origin_Port || 'Unknown Origin',
          Dest_Port: booking.Dest_Port || 'Unknown Destination'
        };
      });
      
      setUnallocatedBookings(transformedBookings);
      
      // Fetch cargo allocations using the new cargo API
      try {
        const allocations = await cargoAPI.getAllocations();
        setCargoAllocations(allocations || []);
      } catch (error) {
        console.warn('Cargo allocation API not available, trying fallback');
        try {
          const allocationsFromOperations = await operationsAPI.getCargoAllocations().catch(() => []);
          setCargoAllocations(allocationsFromOperations || []);
        } catch (fallbackError) {
          console.warn('Operations cargo allocation API also not available');
          setCargoAllocations([]);
        }
      }

      // Fetch allocated ship bookings for port authority view
      try {
        const allocatedBookings = await cargoAPI.getAllocatedShipBookings();
        setAllocatedShipBookings(allocatedBookings || []);
      } catch (error) {
        console.warn('Allocated ship bookings API not available');
        setAllocatedShipBookings([]);
      }
      
      setShips(shipsData || []);
      setContainers(containersData || []);
      setCaptains(captainsData || []);
    } catch (error) {
      console.error('Error fetching cargo allocation data:', error);
      // Set empty arrays as fallback
      setUnallocatedBookings([]);
      setCargoAllocations([]);
      setShips([]);
      setContainers([]);
      setCaptains([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAllocateCargo = (booking: UnallocatedBooking) => {
    setSelectedBooking(booking);
    setEditingAllocation(null);
    
    // Set default dates
    const today = new Date();
    const departureDate = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000); // 3 days from now
    const arrivalDate = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000); // 10 days from now
    
    setAllocationForm({
      bookingId: booking.Booking_ID,
      containerId: 0,
      shipId: 0,
      captainId: 0,
      departureDate: departureDate.toISOString().split('T')[0],
      estimatedArrival: arrivalDate.toISOString().split('T')[0],
      remarks: ''
    });
    setShowAllocationModal(true);
  };

  const handleEditAllocation = (allocation: CargoAllocation) => {
    setEditingAllocation(allocation);
    setSelectedBooking(null);
    
    // Find the IDs from the names for editing
    const selectedContainer = containers.find(c => c.Container_No === allocation.Container_No);
    const selectedShip = ships.find(s => s.Ship_Name === allocation.Ship_Name);
    const selectedCaptain = captains.find(c => c.Captain_Name === allocation.Captain_Name);
    
    if (!selectedContainer || !selectedShip || !selectedCaptain) {
      alert('Unable to edit allocation: Some referenced data (container, ship, or captain) could not be found.');
      return;
    }
    
    setAllocationForm({
      bookingId: allocation.Booking_ID,
      containerId: selectedContainer.Container_ID,
      shipId: selectedShip.Ship_ID,
      captainId: selectedCaptain.Captain_ID,
      departureDate: allocation.Departure_Date || '',
      estimatedArrival: allocation.Estimated_Arrival || '',
      remarks: allocation.Remarks || ''
    });
    setShowAllocationModal(true);
  };

  const handleSaveAllocation = async () => {
    try {
      setSaving(true);
      
      // Check user permissions first
      if (!user || (user.role !== 'Operations Manager' && user.role !== 'Admin')) {
        alert('Access denied: You need Operations Manager or Admin role to allocate cargo.');
        return;
      }
      
      // Validate required fields
      if (!allocationForm.bookingId || allocationForm.bookingId <= 0) {
        alert('Invalid booking ID. Please refresh the page and try again.');
        return;
      }
      if (!allocationForm.containerId || allocationForm.containerId <= 0) {
        alert('Please select a container.');
        return;
      }
      if (!allocationForm.shipId || allocationForm.shipId <= 0) {
        alert('Please select a ship.');
        return;
      }
      if (!allocationForm.captainId || allocationForm.captainId <= 0) {
        alert('Please select a captain.');
        return;
      }
      
      // Prepare data for cargo allocation using the correct API format
      const allocationData = {
        Booking_ID: allocationForm.bookingId,
        Container_ID: allocationForm.containerId,
        Ship_ID: allocationForm.shipId,
        Captain_ID: allocationForm.captainId,
        Departure_Date: allocationForm.departureDate || null,
        Estimated_Arrival: allocationForm.estimatedArrival || null,
        Remarks: allocationForm.remarks || null
      };
      
      console.log('Sending allocation data:', allocationData);
      console.log('User role:', user.role);
      
      if (editingAllocation) {
        // Update existing allocation
        await cargoAPI.updateAllocation(editingAllocation.Allocation_ID, allocationData);
        alert('Cargo allocation updated successfully!');
      } else {
        // Create new allocation using the correct API method
        await cargoAPI.allocate(allocationData);
        
        // Update booking status to 'Confirmed' - PUT /api/bookings/:id/status
        await bookingAPI.updateBookingStatus(allocationForm.bookingId, 'Confirmed');
        
        // Show success toast
        alert('✅ Cargo successfully allocated and booking confirmed!');
        
        // Remove the booking from pending list
        setUnallocatedBookings(prev => prev.filter(b => b.Booking_ID !== allocationForm.bookingId));
      }
      
      setShowAllocationModal(false);
      await fetchData(); // Refresh the data to show updated state
      
    } catch (error: any) {
      console.error('Error saving cargo allocation:', error);
      
      // Handle specific error cases
      if (error?.response?.status === 403) {
        alert('Access denied: You do not have permission to allocate cargo. Please contact your administrator.');
      } else if (error?.response?.status === 401) {
        alert('Authentication required: Please log in again.');
        // Optionally redirect to login
      } else {
        const errorMessage = error?.response?.data?.error || error?.message || 'Unknown error occurred';
        alert(`Unable to save cargo allocation: ${errorMessage}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAllocation = async (allocationId: number | string) => {
    if (!confirm('Are you sure you want to delete this cargo allocation?')) {
      return;
    }
    
    try {
      await cargoAPI.deleteAllocation(allocationId as number);
      await fetchData();
    } catch (error) {
      console.error('Error deleting cargo allocation:', error);
      console.warn('Cargo allocation API not available, simulating delete success');
      
      // Remove from local state for demo purposes
      const deletedAllocation = cargoAllocations.find(a => a.Allocation_ID === allocationId);
      setCargoAllocations(prev => prev.filter(a => a.Allocation_ID !== allocationId));
      
      // If this was a mock allocation, add the booking back to unallocated list
      if (deletedAllocation && typeof allocationId === 'number' && allocationId > 1000000000) {
        // This is a mock allocation (timestamp-based ID), add booking back
        const bookingToRestore = {
          Booking_ID: deletedAllocation.Booking_ID,
          Status: 'Pending',
          Booking_Date: new Date().toISOString().split('T')[0],
          Quantity: 1,
          Customer_Name: deletedAllocation.Customer_Name || 'Unknown Customer',
          Product_Name: deletedAllocation.Product_Name || 'Unknown Product',
          Origin_Port: deletedAllocation.Origin_Port || 'Unknown Origin',
          Dest_Port: deletedAllocation.Dest_Port || 'Unknown Destination'
        };
        setUnallocatedBookings(prev => [...prev, bookingToRestore]);
      }
    }
  };

  const resetForm = () => {
    setAllocationForm({
      bookingId: 0,
      containerId: 0,
      shipId: 0,
      captainId: 0,
      departureDate: '',
      estimatedArrival: '',
      remarks: ''
    });
    setSelectedBooking(null);
    setEditingAllocation(null);
    setShowAllocationModal(false);
  };

  // All allocations are now real allocations
  
  // Filter allocations based on search term (Ship Name, Customer Name, or Booking ID)
  const filteredAllocations = cargoAllocations.filter(allocation => {
    const matchesSearch = searchTerm === '' || 
      allocation.Ship_Name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      allocation.Customer_Name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      allocation.Booking_ID.toString().includes(searchTerm);
    
    return matchesSearch;
  });

  // Filter allocated ship bookings based on port and status
  const filteredAllocatedBookings = allocatedShipBookings.filter(booking => {
    const matchesPort = portFilter === '' || 
      booking.Origin_Port.toLowerCase().includes(portFilter.toLowerCase()) ||
      booking.Dest_Port.toLowerCase().includes(portFilter.toLowerCase());
    
    const matchesStatus = statusFilter === '' || 
      booking.Booking_Status.toLowerCase().includes(statusFilter.toLowerCase()) ||
      booking.Ship_Status?.toLowerCase().includes(statusFilter.toLowerCase());
    
    const matchesSearch = searchTerm === '' || 
      booking.Ship_Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.Container_No.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.Customer_Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.Booking_ID.toString().includes(searchTerm);
    
    return matchesPort && matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">🚢 Cargo Allocation</h1>
          <p className="mt-1 text-sm text-gray-600">
            Allocate shipment details including container numbers, ships, and captains for confirmed bookings
          </p>
        </div>
      </div>

      {/* Pending Allocation Table */}
      <Card>
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            🚧 Pending Cargo Allocations
          </h3>
          <p className="text-sm text-gray-600">
            Bookings awaiting cargo allocation
          </p>
        </div>

        {unallocatedBookings.length === 0 ? (
          <div className="text-center py-12">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <p className="text-gray-500 mt-2">No pending allocations found</p>
            <p className="text-sm text-gray-400">All bookings have been allocated</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Booking ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {unallocatedBookings.map((booking) => (
                  <tr key={booking.Booking_ID} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{booking.Booking_ID}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <User className="h-4 w-4 text-gray-400 mr-2" />
                        {booking.Customer_Name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Package className="h-4 w-4 text-gray-400 mr-2" />
                        {booking.Product_Name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {booking.Quantity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <DollarSign className="h-4 w-4 text-gray-400 mr-1" />
                        {booking.Amount && typeof booking.Amount === 'number' && booking.Amount > 0 
                          ? `₹${booking.Amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` 
                          : '₹0.00'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                        {booking.Status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <Button
                        onClick={() => handleAllocateCargo(booking)}
                        className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white"
                        size="sm"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Allocate Cargo</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>



      {/* Allocated Cargo Bookings - Operations Manager View */}
      {user?.role !== 'Port Authority' && (
        <Card title="🚢 Allocated Cargo Bookings">
        <div className="mb-4 flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search by Ship Name, Customer Name, or Booking ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>
        </div>

        {filteredAllocations.length === 0 ? (
          <div className="text-center py-8">
            <ShipIcon className="mx-auto h-12 w-12 text-gray-400" />
            <p className="text-gray-500 mt-2">
              {searchTerm ? 'No allocations match your search' : 'No allocated cargo available'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-gray-200" style={{ minWidth: '1200px' }}>
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Booking ID
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer Name
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product Name
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Container No
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ship Name
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Captain Name
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Route
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Departure Date
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estimated Arrival
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Remarks
                  </th>
                  {user?.role === 'Operations Manager' && (
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAllocations.map((allocation) => (
                  <tr key={allocation.Allocation_ID} className="hover:bg-gray-50">
                    <td className="px-3 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{allocation.Booking_ID}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <User className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="truncate max-w-32" title={allocation.Customer_Name}>
                          {allocation.Customer_Name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Package className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="truncate max-w-32" title={allocation.Product_Name}>
                          {allocation.Product_Name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <ContainerIcon className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="truncate max-w-24" title={allocation.Container_No}>
                          {allocation.Container_No}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <ShipIcon className="h-4 w-4 text-blue-500 mr-2" />
                        <span className="truncate max-w-28" title={allocation.Ship_Name}>
                          {allocation.Ship_Name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <User className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="truncate max-w-24" title={allocation.Captain_Name}>
                          {allocation.Captain_Name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="truncate max-w-40" title={`${allocation.Origin_Port} → ${allocation.Dest_Port}`}>
                          {allocation.Origin_Port} → {allocation.Dest_Port}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {allocation.Departure_Date ? (
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                          <span className="text-sm">
                            {new Date(allocation.Departure_Date).toLocaleDateString()}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">Not set</span>
                      )}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      {allocation.Estimated_Arrival ? (
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                          <span className="text-sm">
                            {new Date(allocation.Estimated_Arrival).toLocaleDateString()}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">Not set</span>
                      )}
                    </td>
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        Cargo Allocated
                      </span>
                    </td>
                    <td className="px-3 py-4 text-sm text-gray-900">
                      <div className="max-w-32 truncate" title={allocation.Remarks || ''}>
                        {allocation.Remarks || '-'}
                      </div>
                    </td>
                    {user?.role === 'Operations Manager' && (
                      <td className="px-3 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-1">
                          <button
                            onClick={() => handleEditAllocation(allocation)}
                            className="text-blue-600 hover:text-blue-900 p-1"
                            title="Edit allocation"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteAllocation(allocation.Allocation_ID)}
                            className="text-red-600 hover:text-red-900 p-1"
                            title="Delete allocation"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      )}

      {/* Port Authority - Allocated Ship Bookings */}
      {user?.role === 'Port Authority' && (
        <Card title="🚢 Allocated Ship Bookings - Port Operations">
          <div className="mb-4 flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search by Ship Name, Customer, or Booking ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={portFilter}
                onChange={(e) => setPortFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">All Ports</option>
                <option value="Kandla">Port of Kandla</option>
                <option value="Chennai">Port of Chennai</option>
                <option value="Mumbai">Port of Mumbai</option>
                <option value="Kochi">Port of Kochi</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">All Status</option>
                <option value="Cargo Allocated">Cargo Allocated</option>
                <option value="Shipped">Shipped</option>
                <option value="Docked">Docked</option>
                <option value="Sailing">Sailing</option>
              </select>
            </div>
          </div>

          {filteredAllocatedBookings.length === 0 ? (
            <div className="text-center py-8">
              <ShipIcon className="mx-auto h-12 w-12 text-gray-400" />
              <p className="text-gray-500 mt-2">No shipments found</p>
              <p className="text-sm text-gray-400 mt-1">
                {portFilter || statusFilter || searchTerm ? 'Try adjusting your filters' : 'No allocated ship bookings available'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-gray-200" style={{ minWidth: '1200px' }}>
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Booking ID
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer Name
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Container No
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ship Name
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Captain Name
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Departure Date
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Arrival Date
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Remarks
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredAllocatedBookings.map((booking) => (
                    <tr key={booking.Allocation_ID} className="hover:bg-gray-50">
                      <td className="px-3 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        #{booking.Booking_ID}
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center">
                          <User className="h-4 w-4 text-gray-400 mr-2" />
                          <div>
                            <div className="font-medium">{booking.Customer_Name}</div>
                            <div className="text-xs text-gray-500">{booking.Product_Name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center">
                          <ContainerIcon className="h-4 w-4 text-gray-400 mr-2" />
                          <div>
                            <div className="font-medium">{booking.Container_No}</div>
                            <div className="text-xs text-gray-500">{booking.Container_Type}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center">
                          <ShipIcon className="h-4 w-4 text-blue-500 mr-2" />
                          <div>
                            <div className="font-medium">{booking.Ship_Name}</div>
                            <div className="text-xs text-gray-500">
                              {booking.Origin_Port} → {booking.Dest_Port}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center">
                          <User className="h-4 w-4 text-gray-400 mr-2" />
                          <span className="font-medium">{booking.Captain_Name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                        {booking.Departure_Date ? (
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                            <span>{new Date(booking.Departure_Date).toLocaleDateString()}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400">Not set</span>
                        )}
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                        {booking.Estimated_Arrival ? (
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                            <span>{new Date(booking.Estimated_Arrival).toLocaleDateString()}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400">Not set</span>
                        )}
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex flex-col gap-1">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            booking.Booking_Status === 'Cargo Allocated' ? 'bg-blue-100 text-blue-800' :
                            booking.Booking_Status === 'Shipped' ? 'bg-green-100 text-green-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {booking.Booking_Status}
                          </span>
                          {booking.Ship_Status && (
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              booking.Ship_Status === 'Docked' ? 'bg-yellow-100 text-yellow-800' :
                              booking.Ship_Status === 'Sailing' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {booking.Ship_Status}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-4 text-sm text-gray-900">
                        <div className="max-w-32 truncate" title={booking.Remarks || ''}>
                          {booking.Remarks || '-'}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Allocation Modal */}
      {showAllocationModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={resetForm}></div>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">
                    {editingAllocation ? 'Edit Cargo Allocation' : 'Allocate Cargo'}
                  </h3>
                  <p className="text-sm text-gray-500">
                    Booking #{allocationForm.bookingId}
                    {selectedBooking && (
                      <span className="ml-2">- {selectedBooking.Customer_Name}</span>
                    )}
                  </p>
                </div>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Container_No *</label>
                      <select
                        value={allocationForm.containerId}
                        onChange={(e) => setAllocationForm({...allocationForm, containerId: parseInt(e.target.value) || 0})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                        required
                      >
                        <option value="">Select a container</option>
                        {containers.filter(container => container.Status === 'Available').map((container) => (
                          <option key={container.Container_ID} value={container.Container_ID}>
                            {container.Container_No} ({container.Type} - {container.Capacity_Tons}T)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Ship_Name *</label>
                      <select
                        value={allocationForm.shipId}
                        onChange={(e) => setAllocationForm({...allocationForm, shipId: parseInt(e.target.value) || 0})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                        required
                      >
                        <option value="">Select a ship</option>
                        {ships.filter(ship => ship.Current_Status === 'Docked').map((ship) => (
                          <option key={ship.Ship_ID} value={ship.Ship_ID}>
                            {ship.Ship_Name} (Capacity: {ship.Capacity})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Captain_Name *</label>
                    <select
                      value={allocationForm.captainId}
                      onChange={(e) => setAllocationForm({...allocationForm, captainId: parseInt(e.target.value) || 0})}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      required
                    >
                      <option value="">Select a captain</option>
                      {captains.map((captain) => (
                        <option key={captain.Captain_ID} value={captain.Captain_ID}>
                          {captain.Captain_Name} ({captain.Experience_Years} years exp.)
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Departure_Date</label>
                      <input
                        type="date"
                        value={allocationForm.departureDate}
                        onChange={(e) => setAllocationForm({...allocationForm, departureDate: e.target.value})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Estimated_Arrival</label>
                      <input
                        type="date"
                        value={allocationForm.estimatedArrival}
                        onChange={(e) => setAllocationForm({...allocationForm, estimatedArrival: e.target.value})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Remarks (optional)</label>
                    <textarea
                      value={allocationForm.remarks}
                      onChange={(e) => setAllocationForm({...allocationForm, remarks: e.target.value})}
                      rows={3}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      placeholder="Additional remarks..."
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-6">
                  <Button
                    onClick={resetForm}
                    variant="outline"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveAllocation}
                    disabled={saving || !allocationForm.containerId || !allocationForm.shipId || !allocationForm.captainId}
                    loading={saving}
                    className="bg-primary-600 hover:bg-primary-700 text-white"
                  >
                    {editingAllocation ? 'Update Allocation' : 'Save Allocation'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CargoAllocationPage;