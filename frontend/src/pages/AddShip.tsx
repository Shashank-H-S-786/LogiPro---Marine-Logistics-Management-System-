import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { dashboardAPI, bookingAPI } from '../services/api';

const AddShip: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [ports, setPorts] = useState<any[]>([]);
  const [portsLoading, setPortsLoading] = useState(true);
  const [formData, setFormData] = useState({
    Ship_Name: '',
    Port_ID: '',
    Capacity: '',
    Current_Status: 'Docked',
  });

  useEffect(() => {
    const fetchPorts = async () => {
      try {
        console.log('Fetching ports for ship form...');
        const portsData = await bookingAPI.getPorts();
        console.log('Ports fetched:', portsData);
        setPorts(portsData || []);
      } catch (error) {
        console.error('Failed to load ports:', error);
        alert('Failed to load ports. Please try again.');
      } finally {
        setPortsLoading(false);
      }
    };
    fetchPorts();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const submitData = {
        ...formData,
        Port_ID: parseInt(formData.Port_ID) || 0,
        Capacity: parseInt(formData.Capacity) || 0,
      };
      
      console.log('Submitting ship data:', submitData);
      console.log('API base URL:', 'http://localhost:5000/api');
      
      await dashboardAPI.createShip(submitData);
      alert('Ship added successfully!');
      navigate('/dashboard/registrations');
    } catch (error: any) {
      console.error('Error adding ship:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        url: error.config?.url,
        baseURL: error.config?.baseURL
      });
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to add ship. Please try again.';
      alert(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center mb-4">
        <Button 
          onClick={() => navigate('/dashboard/registrations')}
          className="mr-4 bg-gray-500 hover:bg-gray-600 text-white"
        >
          ← Back
        </Button>
        <h1 className="text-2xl font-semibold">Add Ship</h1>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Ship Name"
            name="Ship_Name"
            value={formData.Ship_Name}
            onChange={handleChange}
            placeholder="Enter ship name"
            required
          />
          
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">
              Port
            </label>
            {portsLoading ? (
              <div className="flex items-center justify-center py-2">
                <Spinner size="sm" />
                <span className="ml-2 text-sm text-gray-500">Loading ports...</span>
              </div>
            ) : (
              <select
                name="Port_ID"
                value={formData.Port_ID}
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
            )}
          </div>
          
          <Input
            label="Capacity"
            name="Capacity"
            type="number"
            value={formData.Capacity}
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
              value={formData.Current_Status}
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
              type="submit" 
              className="bg-blue-600 hover:bg-blue-700 text-white"
              loading={loading}
            >
              Add Ship
            </Button>
            <Button 
              type="button"
              onClick={() => navigate('/dashboard/registrations')}
              className="bg-gray-500 hover:bg-gray-600 text-white"
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddShip;