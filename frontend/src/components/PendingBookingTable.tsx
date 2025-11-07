import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { bookingAPI, shipsAPI, operationsAPI } from '../services/api';
import { Booking, Ship, Container, Captain } from '../types';
import Button from './ui/Button';
import Spinner from './ui/Spinner';
import { 
  User, 
  Package, 
  DollarSign, 
  Plus,
  Calendar,
  Ship as ShipIcon,
  Container as ContainerIcon,
  X,
  CheckCircle
} from 'lucide-react';

interface PendingBookingTableProps {
  onAllocationSuccess?: () => void;
}

interface AllocationFormData {
  Container_No: string;
  Ship_Name: string;
  Captain_Name: string;
  Departure_Date: string;
  Estimated_Arrival: string;
  Remarks: string;
}

const PendingBookingTable: React.FC<PendingBookingTableProps> = ({ onAllocationSuccess }) => {
  const { user } = useAuth();
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [ships, setShips] = useState<Ship[]>([]);
  const [captains, setCaptains] = useState<Captain[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [formData, setFormData] = useState<AllocationFormData>({
    Container_No: '',
    Ship_Name: '',
    Captain_Name: '',
    Departure_Date: '',
    Estimated_Arrival: '',
    Remarks: ''
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Security check: Only render for authorized roles
  if (user?.role !== 'Operations Manager' && user?.role !== 'Admin') {
    return null;
  }

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch all required data
      const [bookings, containersData, shipsData, captainsData] = await Promise.all([
        bookingAPI.getBookings('Pending'),
        shipsAPI.getContainers(),
        shipsAPI.getShips(),
        shipsAPI.getCaptains()
      ]);

      // Set pending bookings (already filtered by API)
      setPendingBookings(bookings);
      
      // Set dropdown data
      setContainers(containersData);
      setShips(shipsData);
      setCaptains(captainsData);
      
    } catch (error) {
      console.error('Error fetching data:', error);
      showToast('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 5000);
  };

  const handleAllocateClick = (booking: Booking) => {
    setSelectedBooking(booking);
    
    // Set default dates
    const today = new Date();
    const departureDate = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);
    const arrivalDate = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000);
    
    setFormData({
      Container_No: '',
      Ship_Name: '',
      Captain_Name: '',
      Departure_Date: departureDate.toISOString().split('T')[0],
      Estimated_Arrival: arrivalDate.toISOString().split('T')[0],
      Remarks: ''
    });
    
    setShowModal(true);
  };

  const handleSaveAllocation = async () => {
    if (!selectedBooking) return;

    // Validate required fields
    if (!formData.Container_No || !formData.Ship_Name || !formData.Captain_Name) {
      showToast('Please fill in all required fields (Container, Ship, and Captain).');
      return;
    }

    try {
      setSaving(true);

      // Prepare allocation data
      const allocationData = {
        Booking_ID: selectedBooking.Booking_ID,
        Container_No: formData.Container_No,
        Ship_Name: formData.Ship_Name,
        Captain_Name: formData.Captain_Name,
        Departure_Date: formData.Departure_Date || null,
        Estimated_Arrival: formData.Estimated_Arrival || null,
        Remarks: formData.Remarks || null
      };

      // Save allocation to cargo_allocation table
      await operationsAPI.saveCargoAllocation(allocationData);

      // Update booking status to 'Confirmed'
      await bookingAPI.updateBookingStatus(selectedBooking.Booking_ID, 'Confirmed');

      showToast('✅ Cargo successfully allocated and booking confirmed!');
      
      // Remove the booking from the pending list
      setPendingBookings(prev => prev.filter(b => b.Booking_ID !== selectedBooking.Booking_ID));
      
      // Close modal and reset form
      closeModal();

      // Call success callback if provided
      if (onAllocationSuccess) {
        onAllocationSuccess();
      }

    } catch (error: any) {
      console.error('Error saving allocation:', error);
      const errorMessage = error?.response?.data?.error || error?.message || 'Failed to allocate cargo';
      showToast(`Error: ${errorMessage}`);
    } finally {
      setSaving(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedBooking(null);
    setFormData({
      Container_No: '',
      Ship_Name: '',
      Captain_Name: '',
      Departure_Date: '',
      Estimated_Arrival: '',
      Remarks: ''
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toast Message */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-md shadow-lg">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 mr-2" />
            {toastMessage}
          </div>
        </div>
      )}

      {/* Pending Bookings Table */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            🚧 Pending Bookings — Awaiting Cargo Allocation ({pendingBookings.length})
          </h3>
          <p className="text-sm text-gray-600">
            Bookings that need cargo allocation
          </p>
        </div>

        {pendingBookings.length === 0 ? (
          <div className="text-center py-12">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <p className="text-gray-500 mt-2">No pending bookings found</p>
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
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {pendingBookings.map((booking) => (
                  <tr key={booking.Booking_ID} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{booking.Booking_ID}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <User className="h-4 w-4 text-gray-400 mr-2" />
                        {booking.Customer_Name || 'Unknown Customer'}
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
                        {booking.Amount ? `${booking.Amount.toFixed(2)}` : 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                        {booking.Status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <Button
                        onClick={() => handleAllocateClick(booking)}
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
      </div>

      {/* Allocation Modal */}
      {showModal && selectedBooking && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={closeModal}></div>
            
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">
                      Allocate Cargo
                    </h3>
                    <p className="text-sm text-gray-500">
                      Booking #{selectedBooking.Booking_ID} - {selectedBooking.Customer_Name}
                    </p>
                  </div>
                  <button
                    onClick={closeModal}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Container No *
                      </label>
                      <select
                        value={formData.Container_No}
                        onChange={(e) => setFormData({...formData, Container_No: e.target.value})}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                        required
                      >
                        <option value="">Select Container</option>
                        {containers.map((container) => (
                          <option key={container.Container_ID} value={container.Container_No}>
                            {container.Container_No} ({container.Type} - {container.Capacity_Tons}T)
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Ship Name *
                      </label>
                      <select
                        value={formData.Ship_Name}
                        onChange={(e) => setFormData({...formData, Ship_Name: e.target.value})}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                        required
                      >
                        <option value="">Select Ship</option>
                        {ships.map((ship) => (
                          <option key={ship.Ship_ID} value={ship.Ship_Name}>
                            {ship.Ship_Name} (Capacity: {ship.Capacity})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Captain Name *
                    </label>
                    <select
                      value={formData.Captain_Name}
                      onChange={(e) => setFormData({...formData, Captain_Name: e.target.value})}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">Select Captain</option>
                      {captains.map((captain) => (
                        <option key={captain.Captain_ID} value={captain.Captain_Name}>
                          {captain.Captain_Name} ({captain.Experience_Years} years exp.)
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Departure Date
                      </label>
                      <input
                        type="date"
                        value={formData.Departure_Date}
                        onChange={(e) => setFormData({...formData, Departure_Date: e.target.value})}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Estimated Arrival
                      </label>
                      <input
                        type="date"
                        value={formData.Estimated_Arrival}
                        onChange={(e) => setFormData({...formData, Estimated_Arrival: e.target.value})}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Remarks (Optional)
                    </label>
                    <textarea
                      value={formData.Remarks}
                      onChange={(e) => setFormData({...formData, Remarks: e.target.value})}
                      rows={3}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Additional notes or remarks..."
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-6">
                  <Button
                    onClick={closeModal}
                    variant="outline"
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveAllocation}
                    disabled={saving || !formData.Container_No || !formData.Ship_Name || !formData.Captain_Name}
                    loading={saving}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Save Allocation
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

export default PendingBookingTable;