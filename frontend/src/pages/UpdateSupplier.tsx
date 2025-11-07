import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { dashboardAPI } from '../services/api';

interface Supplier {
  Supplier_ID: number;
  Company_Name: string;
  Contact_Person: string;
  Email: string;
  Phone: string;
}

const UpdateSupplier: React.FC = () => {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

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
      setLoading(false);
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
        <h1 className="text-2xl font-semibold">Update Suppliers</h1>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium">Suppliers List</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact Person</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {suppliers.map((supplier) => (
                <tr key={supplier.Supplier_ID}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{supplier.Supplier_ID}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{supplier.Company_Name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{supplier.Contact_Person}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{supplier.Email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{supplier.Phone}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <Button
                      onClick={() => alert('Edit functionality will be implemented')}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {suppliers.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No suppliers found
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UpdateSupplier;