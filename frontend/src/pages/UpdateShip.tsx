import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { dashboardAPI, bookingAPI } from '../services/api';

interface Ship {
  Ship_ID: number;
  Ship_Name: string;
  Port_ID: number;
  Capacity: number;
  Current_Status: string;
  created_at: string;
}

const UpdateShip: React.FC = () => {
  const navigate = useNavigate();
  const [ships, setShips] = useState<Ship[]>([]);
  const [ports, setPorts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingShip, setEditingShip] = useState<Ship | null>(null);
  const [shipData, setShipData] = useState({
    Ship_Name: '',
    Port_ID: '',
    Capacity: '',
    Current_Status: '',
  });

  useEffect(() => {
    fetchShips();
    fetchPorts();
  }, []);

  const fetchShips = async () => {
    try {
      const data = await dashboardAPI.getShips();
      setShips(data || []);
    } catch (error) {
      console.error('Error fetching ships:', error);
      alert('Failed to load ships');
    } finally {
      setLoading(false);
    }
  };

  const fetchPorts = async () => {
    try {
      const portsData = await bookingAPI.getPorts();
      setPorts(portsData || []);
    } catch (error) {
      console.error('Failed to load ports:', error);
    }
  };

  const handleEdit = (ship: Ship) => {
    setEditingShip(ship);
    setShipData({
      Ship_Name: ship.Ship_Name,
      Port_ID: ship.Port_ID.toString(),
      Capacity: ship.Capacity.toString(),
      Current_Status: ship.Current_Status,
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setShipData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    if (!editingShip) return;
    
    setSaving(true);
    try {
      const updateData = {
        ...shipData,
        Port_ID: parseInt(shipData.Port_ID) || 0,
        Capacity: parseInt(shipData.Capacity) || 0,
      };
      
      await dashboardAPI.updateShip(editingShip.Ship_ID, updateData);
      alert('Ship updated successfully!');
      setEditingShip(null);
      fetchShips(); // Refresh the list
    } catch (error: any) {
      console.error('Error updating ship:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update ship';
      alert(`Error: ${errorMessage}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditingShip(null);
    setShipData({
      Ship_Name: '',
      Port_ID: '',
      Capacity: '',
      Current_Status: '',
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
    <div className="p-6">
      <div className="flex items-center mb-4">
        <Button 
          onClick={() => navigate('/dashboard/registrations')}
          className="mr-4 bg-gray-500 hover:bg-gray-600 text-white"
        >
          ← Back
        </Button>
        <h1 className="text-2xl font-semibold">Update Ships</h1>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium">Ships List</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Port ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Capacity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {ships.map((ship) => (
                <tr key={ship.Ship_ID}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{ship.Ship_ID}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{ship.Ship_Name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{ship.Port_ID}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{ship.Capacity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{ship.Current_Status}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <Button
                      onClick={() => handleEdit(ship)}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {ships.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No ships found
            </div>
          )}
        </div>
      </div>

      {/* Edit Ship Form */}
      {editingShip && (
        <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6 max-w-2xl">
          <h2 className="text-lg font-medium mb-4">Edit Ship: {editingShip.Ship_Name}</h2>
          <div className="space-y-4">
            <Input
              label="Ship Name"
              name="Ship_Name"
              value={shipData.Ship_Name}
              onChange={handleChange}
              placeholder="Enter ship name"
              required
            />
            
            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">
                Port
              </label>
              <select
                name="Port_ID"
                value={shipData.Port_ID}
                onChange={handleChange}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                required
              >
                <option value="">Select Port</option>
                {ports.map((port) => (
                  <option key={port.Port_ID} value={port.Port_ID}>
                    {port.Port_Name}
                  </option>
                ))}
              </select>
            </div>
            
            <Input
              label="Capacity"
              name="Capacity"
              type="number"
              value={shipData.Capacity}
              onChange={handleChange}
              placeholder="Enter ship capacity"
              required
            />
            
            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">
                Current Status
              </label>
              <select
                name="Current_Status"
                value={shipData.Current_Status}
                onChange={handleChange}
                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                required
              >
                <option value="Docked">Docked</option>
                <option value="Sailing">Sailing</option>
                <option value="Reserved">Reserved</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Under Repair">Under Repair</option>
                <option value="Out of Service">Out of Service</option>
              </select>
            </div>
            
            <div className="flex gap-3 pt-4">
              <Button 
                onClick={handleSave}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                loading={saving}
              >
                Save Changes
              </Button>
              <Button 
                onClick={handleCancel}
                className="bg-gray-500 hover:bg-gray-600 text-white"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UpdateShip;