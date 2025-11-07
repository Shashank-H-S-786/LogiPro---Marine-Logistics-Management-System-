import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import DeliveryMap from '../components/DeliveryMap';
import { bookingAPI, shipsAPI } from '../services/api';
import { Booking, Port, CargoAllocationData, Ship } from '../types';
import { 
  ArrowLeft, 
  Package, 
  MapPin, 
  Anchor, 
  Calendar, 
  User, 
  DollarSign,
  Save,
  AlertCircle,
  CheckCircle,
  Ship as ShipIcon
} from 'lucide-react';

const UpdateBooking: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [booking, setBooking] = useState<Booking | null>(null);
  const [ports, setPorts] = useState<Port[]>([]);
  const [cargoAllocation, setCargoAllocation] = useState<CargoAllocationData | null>(null);
  const [ships, setShips] = useState<Ship[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  
  // Form state
  const [status, setStatus] = useState<string>('');
  const [expectedDelivery, setExpectedDelivery] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [shipStatus, setShipStatus] = useState<string>('');

  useEffect(() => {
    // Wait for authentication to complete
    if (authLoading) {
      return;
    }

    // Check if user exists and has Port Authority role
    if (!user || user.role !== 'Port Authority') {
      navigate('/dashboard/port-operations');
      return;
    }

    fetchBookingDetails();
  }, [bookingId, user, authLoading, navigate]);

  const fetchBookingDetails = async () => {
    try {
      setLoading(true);
      setError('');
      
      if (!bookingId) {
        setError('No booking ID provided');
        return;
      }
      
      const [bookingDetails, portsData, shipsData] = await Promise.all([
        bookingAPI.getBookingById(parseInt(bookingId)),
        bookingAPI.getPorts(),
        shipsAPI.getShips()
      ]);

      // Try to get cargo allocation for this booking
      try {
        const allocationData = await shipsAPI.getCargoAllocationByBooking(parseInt(bookingId));
        setCargoAllocation(allocationData);
        
        // Set ship status if allocation exists
        if (allocationData) {
          const assignedShip = shipsData.find(ship => ship.Ship_ID === allocationData.Ship_ID);
          if (assignedShip) {
            setShipStatus(assignedShip.Current_Status);
          }
        }
      } catch (error) {
        // No allocation found, which is fine
        console.log('No cargo allocation found for this booking');
      }
      
      setBooking(bookingDetails);
      setPorts(portsData);
      setShips(shipsData);
      setStatus(bookingDetails.Status);
      setRemarks(bookingDetails.Notes || '');
      
      // Set expected delivery from booking or default to current date + 7 days
      if (bookingDetails.Expected_Delivery) {
        setExpectedDelivery(new Date(bookingDetails.Expected_Delivery).toISOString().split('T')[0]);
      } else {
        const deliveryDate = new Date();
        deliveryDate.setDate(deliveryDate.getDate() + 7);
        setExpectedDelivery(deliveryDate.toISOString().split('T')[0]);
      }
      
    } catch (error: any) {
      console.error('Error fetching booking details:', error);
      if (error.response?.status === 404) {
        setError('Booking not found');
      } else if (error.response?.status === 403) {
        setError('Access denied - insufficient permissions');
      } else {
        setError(error.response?.data?.message || 'Failed to load booking details');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      
      if (!bookingId) {
        setError('No booking ID provided');
        return;
      }
      
      // Update booking status
      await bookingAPI.updateBookingStatus(
        parseInt(bookingId),
        status,
        expectedDelivery || undefined,
        remarks || undefined
      );

      // Update ship status if cargo is allocated and ship status changed
      if (cargoAllocation && shipStatus) {
        const currentShip = ships.find(ship => ship.Ship_ID === cargoAllocation.Ship_ID);
        if (currentShip && currentShip.Current_Status !== shipStatus) {
          await shipsAPI.updateShipStatus(cargoAllocation.Ship_ID, shipStatus);
        }
      }
      
      setSuccess('Booking updated successfully!');
      
      // Redirect back to port operations after 2 seconds
      setTimeout(() => {
        navigate('/dashboard/port-operations');
      }, 2000);
      
    } catch (error: any) {
      console.error('Error updating booking:', error);
      setError(error.response?.data?.message || error.message || 'Failed to update booking');
    } finally {
      setSaving(false);
    }
  };

  const getPortName = (portId: number) => {
    const port = ports.find(p => p.Port_ID === portId);
    return port ? `${port.Port_Name}, ${port.Country}` : 'N/A';
  };

  if (authLoading || loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="mx-auto h-12 w-12 text-red-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Booking not found</h3>
        <p className="mt-1 text-sm text-gray-500">
          The requested booking could not be found.
        </p>
        <Button 
          onClick={() => navigate('/dashboard/port-operations')} 
          className="mt-4"
        >
          Back to Port Operations
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            onClick={() => navigate('/dashboard/port-operations')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Update Booking #{booking.Booking_ID}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Manage booking status and delivery information
            </p>
          </div>
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <CheckCircle className="h-5 w-5 text-green-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-green-800">{success}</p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Booking Details */}
        <Card title="Booking Details">
          <div className="space-y-4">
            <div className="flex items-center">
              <Package className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">Booking ID</p>
                <p className="text-sm text-gray-600">#{booking.Booking_ID}</p>
              </div>
            </div>

            <div className="flex items-center">
              <User className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">Customer</p>
                <p className="text-sm text-gray-600">{booking.Customer_Name || 'N/A'}</p>
              </div>
            </div>

            <div className="flex items-center">
              <Package className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">Product</p>
                <p className="text-sm text-gray-600">{booking.Product_Name}</p>
                <p className="text-xs text-gray-500">Quantity: {booking.Quantity}</p>
              </div>
            </div>

            <div className="flex items-center">
              <MapPin className="h-5 w-5 text-blue-500 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">Origin Port</p>
                <p className="text-sm text-gray-600">{getPortName(booking.Origin_Port_ID)}</p>
              </div>
            </div>

            <div className="flex items-center">
              <Anchor className="h-5 w-5 text-green-500 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">Destination Port</p>
                <p className="text-sm text-gray-600">{getPortName(booking.Dest_Port_ID)}</p>
              </div>
            </div>

            <div className="flex items-center">
              <Calendar className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">Booking Date</p>
                <p className="text-sm text-gray-600">
                  {new Date(booking.Booking_Date).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="flex items-center">
              <DollarSign className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm font-medium text-gray-900">Amount</p>
                <p className="text-sm text-gray-600">₹{booking.Amount?.toLocaleString() || 'N/A'}</p>
              </div>
            </div>

            {/* Cargo Allocation Info */}
            {cargoAllocation && (
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Cargo Allocation</h4>
                <div className="space-y-2">
                  <div className="flex items-center">
                    <ShipIcon className="h-4 w-4 text-blue-500 mr-2" />
                    <span className="text-sm text-gray-600">
                      Ship: {cargoAllocation.Ship_Name}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <User className="h-4 w-4 text-green-500 mr-2" />
                    <span className="text-sm text-gray-600">
                      Captain: {cargoAllocation.Captain_Name}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <Package className="h-4 w-4 text-orange-500 mr-2" />
                    <span className="text-sm text-gray-600">
                      Container: {cargoAllocation.Container_No} ({cargoAllocation.Container_Type})
                    </span>
                  </div>
                  {cargoAllocation.Departure_Date && (
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 text-purple-500 mr-2" />
                      <span className="text-sm text-gray-600">
                        Departure: {new Date(cargoAllocation.Departure_Date).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Update Form */}
        <Card title="Update Booking">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="input-field"
              >
                <option value="Pending">Pending</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            {/* Ship Status Section - Only show if cargo is allocated */}
            {cargoAllocation && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ship Status
                </label>
                <select
                  value={shipStatus}
                  onChange={(e) => setShipStatus(e.target.value)}
                  className="input-field"
                >
                  <option value="Docked">Docked</option>
                  <option value="Sailing">Sailing</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Reserved">Reserved</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Ship: {cargoAllocation.Ship_Name} | Captain: {cargoAllocation.Captain_Name}
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Expected Delivery Date
              </label>
              <input
                type="date"
                value={expectedDelivery}
                onChange={(e) => setExpectedDelivery(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Remarks / Internal Notes
              </label>
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={4}
                className="input-field"
                placeholder="Add any internal notes or remarks about this shipment..."
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2"
              >
                {saving ? (
                  <Spinner size="sm" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
              
              <Button
                variant="outline"
                onClick={() => navigate('/dashboard/port-operations')}
                disabled={saving}
              >
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Map Section */}
      <Card title="Delivery Route Map">
        <DeliveryMap
          originPort={ports.find(p => p.Port_ID === booking.Origin_Port_ID) || ports[0]}
          destinationPort={ports.find(p => p.Port_ID === booking.Dest_Port_ID) || ports[0]}
          currentStatus={status}
        />
      </Card>
    </div>
  );
};

export default UpdateBooking;