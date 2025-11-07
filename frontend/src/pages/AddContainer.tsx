import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { dashboardAPI } from '../services/api';

const AddContainer: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    Container_No: '',
    Type: '',
    Capacity_Tons: '',
    Status: 'Available',
  });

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
        Capacity_Tons: parseFloat(formData.Capacity_Tons) || 0,
        Current_Ship_ID: null, // Auto-managed by backend
      };
      
      await dashboardAPI.createContainer(submitData);
      alert('Container added successfully!');
      navigate('/dashboard/registrations');
    } catch (error) {
      console.error('Error adding container:', error);
      alert('Failed to add container. Please try again.');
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
        <h1 className="text-2xl font-semibold">Add Container</h1>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Container Number"
            name="Container_No"
            value={formData.Container_No}
            onChange={handleChange}
            placeholder="Enter container number"
            required
          />
          
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">
              Type
            </label>
            <select
              name="Type"
              value={formData.Type}
              onChange={handleChange}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              required
            >
              <option value="">Select type</option>
              <option value="Standard">Standard</option>
              <option value="Refrigerated">Refrigerated</option>
              <option value="Tank">Tank</option>
              <option value="Open Top">Open Top</option>
              <option value="Flat Rack">Flat Rack</option>
            </select>
          </div>
          
          <Input
            label="Capacity (Tons)"
            name="Capacity_Tons"
            type="number"
            step="0.1"
            value={formData.Capacity_Tons}
            onChange={handleChange}
            placeholder="Enter capacity in tons"
            required
          />
          
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">
              Status
            </label>
            <select
              name="Status"
              value={formData.Status}
              onChange={handleChange}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              required
            >
              <option value="Available">Available</option>
              <option value="In Use">In Use</option>
              <option value="Under Maintenance">Under Maintenance</option>
            </select>
          </div>
          

          
          <div className="flex gap-3 pt-4">
            <Button 
              type="submit" 
              className="bg-blue-600 hover:bg-blue-700 text-white"
              loading={loading}
            >
              Add Container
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

export default AddContainer;