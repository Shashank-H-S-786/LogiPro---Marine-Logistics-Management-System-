import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import { bookingAPI, operationsAPI, shipsAPI } from '../services/api';
import { Booking, CargoAllocation, DispatchSchedule, PortAuthorityNotice, Ship, Container, Captain, CargoAllocationData } from '../types';
import { 
  Ship as ShipIcon, 
  Package, 
  MapPin, 
  Calendar, 
  DollarSign, 
  CheckCircle,
  Truck,
  Container as ContainerIcon,
  Clock,
  AlertTriangle,
  Bell,
  Settings
} from 'lucide-react';

const OperationsBookings: React.FC = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showCargoModal, setShowCargoModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showCoordinationPanel, setShowCoordinationPanel] = useState(false);
  
  // New logistics data
  const [ships, setShips] = useState<Ship[]>([]);
  const [containers, setContainers] = useState<Container[]>([]);
  const [captains, setCaptains] = useState<Captain[]>([]);
  const [cargoAllocations, setCargoAllocations] = useState<CargoAllocationData[]>([]);

  // Form states
  const [cargoAllocation, setCargoAllocation] = useState({
    Booking_ID: 0,
    Ship_ID: 0,
    Container_ID: 0,
    Captain_ID: 0,
    Departure_Date: '',
    Estimated_Arrival: '',
    Remarks: ''
  });

  const [dispatchSchedule, setDispatchSchedule] = useState<DispatchSchedule>({
    Booking_ID: 0,
    Loading_Date: '',
    Loading_Time: '',
    Unloading_Date: '',
    Unloading_Time: '',
    Vessel_Name: '',
    Notes: ''
  });

  // Coordination interface data

  const [portNotices, setPortNotices] = useState<PortAuthorityNotice[]>([]);

  useEffect(() => {
    fetchBookings();
    fetchCoordinationData();
    fetchLogisticsData();
  }, []);

  const fetchCoordinationData = async () => {
    try {
      const [notices] = await Promise.all([
        operationsAPI.getPortNotices()
      ]);
      setPortNotices(notices);
    } catch (error) {
      console.error('Error fetching coordination data:', error);
    }
  };

  const fetchLogisticsData = async () => {
    try {
      const [shipsData, containersData, captainsData, allocationsData] = await Promise.all([
        shipsAPI.getShips(),
        shipsAPI.getAvailableContainers(),
        shipsAPI.getAvailableCaptains(),
        shipsAPI.getCargoAllocations()
      ]);
      setShips(shipsData);
      setContainers(containersData);
      setCaptains(captainsData);
      setCargoAllocations(allocationsData);
    } catch (error) {
      console.error('Error fetching logistics data:', error);
    }
  };

  const fetchBookings = async () => {
    try {
      const data = await bookingAPI.getBookings();
      setBookings(data);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };



  const handleCargoAllocation = (booking: Booking) => {
    setSelectedBooking(booking);
    const today = new Date();
    const departureDate = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000); // 3 days from now
    const arrivalDate = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000); // 10 days from now
    
    setCargoAllocation({
      Booking_ID: booking.Booking_ID,
      Ship_ID: 0,
      Container_ID: 0,
      Captain_ID: 0,
      Departure_Date: departureDate.toISOString().split('T')[0],
      Estimated_Arrival: arrivalDate.toISOString().split('T')[0],
      Remarks: ''
    });
    setShowCargoModal(true);
  };

  const handleDispatchScheduling = (booking: Booking) => {
    setSelectedBooking(booking);
    const today = new Date();
    const loadingDate = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000); // 2 days from now
    const unloadingDate = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
    
    setDispatchSchedule({
      Booking_ID: booking.Booking_ID,
      Loading_Date: loadingDate.toISOString().split('T')[0],
      Loading_Time: '09:00',
      Unloading_Date: unloadingDate.toISOString().split('T')[0],
      Unloading_Time: '14:00',
      Vessel_Name: '',
      Notes: ''
    });
    setShowScheduleModal(true);
  };

  const saveCargoAllocation = async () => {
    try {
      await shipsAPI.createCargoAllocation({
        bookingId: cargoAllocation.Booking_ID,
        containerId: cargoAllocation.Container_ID,
        shipId: cargoAllocation.Ship_ID,
        captainId: cargoAllocation.Captain_ID,
        departureDate: cargoAllocation.Departure_Date,
        estimatedArrival: cargoAllocation.Estimated_Arrival,
        remarks: cargoAllocation.Remarks
      });
      setShowCargoModal(false);
      await fetchBookings();
      await fetchLogisticsData();
    } catch (error) {
      console.error('Error saving cargo allocation:', error);
    }
  };

  const saveDispatchSchedule = async () => {
    try {
      await operationsAPI.saveDispatchSchedule({
        bookingId: dispatchSchedule.Booking_ID,
        loadingDate: dispatchSchedule.Loading_Date,
        loadingTime: dispatchSchedule.Loading_Time,
        unloadingDate: dispatchSchedule.Unloading_Date,
        unloadingTime: dispatchSchedule.Unloading_Time,
        vesselName: dispatchSchedule.Vessel_Name,
        notes: dispatchSchedule.Notes
      });
      setShowScheduleModal(false);
      await fetchBookings();
    } catch (error) {
      console.error('Error saving dispatch schedule:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch ((status || '').toLowerCase()) {
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'shipped':
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
      case 'cargo allocated':
        return 'bg-green-100 text-green-800';
      case 'in transit':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'critical':
      case 'high':
        return 'text-red-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  const pendingBookings = bookings.filter(b => b.Status === 'Pending');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Operations Management</h1>
          <p className="mt-1 text-gray-600">
            View pending bookings and manage cargo allocation and dispatch scheduling
          </p>
        </div>
        {/* Hide Coordination Panel for Operations Manager users */}
        {user?.role !== 'Operations Manager' && (
          <button
            onClick={() => setShowCoordinationPanel(!showCoordinationPanel)}
            className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-2"
          >
            <Settings className="h-4 w-4" />
            <span>Coordination Panel</span>
          </button>
        )}
      </div>

      {/* Coordination Interface - Hidden for Operations Manager */}
      {showCoordinationPanel && user?.role !== 'Operations Manager' && (
        <div className="grid grid-cols-1 gap-6">


          <Card title="Port Authority Notices">
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {portNotices.map((notice) => (
                <div key={notice.Notice_ID} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Bell className={`h-5 w-5 ${getPriorityColor(notice.Priority)}`} />
                    <div>
                      <p className="font-medium text-sm">{notice.Title}</p>
                      <p className="text-xs text-gray-500">{notice.Description}</p>
                      <p className="text-xs text-gray-400">{notice.Port_Name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      notice.Status === 'Active' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                    }`}>
                      {notice.Status}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">{notice.Priority} Priority</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Pending Bookings - Approval Workflow */}
      <Card title={`Pending Bookings (${pendingBookings.length})`}>
        {pendingBookings.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="mx-auto h-12 w-12 text-green-400" />
            <p className="text-gray-500 mt-2">No pending bookings found</p>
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
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Route
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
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
                      <div>
                        <div className="font-medium">{booking.Customer_Name}</div>
                        <div className="text-gray-500">{booking.Customer_Email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Package className="h-4 w-4 text-gray-400 mr-2" />
                        <div>
                          <div className="font-medium">{booking.Product_Name}</div>
                          <div className="text-gray-500">{booking.Product_Type}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                        <div>
                          <div>{booking.Origin_Port}</div>
                          <div className="text-gray-500">→ {booking.Dest_Port}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {booking.Quantity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <DollarSign className="h-4 w-4 text-gray-400 mr-1" />
                        ₹{((booking.PricePerItem || 0) * booking.Quantity).toFixed(2)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>



      {/* Cargo Allocation Modal */}
      {showCargoModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowCargoModal(false)}></div>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Cargo Allocation</h3>
                  <p className="text-sm text-gray-500">Booking #{selectedBooking?.Booking_ID}</p>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Ship Name</label>
                      <select
                        value={cargoAllocation.Ship_ID}
                        onChange={(e) => setCargoAllocation({...cargoAllocation, Ship_ID: parseInt(e.target.value)})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value={0}>Select Ship</option>
                        {ships.filter(ship => ship.Current_Status === 'Docked' || ship.Current_Status === 'Reserved').map((ship) => (
                          <option key={ship.Ship_ID} value={ship.Ship_ID}>
                            {ship.Ship_Name} (Capacity: {ship.Capacity})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Container</label>
                      <select
                        value={cargoAllocation.Container_ID}
                        onChange={(e) => setCargoAllocation({...cargoAllocation, Container_ID: parseInt(e.target.value)})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      >
                        <option value={0}>Select Container</option>
                        {containers.map((container) => (
                          <option key={container.Container_ID} value={container.Container_ID}>
                            {container.Container_No} ({container.Type} - {container.Capacity_Tons}T)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Ship Captain</label>
                    <select
                      value={cargoAllocation.Captain_ID}
                      onChange={(e) => setCargoAllocation({...cargoAllocation, Captain_ID: parseInt(e.target.value)})}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                    >
                      <option value={0}>Select Captain</option>
                      {captains.map((captain) => (
                        <option key={captain.Captain_ID} value={captain.Captain_ID}>
                          {captain.Captain_Name} ({captain.Experience_Years} years exp.)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Departure Date</label>
                      <input
                        type="date"
                        value={cargoAllocation.Departure_Date}
                        onChange={(e) => setCargoAllocation({...cargoAllocation, Departure_Date: e.target.value})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Estimated Arrival</label>
                      <input
                        type="date"
                        value={cargoAllocation.Estimated_Arrival}
                        onChange={(e) => setCargoAllocation({...cargoAllocation, Estimated_Arrival: e.target.value})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Remarks</label>
                    <textarea
                      value={cargoAllocation.Remarks}
                      onChange={(e) => setCargoAllocation({...cargoAllocation, Remarks: e.target.value})}
                      rows={3}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      placeholder="Additional remarks..."
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => setShowCargoModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveCargoAllocation}
                    disabled={!cargoAllocation.Ship_ID || !cargoAllocation.Container_ID || !cargoAllocation.Captain_ID}
                    className="px-4 py-2 bg-primary-600 text-white rounded-md text-sm font-medium hover:bg-primary-700 disabled:bg-gray-400"
                  >
                    Allocate Cargo
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dispatch Schedule Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowScheduleModal(false)}></div>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Dispatch Scheduling</h3>
                  <p className="text-sm text-gray-500">Booking #{selectedBooking?.Booking_ID}</p>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Loading Date</label>
                      <input
                        type="date"
                        value={dispatchSchedule.Loading_Date}
                        onChange={(e) => setDispatchSchedule({...dispatchSchedule, Loading_Date: e.target.value})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Loading Time</label>
                      <input
                        type="time"
                        value={dispatchSchedule.Loading_Time}
                        onChange={(e) => setDispatchSchedule({...dispatchSchedule, Loading_Time: e.target.value})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Unloading Date</label>
                      <input
                        type="date"
                        value={dispatchSchedule.Unloading_Date}
                        onChange={(e) => setDispatchSchedule({...dispatchSchedule, Unloading_Date: e.target.value})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Unloading Time</label>
                      <input
                        type="time"
                        value={dispatchSchedule.Unloading_Time}
                        onChange={(e) => setDispatchSchedule({...dispatchSchedule, Unloading_Time: e.target.value})}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Vessel Name</label>
                    <input
                      type="text"
                      value={dispatchSchedule.Vessel_Name}
                      onChange={(e) => setDispatchSchedule({...dispatchSchedule, Vessel_Name: e.target.value})}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      placeholder="Enter vessel name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Notes</label>
                    <textarea
                      value={dispatchSchedule.Notes}
                      onChange={(e) => setDispatchSchedule({...dispatchSchedule, Notes: e.target.value})}
                      rows={3}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                      placeholder="Scheduling notes..."
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => setShowScheduleModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveDispatchSchedule}
                    className="px-4 py-2 bg-primary-600 text-white rounded-md text-sm font-medium hover:bg-primary-700"
                  >
                    Schedule Dispatch
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OperationsBookings;