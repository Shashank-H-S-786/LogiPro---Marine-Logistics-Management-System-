import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { dashboardAPI } from '../services/api';

const EditProduct: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    Product_Name: '',
    Product_Type: '',
    Quantity: '',
    Supplier_ID: '',
    PricePerItem: '',
  });

  useEffect(() => {
    if (id) {
      fetchProduct();
    }
  }, [id]);

  const fetchProduct = async () => {
    try {
      const products = await dashboardAPI.getProducts();
      const product = products.find((p: any) => p.Product_ID === parseInt(id!));

      if (product) {
        setFormData({
          Product_Name: product.Product_Name,
          Product_Type: product.Product_Type,
          Quantity: product.Quantity.toString(),
          Supplier_ID: product.Supplier_ID.toString(),
          PricePerItem: product.PricePerItem.toString(),
        });
      } else {
        alert('Product not found');
        navigate('/dashboard/registrations');
      }
    } catch (error) {
      console.error('Error fetching product:', error);
      alert('Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const submitData = {
        ...formData,
        Quantity: parseInt(formData.Quantity) || 0,
        Supplier_ID: parseInt(formData.Supplier_ID) || 0,
        PricePerItem: parseFloat(formData.PricePerItem) || 0,
      };

      await dashboardAPI.updateProduct(parseInt(id!), submitData);
      alert('Product updated successfully!');
      navigate('/dashboard/registrations');
    } catch (error) {
      console.error('Error updating product:', error);
      alert('Failed to update product. Please try again.');
    } finally {
      setSaving(false);
    }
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
        <h1 className="text-2xl font-semibold">Edit Product</h1>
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

          <Input
            label="Supplier ID"
            name="Supplier_ID"
            type="number"
            value={formData.Supplier_ID}
            onChange={handleChange}
            placeholder="Enter supplier ID"
            required
          />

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
              loading={saving}
            >
              Update Product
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

export default EditProduct;