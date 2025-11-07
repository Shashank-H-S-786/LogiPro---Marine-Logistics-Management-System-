import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { bookingAPI } from '../services/api';
import { Product, Port } from '../types';
import { formatCurrency } from '../utils/currency';
import { Package, MapPin, Ship, AlertCircle } from 'lucide-react';

const NewBooking: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    productId: '',
    originPortId: '',
    destPortId: '',
    quantity: '',
    paidAmount: '',
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [ports, setPorts] = useState<Port[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productsData, portsData] = await Promise.all([
        bookingAPI.getProducts(),
        bookingAPI.getPorts(),
      ]);
      setProducts(productsData);
      setPorts(portsData);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load booking data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    // Frontend validation: Check if origin and destination ports are the same
    if (formData.originPortId === formData.destPortId) {
      setError('Origin and Destination ports cannot be the same.');
      setSubmitting(false);
      return;
    }

    try {
      const bookingData = {
        productId: parseInt(formData.productId),
        originPortId: parseInt(formData.originPortId),
        destPortId: parseInt(formData.destPortId),
        quantity: parseInt(formData.quantity),
        paidAmount: formData.paidAmount ? parseFloat(formData.paidAmount) : 0,
      };

      await bookingAPI.createBooking(bookingData);
      navigate('/dashboard/bookings');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const newFormData = {
      ...formData,
      [name]: value,
    };
    
    setFormData(newFormData);
    
    // Clear error when user changes input
    if (error) {
      setError('');
    }
    
    // Real-time validation: Check if origin and destination ports are the same
    if ((name === 'originPortId' || name === 'destPortId') && 
        newFormData.originPortId && newFormData.destPortId && 
        newFormData.originPortId === newFormData.destPortId) {
      setError('Origin and Destination ports cannot be the same.');
    }
  };

  const selectedProduct = products.find(p => p.Product_ID.toString() === formData.productId);
  const estimatedCost = selectedProduct && formData.quantity 
    ? selectedProduct.PricePerItem * parseInt(formData.quantity)
    : 0;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Create New Booking</h1>
        <p className="mt-1 text-sm text-gray-600">
          Book your marine logistics shipment with our global network
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <AlertCircle className="h-5 w-5 text-red-400" />
                <div className="ml-3">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="productId" className="block text-sm font-medium text-gray-700 mb-2">
              <Package className="inline h-4 w-4 mr-1" />
              Select Product
            </label>
            <select
              id="productId"
              name="productId"
              value={formData.productId}
              onChange={handleChange}
              required
              className="input-field"
            >
              <option value="">Choose a product...</option>
              {products.map((product) => (
                <option key={product.Product_ID} value={product.Product_ID}>
                  {product.Product_Name} - {product.Product_Type} (₹{product.PricePerItem}/unit, {product.Quantity} available)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="originPortId" className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin className="inline h-4 w-4 mr-1" />
                Origin Port
              </label>
              <select
                id="originPortId"
                name="originPortId"
                value={formData.originPortId}
                onChange={handleChange}
                required
                className="input-field"
              >
                <option value="">Select origin port...</option>
                {ports.map((port) => (
                  <option key={port.Port_ID} value={port.Port_ID}>
                    {port.Port_Name}, {port.Country}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="destPortId" className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin className="inline h-4 w-4 mr-1" />
                Destination Port
              </label>
              <select
                id="destPortId"
                name="destPortId"
                value={formData.destPortId}
                onChange={handleChange}
                required
                className="input-field"
              >
                <option value="">Select destination port...</option>
                {ports.map((port) => (
                  <option key={port.Port_ID} value={port.Port_ID}>
                    {port.Port_Name}, {port.Country}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-2">
              Quantity
            </label>
            <input
              type="number"
              id="quantity"
              name="quantity"
              value={formData.quantity}
              onChange={handleChange}
              min="1"
              max={selectedProduct?.Quantity || 999}
              required
              className="input-field"
              placeholder="Enter quantity"
            />
            {selectedProduct && (
              <p className="mt-1 text-sm text-gray-500">
                Available: {selectedProduct.Quantity} units
              </p>
            )}
          </div>

          <div>
            <label htmlFor="paidAmount" className="block text-sm font-medium text-gray-700 mb-2">
              Initial Payment (Optional)
            </label>
            <input
              type="number"
              id="paidAmount"
              name="paidAmount"
              value={formData.paidAmount}
              onChange={handleChange}
              min="0"
              max={estimatedCost || 999999}
              step="0.01"
              className="input-field"
              placeholder="Enter initial payment amount"
            />
            <p className="mt-1 text-sm text-gray-500">
              You can pay the full amount or make a partial payment now
            </p>
          </div>

          {estimatedCost > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Booking Summary</h4>
              <div className="text-sm text-blue-800 space-y-1">
                <p><strong>Product:</strong> {selectedProduct?.Product_Name}</p>
                <p><strong>Quantity:</strong> {formData.quantity} units</p>
                <p><strong>Unit Price:</strong> {formatCurrency(selectedProduct?.PricePerItem || 0)}</p>
                <p><strong>Estimated Total:</strong> {formatCurrency(estimatedCost)}</p>
              </div>
            </div>
          )}

          <div className="flex space-x-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/dashboard/bookings')}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={submitting}
              className="flex-1"
            >
              <Ship className="h-4 w-4 mr-2" />
              Create Booking
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Port Locations">
        <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
          <div className="text-center">
            <MapPin className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-500">Interactive port map would be displayed here</p>
            <p className="text-xs text-gray-400">Integration with react-leaflet for port visualization</p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default NewBooking;