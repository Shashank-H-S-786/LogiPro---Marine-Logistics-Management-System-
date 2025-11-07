import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { dashboardAPI } from '../services/api';

interface Product {
  Product_ID: number;
  Product_Name: string;
  Product_Type: string;
  Quantity: number;
  Supplier_ID: number;
  PricePerItem: number;
  created_at: string;
}

const UpdateProduct: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    Product_Name: '',
    Product_Type: '',
    Quantity: '',
    Supplier_ID: '',
    PricePerItem: '',
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const data = await dashboardAPI.getProducts();
      setProducts(data || []);
    } catch (error) {
      console.error('Error fetching products:', error);
      alert('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      Product_Name: product.Product_Name,
      Product_Type: product.Product_Type,
      Quantity: product.Quantity.toString(),
      Supplier_ID: product.Supplier_ID.toString(),
      PricePerItem: product.PricePerItem.toString(),
    });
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
    if (!editingProduct) return;

    try {
      const submitData = {
        ...formData,
        Quantity: parseInt(formData.Quantity) || 0,
        Supplier_ID: parseInt(formData.Supplier_ID) || 0,
        PricePerItem: parseFloat(formData.PricePerItem) || 0,
      };
      
      await dashboardAPI.updateProduct(editingProduct.Product_ID, submitData);
      alert('Product updated successfully!');
      setEditingProduct(null);
      fetchProducts();
    } catch (error) {
      console.error('Error updating product:', error);
      alert('Failed to update product. Please try again.');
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
        <h1 className="text-2xl font-semibold">Update Products</h1>
      </div>

      {editingProduct && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6 max-w-2xl">
          <h2 className="text-lg font-medium mb-4">Edit Product</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Product Name"
              name="Product_Name"
              value={formData.Product_Name}
              onChange={handleChange}
              required
            />
            <Input
              label="Product Type"
              name="Product_Type"
              value={formData.Product_Type}
              onChange={handleChange}
              required
            />
            <Input
              label="Quantity"
              name="Quantity"
              type="number"
              value={formData.Quantity}
              onChange={handleChange}
              required
            />
            <Input
              label="Supplier ID"
              name="Supplier_ID"
              type="number"
              value={formData.Supplier_ID}
              onChange={handleChange}
              required
            />
            <Input
              label="Price Per Item"
              name="PricePerItem"
              type="number"
              step="0.01"
              value={formData.PricePerItem}
              onChange={handleChange}
              required
            />
            <div className="flex gap-3">
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                Update Product
              </Button>
              <Button 
                type="button"
                onClick={() => setEditingProduct(null)}
                className="bg-gray-500 hover:bg-gray-600 text-white"
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium">Products List</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {products.map((product) => (
                <tr key={product.Product_ID}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.Product_ID}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.Product_Name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.Product_Type}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.Quantity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.Supplier_ID}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{product.PricePerItem}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <Button
                      onClick={() => handleEdit(product)}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {products.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No products found
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UpdateProduct;