import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { dashboardAPI } from '../services/api';

const AddSupplier: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    Company_Name: '',
    Contact_Person: '',
    Email: '',
    Phone: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
      await dashboardAPI.createSupplier(formData);
      alert('Supplier added successfully!');
      navigate('/dashboard/registrations');
    } catch (error) {
      console.error('Error adding supplier:', error);
      alert('Failed to add supplier. Please try again.');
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
        <h1 className="text-2xl font-semibold">Add Supplier</h1>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Company Name"
            name="Company_Name"
            value={formData.Company_Name}
            onChange={handleChange}
            placeholder="Enter company name"
            required
          />
          
          <Input
            label="Contact Person"
            name="Contact_Person"
            value={formData.Contact_Person}
            onChange={handleChange}
            placeholder="Enter contact person name"
            required
          />
          
          <Input
            label="Email"
            name="Email"
            type="email"
            value={formData.Email}
            onChange={handleChange}
            placeholder="Enter email address"
            required
          />
          
          <Input
            label="Phone"
            name="Phone"
            type="tel"
            value={formData.Phone}
            onChange={handleChange}
            placeholder="Enter phone number"
            required
          />
          
          <div className="flex gap-3 pt-4">
            <Button 
              type="submit" 
              className="bg-blue-600 hover:bg-blue-700 text-white"
              loading={loading}
            >
              Add Supplier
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

export default AddSupplier;