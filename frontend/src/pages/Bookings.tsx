import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Table from '../components/ui/Table';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import AlertModal from '../components/ui/AlertModal';
import { bookingAPI } from '../services/api';
import { Booking } from '../types';
import { formatCurrency, calculateTotalAmount } from '../utils/currency';
import { Ship, Package, MapPin, Calendar, DollarSign, X } from 'lucide-react';

const Bookings: React.FC = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);
  const [canceling, setCanceling] = useState<number | null>(null);

  const [alertModal, setAlertModal] = useState<{ 
    isOpen: boolean; 
    message: string; 
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
  }>({
    isOpen: false,
    message: '',
    type: 'error',
    title: ''
  });

  useEffect(() => {
    fetchBookings();
  }, []);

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

  const handleStatusUpdate = async (bookingId: number, newStatus: string) => {
    setUpdating(bookingId);
    try {
      await bookingAPI.updateBookingStatus(bookingId, newStatus);
      await fetchBookings(); // Refresh the list
    } catch (error) {
      console.error('Error updating booking status:', error);
    } finally {
      setUpdating(null);
    }
  };

  const handleCancelBooking = async (bookingId: number, status: string) => {
    if (status !== 'Pending') {
      setAlertModal({
        isOpen: true,
        message: 'Booking cannot be canceled — order is already placed.',
        type: 'error',
        title: 'Cannot Cancel Booking'
      });
      return;
    }

    setCanceling(bookingId);
    try {
      await bookingAPI.deleteBooking(bookingId);
      setAlertModal({
        isOpen: true,
        message: 'Booking canceled successfully',
        type: 'success',
        title: 'Booking Canceled'
      });
      await fetchBookings(); // Refresh the list
    } catch (error: any) {
      setAlertModal({
        isOpen: true,
        message: error.response?.data?.message || 'Failed to cancel booking',
        type: 'error',
        title: 'Cancellation Failed'
      });
    } finally {
      setCanceling(null);
    }
  };



  const closeAlertModal = () => {
    setAlertModal({ isOpen: false, message: '', type: 'error', title: '' });
  };

  const getStatusColor = (status: string) => {
    switch ((status || '').toLowerCase()) {
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'shipped':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-emerald-100 text-emerald-800';
      case 'cargo allocated':
        return 'bg-purple-100 text-purple-800';
      case 'in transit':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const columns = [
    {
      key: 'Booking_ID',
      header: 'Booking ID',
      render: (value: number) => `#${value}`,
    },
    ...(user?.userType !== 'customer' ? [{
      key: 'Customer_Name',
      header: 'Customer',
      render: (value: string, row: Booking) => (
        <div>
          <div className="font-medium">{value}</div>
          <div className="text-sm text-gray-500">{row.Customer_Email}</div>
        </div>
      ),
    }] : []),
    {
      key: 'Product_Name',
      header: 'Product',
      render: (value: string, row: Booking) => (
        <div className="flex items-center">
          <Package className="h-4 w-4 text-gray-400 mr-2" />
          <div>
            <div className="font-medium">{value}</div>
            <div className="text-sm text-gray-500">{row.Product_Type}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'Origin_Port',
      header: 'Route',
      render: (value: string, row: Booking) => (
        <div className="flex items-center">
          <MapPin className="h-4 w-4 text-gray-400 mr-2" />
          <div className="text-sm">
            <div>{value}</div>
            <div className="text-gray-500">→ {row.Dest_Port}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'Quantity',
      header: 'Quantity',
    },
    {
      key: 'Status',
      header: 'Status',
      render: (value: string, row: Booking) => (
        <div className="flex items-center space-x-2">
          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(value)}`}>
            {value}
          </span>
          {user?.role === 'Port Authority' && (
            <select
              value={value}
              onChange={(e) => handleStatusUpdate(row.Booking_ID, e.target.value)}
              disabled={updating === row.Booking_ID}
              className="text-xs border border-gray-300 rounded px-2 py-1"
            >
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Cargo Allocated">Cargo Allocated</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          )}
          {user?.userType !== 'customer' && user?.role && !['Port Authority'].includes(user.role) && (
            <span className="text-xs text-gray-500 ml-2">(Read-only)</span>
          )}
        </div>
      ),
    },
    {
      key: 'Booking_Date',
      header: 'Date',
      render: (value: string) => (
        <div className="flex items-center">
          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
          <span className="text-sm">{new Date(value).toLocaleDateString()}</span>
        </div>
      ),
    },
    {
      key: 'Amount',
      header: 'Total Amount',
      render: (value: number, row: Booking) => {
        const total = (Number(row.PricePerItem) || 0) * (Number(row.Quantity) || 0);
        return (
          <div className="flex items-center">
            <DollarSign className="h-4 w-4 text-gray-400 mr-1" />
            <div className="text-sm font-medium">
              <div>₹{total.toFixed(2)}</div>
              <div className="text-gray-500 text-xs">
                ({(Number(row.PricePerItem) || 0).toFixed(2)} × {row.Quantity})
              </div>
            </div>
          </div>
        );
      },
    },
    ...(user?.userType === 'customer' ? [{
      key: 'cancel',
      header: 'Cancel Booking',
      render: (value: any, row: Booking) => (
        <Button
          size="sm"
          variant="danger"
          onClick={() => handleCancelBooking(row.Booking_ID, row.Status)}
          disabled={canceling === row.Booking_ID}
          loading={canceling === row.Booking_ID}
        >
          <X className="h-4 w-4 mr-1" />
          Cancel
        </Button>
      ),
    }] : []),
  ];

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
          <h1 className="text-2xl font-semibold text-gray-900">
            {user?.userType === 'customer' ? 'My Bookings' : 'All Bookings'}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {user?.userType === 'customer' 
              ? 'Track and manage your shipment bookings'
              : user?.role === 'Port Authority'
              ? 'Manage booking status updates and port clearances'
              : 'View all customer bookings and shipments (read-only access)'
            }
          </p>
        </div>
        {user?.userType === 'customer' && (
          <Button onClick={() => window.location.href = '/dashboard/new-booking'}>
            <Ship className="h-4 w-4 mr-2" />
            New Booking
          </Button>
        )}
      </div>

      <Card>
        <Table columns={columns} data={bookings} loading={loading} />
      </Card>

      {bookings.length === 0 && !loading && (
        <div className="text-center py-12">
          <Ship className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No bookings</h3>
          <p className="mt-1 text-sm text-gray-500">
            {user?.userType === 'customer' 
              ? 'Get started by creating a new booking.'
              : 'No bookings have been created yet.'
            }
          </p>
          {user?.userType === 'customer' && (
            <div className="mt-6">
              <Button onClick={() => window.location.href = '/dashboard/new-booking'}>
                <Ship className="h-4 w-4 mr-2" />
                Create New Booking
              </Button>
            </div>
          )}
        </div>
      )}

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={closeAlertModal}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  );
};

export default Bookings;