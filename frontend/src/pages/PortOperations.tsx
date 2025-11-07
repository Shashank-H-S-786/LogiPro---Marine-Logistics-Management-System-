import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Table from '../components/ui/Table';
import Spinner from '../components/ui/Spinner';
import { bookingAPI, shipsAPI, trackingAPI } from '../services/api';
import { Booking, Port, CargoAllocationData, ShipmentTrackingData } from '../types';
import { 
  Ship as ShipIcon, 
  Anchor, 
  MapPin, 
  Calendar, 
  Package,
  CheckCircle,
  Clock,
  AlertCircle,
  Eye,
  Edit
} from 'lucide-react';

const PortOperations: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shipments, setShipments] = useState<ShipmentTrackingData[]>([]);
  const [ports, setPorts] = useState<Port[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPort, setSelectedPort] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [shipmentsData, portsData] = await Promise.all([
        trackingAPI.getAllShipments(),
        bookingAPI.getPorts()
      ]);
      
      setShipments(shipmentsData);
      setPorts(portsData);
    } catch (error) {
      console.error('Error fetching shipment tracking data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter shipments based on selected filters
  const filteredShipments = shipments.filter(shipment => {
    const portMatch = selectedPort === 'all' || 
      shipment.Origin_Port.includes(selectedPort) || 
      shipment.Dest_Port.includes(selectedPort);
    
    const statusMatch = selectedStatus === 'all' || 
      shipment.Current_Status === selectedStatus;
    
    return portMatch && statusMatch;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Delivered':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'Shipped':
        return <ShipIcon className="h-4 w-4 text-blue-500" />;
      case 'Pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "px-2 py-1 text-xs rounded-full font-medium";
    switch (status) {
      case 'Delivered':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'Shipped':
        return `${baseClasses} bg-blue-100 text-blue-800`;
      case 'Pending':
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };



  const columns = [
    {
      key: 'Booking_ID',
      header: 'Booking ID',
      render: (value: number) => (
        <div className="flex items-center">
          <Package className="h-4 w-4 text-gray-400 mr-2" />
          <span className="font-medium">#{value}</span>
        </div>
      ),
    },
    {
      key: 'Customer_Name',
      header: 'Customer',
      render: (value: string) => (
        <span className="text-sm font-medium">{value || 'N/A'}</span>
      ),
    },
    {
      key: 'Product_Name',
      header: 'Product',
      render: (value: string) => (
        <span className="text-sm">{value}</span>
      ),
    },
    {
      key: 'Origin_Port',
      header: 'Origin Port',
      render: (value: string) => (
        <div className="flex items-center">
          <MapPin className="h-4 w-4 text-blue-500 mr-2" />
          <span className="text-sm">{value}</span>
        </div>
      ),
    },
    {
      key: 'Dest_Port',
      header: 'Destination Port',
      render: (value: string) => (
        <div className="flex items-center">
          <Anchor className="h-4 w-4 text-green-500 mr-2" />
          <span className="text-sm">{value}</span>
        </div>
      ),
    },
    {
      key: 'Ship_Name',
      header: 'Ship Name',
      render: (value: string) => (
        <div className="flex items-center">
          <ShipIcon className="h-4 w-4 text-blue-500 mr-2" />
          <span className="text-sm">{value || '—'}</span>
        </div>
      ),
    },
    {
      key: 'Container_No',
      header: 'Container Number',
      render: (value: string) => (
        <span className="text-sm font-mono">{value || '—'}</span>
      ),
    },
    {
      key: 'Departure_Date',
      header: 'Departure Date',
      render: (value: string) => (
        <div className="flex items-center">
          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
          <span className="text-sm">
            {value ? new Date(value).toLocaleDateString() : '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'Estimated_Arrival',
      header: 'Estimated Arrival',
      render: (value: string) => (
        <div className="flex items-center">
          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
          <span className="text-sm">
            {value ? new Date(value).toLocaleDateString() : '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'Current_Status',
      header: 'Current Status',
      render: (value: string) => (
        <div className="flex items-center">
          {getStatusIcon(value)}
          <span className={`ml-2 ${getStatusBadge(value)}`}>
            {value}
          </span>
        </div>
      ),
    },
  ];

  // Calculate summary statistics
  const totalShipments = filteredShipments.length;
  const activeShipments = filteredShipments.filter(s => s.Current_Status === 'Pending' || s.Current_Status === 'Shipped').length;
  const dockedVessels = filteredShipments.filter(s => s.Current_Status === 'Shipped').length;
  const completedToday = filteredShipments.filter(s => 
    s.Current_Status === 'Delivered' && 
    new Date(s.Booking_Date).toDateString() === new Date().toDateString()
  ).length;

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
          <h1 className="text-2xl font-semibold text-gray-900">Port Operations</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage port entry, exit clearances, and track shipments
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <ShipIcon className="h-8 w-8 text-blue-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Total Shipments</dt>
                <dd className="text-lg font-medium text-gray-900">{totalShipments}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Clock className="h-8 w-8 text-yellow-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Active Shipments</dt>
                <dd className="text-lg font-medium text-gray-900">{activeShipments}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Anchor className="h-8 w-8 text-green-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Docked Vessels</dt>
                <dd className="text-lg font-medium text-gray-900">{dockedVessels}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Completed Today</dt>
                <dd className="text-lg font-medium text-gray-900">{completedToday}</dd>
              </dl>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card title="Filters">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Port
            </label>
            <select
              value={selectedPort}
              onChange={(e) => setSelectedPort(e.target.value)}
              className="input-field"
            >
              <option value="all">All Ports</option>
              {ports.map((port) => (
                <option key={port.Port_ID} value={port.Port_Name}>
                  {port.Port_Name}, {port.Country}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="input-field"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Cargo Allocated">Cargo Allocated</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Shipments Table */}
      <Card title="Shipment Tracking">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Spinner size="lg" />
          </div>
        ) : filteredShipments.length === 0 ? (
          <div className="text-center py-12">
            <ShipIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No shipments available</h3>
            <p className="mt-1 text-sm text-gray-500">
              {shipments.length === 0 
                ? 'No shipments have been created yet.'
                : 'No shipments match the current filters.'
              }
            </p>
          </div>
        ) : (
          <Table columns={columns} data={filteredShipments} loading={false} />
        )}
      </Card>
    </div>
  );
};

export default PortOperations;