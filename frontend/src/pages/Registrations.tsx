import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import { bookingAPI } from '../services/api';
import axios from 'axios';

// Configure axios defaults
const api = axios.create({
  baseURL: '/api',
  withCredentials: true
});

// Table Components
const ContainerTable: React.FC<{ onEdit: (type: string, record: any) => void }> = ({ onEdit }) => {
  const navigate = useNavigate();
  const [containers, setContainers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchContainers = async () => {
      try {
        console.log('Fetching containers...');
        const res = await api.get('/containers');
        console.log('Containers response:', res.data);
        setContainers(res.data || []);
        setError(null);
      } catch (error) {
        console.error('Error fetching containers:', error);
        setError('Failed to load containers');
        setContainers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchContainers();
  }, []);

  if (loading) return <Spinner size="md" />;
  
  if (error) {
    return <div className="text-center py-8 text-red-500">{error}</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border border-gray-200 mt-3">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Container No</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Capacity (Tons)</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {containers.map((container) => (
            <tr key={container.Container_ID} className="hover:bg-gray-50">
              <td className="px-4 py-2 text-sm text-gray-900">{container.Container_ID}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{container.Container_No}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{container.Type}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{container.Capacity_Tons}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{container.Status}</td>
              <td className="px-4 py-2">
                <Button 
                  onClick={() => onEdit('container', container)}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                >
                  Update
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {containers.length === 0 && !loading && !error && (
        <div className="text-center py-8 text-gray-500">No containers found</div>
      )}
    </div>
  );
};

const ShipTable: React.FC<{ onEdit: (type: string, record: any) => void }> = ({ onEdit }) => {
  const navigate = useNavigate();
  const [ships, setShips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchShips = async () => {
      try {
        console.log('Fetching ships...');
        const res = await api.get('/ships');
        console.log('Ships response:', res.data);
        setShips(res.data || []);
        setError(null);
      } catch (error) {
        console.error('Error fetching ships:', error);
        setError('Failed to load ships');
        setShips([]);
      } finally {
        setLoading(false);
      }
    };
    fetchShips();
  }, []);

  if (loading) return <Spinner size="md" />;
  
  if (error) {
    return <div className="text-center py-8 text-red-500">{error}</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border border-gray-200 mt-3">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Ship Name</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Port ID</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Capacity</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {ships.map((ship) => (
            <tr key={ship.Ship_ID} className="hover:bg-gray-50">
              <td className="px-4 py-2 text-sm text-gray-900">{ship.Ship_ID}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{ship.Ship_Name}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{ship.Port_ID}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{ship.Capacity}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{ship.Current_Status}</td>
              <td className="px-4 py-2">
                <Button 
                  onClick={() => onEdit('ship', ship)}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                >
                  Update
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {ships.length === 0 && !loading && !error && (
        <div className="text-center py-8 text-gray-500">No ships found</div>
      )}
    </div>
  );
};

const SupplierTable: React.FC<{ onEdit: (type: string, record: any) => void }> = ({ onEdit }) => {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        console.log('Fetching suppliers...');
        const res = await api.get('/suppliers');
        console.log('Suppliers response:', res.data);
        setSuppliers(res.data || []);
        setError(null);
      } catch (error) {
        console.error('Error fetching suppliers:', error);
        setError('Failed to load suppliers');
        setSuppliers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchSuppliers();
  }, []);

  if (loading) return <Spinner size="md" />;
  
  if (error) {
    return <div className="text-center py-8 text-red-500">{error}</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border border-gray-200 mt-3">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Company Name</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Contact Person</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {suppliers.map((supplier) => (
            <tr key={supplier.Supplier_ID} className="hover:bg-gray-50">
              <td className="px-4 py-2 text-sm text-gray-900">{supplier.Supplier_ID}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{supplier.Company_Name}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{supplier.Contact_Person}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{supplier.Email}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{supplier.Phone}</td>
              <td className="px-4 py-2">
                <Button 
                  onClick={() => onEdit('supplier', supplier)}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                >
                  Update
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {suppliers.length === 0 && !loading && !error && (
        <div className="text-center py-8 text-gray-500">No suppliers found</div>
      )}
    </div>
  );
};

