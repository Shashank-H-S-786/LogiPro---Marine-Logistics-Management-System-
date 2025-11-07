import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { dashboardAPI } from '../services/api';
import { Supplier } from '../types';

const AddProduct: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [formData, setFormData] = useState({
    Product_Name: '',
    Product_Type: '',
    Quantity: '',
    Supplier_ID: '',
    PricePerItem: '',
  });

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const data = await dashboardAPI.getSuppliers();
      setSuppliers(data || []);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      alert('Failed to load suppliers');
    } finally {
      setLoadingSuppliers(false);
    }
  };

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
        Quantity: parseInt(formData.Quantity) || 0,
        Supplier_ID: parseInt(formData.Supplier_ID) || 0,
        PricePerItem: parseFloat(formData.PricePerItem) || 0,
      };
      
      await dashboardAPI.createProduct(submitData);
      alert('Product added successfully!');
      navigate('/dashboard/registrations');
    } catch (error) {
      console.error('Error adding product:', error);
      alert('Failed to add product. Please try again.');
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
        <h1 className="text-2xl font-semibold">Add Product</h1>
      </div>
      
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Product Name"
            name="Product_Name"
            value={formData.Product_Name}
            onChange={handleChange}
            placeholder="Enter product name"
            required
          />
          
          <Input
            label="Product Type"
            name="Product_Type"
            value={formData.Product_Type}
            onChange={handleChange}
            placeholder="Enter product type"
            required
          />
          
          <Input
            label="Quantity"
            name="Quantity"
            type="number"
            value={formData.Quantity}
            onChange={handleChange}
            placeholder="Enter quantity"
            required
          />
          
          <div className="space-y-1">
            <label htmlFor="Supplier_ID" className="block text-sm font-medium text-gray-700">
              Supplier *
            </label>
            <select
              name="Supplier_ID"
              value={formData.Supplier_ID}
              onChange={handleChange}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              required
              disabled={loadingSuppliers}
            >
              <option value="">
                {loadingSuppliers ? 'Loading suppliers...' : 'Select a supplier'}
              </option>
              {suppliers.map((supplier) => (
                <option key={supplier.Supplier_ID} value={supplier.Supplier_ID}>
                  {supplier.Company_Name}
                </option>
              ))}
            </select>
          </div>
          
          <Input
            label="Price Per Item"
            name="PricePerItem"
            type="number"
            step="0.01"
            value={formData.PricePerItem}
            onChange={handleChange}
            placeholder="Enter price per item"
            required
          />
          
          <div className="flex gap-3 pt-4">
            <Button 
              type="submit" 
              className="bg-blue-600 hover:bg-blue-700 text-white"
              loading={loading}
            >
              Add Product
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

export default AddProduct;