const ProductTable: React.FC<{ onEdit: (type: string, record: any) => void }> = ({ onEdit }) => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        console.log('Fetching products...');
        const res = await api.get('/products');
        console.log('Products response:', res.data);
        setProducts(res.data || []);
        setError(null);
      } catch (error) {
        console.error('Error fetching products:', error);
        setError('Failed to load products');
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  if (loading) return <Spinner size="md" />;
  
  if (error) {
    return <div className="text-center py-8 text-red-500">{error}</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border border-gray-200 mt-3">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product Name</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {products.map((product) => (
            <tr key={product.Product_ID} className="hover:bg-gray-50">
              <td className="px-4 py-2 text-sm text-gray-900">{product.Product_ID}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{product.Product_Name}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{product.Product_Type}</td>
              <td className="px-4 py-2 text-sm text-gray-900">{product.Quantity}</td>
              <td className="px-4 py-2 text-sm text-gray-900">₹{product.PricePerItem}</td>
              <td className="px-4 py-2">
                <Button 
                  onClick={() => onEdit('product', product)}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                >
                  Update
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {products.length === 0 && !loading && !error && (
        <div className="text-center py-8 text-gray-500">No products found</div>
      )}
    </div>
  );
};

// Main Registrations Component
const Registrations: React.FC = () => {
  const navigate = useNavigate();
  const [editMode, setEditMode] = useState<string | null>(null);
  const [editData, setEditData] = useState<any>({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [ports, setPorts] = useState<any[]>([]);

  const handleEdit = async (type: string, record: any) => {
    setEditMode(type);
    setEditData({ ...record });
    
    // Fetch ports if editing a ship
    if (type === 'ship') {
      try {
        const portsData = await bookingAPI.getPorts();
        setPorts(portsData || []);
      } catch (error) {
        console.error('Failed to load ports for edit:', error);
      }
    }
  };

  const fetchAllData = () => {
    // Force re-render by updating a key
    setRefreshKey(prev => prev + 1);
  };

  const handleSave = async () => {
    try {
      let url = '';
      let id = '';
      
      if (editMode === 'container') {
        url = `/containers/${editData.Container_ID}`;
        id = editData.Container_ID;
      } else if (editMode === 'ship') {
        url = `/ships/${editData.Ship_ID}`;
        id = editData.Ship_ID;
      } else if (editMode === 'supplier') {
        url = `/suppliers/${editData.Supplier_ID}`;
        id = editData.Supplier_ID;
      } else if (editMode === 'product') {
        url = `/products/${editData.Product_ID}`;
        id = editData.Product_ID;
      }

      await api.put(url, editData);
      alert(`${editMode} updated successfully`);
      setEditMode(null);
      fetchAllData();
    } catch (err) {
      console.error('Update failed:', err);
      alert('Failed to update record');
    }
  };

  return (
    <div className="p-6 space-y-10">
      <div>
        <h1 className="text-2xl font-semibold mb-4">Registrations Management</h1>
      </div>
      
      {/* ---------- ADD SECTION ---------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-4 shadow rounded-2xl border border-gray-200">
          <h2 className="text-lg font-medium mb-3">Add Container</h2>
          <Button 
            onClick={() => navigate("/dashboard/registrations/container/add")}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Add
          </Button>
        </div>

        <div className="bg-white p-4 shadow rounded-2xl border border-gray-200">
          <h2 className="text-lg font-medium mb-3">Add Ship</h2>
          <Button 
            onClick={() => navigate("/dashboard/registrations/ship/add")}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Add
          </Button>
        </div>

        <div className="bg-white p-4 shadow rounded-2xl border border-gray-200">
          <h2 className="text-lg font-medium mb-3">Add Supplier</h2>
          <Button 
            onClick={() => navigate("/dashboard/registrations/supplier/add")}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Add
          </Button>
        </div>

        <div className="bg-white p-4 shadow rounded-2xl border border-gray-200">
          <h2 className="text-lg font-medium mb-3">Add Product</h2>
          <Button 
            onClick={() => navigate("/dashboard/registrations/product/add")}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Add
          </Button>
        </div>
      </div>

      {/* ---------- UPDATE SECTION ---------- */}
      <div className="space-y-8">
        <div className="bg-white p-4 shadow rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold">Container Records</h2>
          </div>
          <ContainerTable key={`container-${refreshKey}`} onEdit={handleEdit} />
        </div>

        <div className="bg-white p-4 shadow rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold">Ship Records</h2>
          </div>
          <ShipTable key={`ship-${refreshKey}`} onEdit={handleEdit} />
        </div>

        <div className="bg-white p-4 shadow rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold">Supplier Records</h2>
          </div>
          <SupplierTable key={`supplier-${refreshKey}`} onEdit={handleEdit} />
        </div>

        <div className="bg-white p-4 shadow rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold">Product Records</h2>
          </div>
          <ProductTable key={`product-${refreshKey}`} onEdit={handleEdit} />
        </div>
      </div>

      {/* Edit Modal */}
      {editMode && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-96 max-h-96 overflow-y-auto">
            <h2 className="text-lg font-semibold mb-4 capitalize">Update {editMode}</h2>
            <div className="space-y-3">
              {Object.keys(editData).map((key) => {
                // Skip non-editable fields
                if (key.includes('_ID') && key !== 'Supplier_ID' && key !== 'Port_ID' && key !== 'Current_Ship_ID') return null;
                if (key === 'Created_At' || key === 'Ship_Name' || key === 'Supplier_Name' || key === 'Port_Name') return null;
                
                const value = editData[key];
                if (typeof value === 'string' || typeof value === 'number' || value === null) {
                  // Special handling for dropdown fields
                  if (key === 'Type' && editMode === 'container') {
                    return (
                      <div key={key} className="mb-3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {key.replace(/_/g, ' ')}
                        </label>
                        <select
                          value={value ?? ''}
                          onChange={(e) => setEditData({ ...editData, [key]: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select type</option>
                          <option value="Standard">Standard</option>
                          <option value="Refrigerated">Refrigerated</option>
                          <option value="Tank">Tank</option>
                          <option value="Open Top">Open Top</option>
                          <option value="Flat Rack">Flat Rack</option>
                        </select>
                      </div>
                    );
                  }
                  
                  if (key === 'Port_ID' && editMode === 'ship') {
                    return (
                      <div key={key} className="mb-3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Port
                        </label>
                        <select
                          value={value ?? ''}
                          onChange={(e) => setEditData({ ...editData, [key]: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select Port</option>
                          {ports.map((port) => (
                            <option key={port.Port_ID} value={port.Port_ID}>
                              {port.Port_Name}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }
                  
                  if (key === 'Status') {
                    const statusOptions = editMode === 'container' 
                      ? ['Available', 'In Use', 'Under Maintenance']
                      : editMode === 'ship'
                      ? ['Available', 'Under Maintenance', 'In Service']
                      : null;
                      
                    if (statusOptions) {
                      return (
                        <div key={key} className="mb-3">
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            {key.replace(/_/g, ' ')}
                          </label>
                          <select
                            value={value ?? ''}
                            onChange={(e) => setEditData({ ...editData, [key]: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {statusOptions.map(option => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                        </div>
                      );
                    }
                  }
                  
                  // Default input field
                  return (
                    <div key={key} className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {key.replace(/_/g, ' ')}
                      </label>
                      <input
                        type={typeof value === 'number' ? 'number' : 'text'}
                        value={value ?? ''}
                        onChange={(e) => setEditData({ ...editData, [key]: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  );
                }
                return null;
              })}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <Button 
                onClick={() => setEditMode(null)} 
                className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSave} 
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white"
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Registrations;