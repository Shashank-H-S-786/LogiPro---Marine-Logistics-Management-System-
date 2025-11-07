import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { dashboardAPI } from '../services/api';

interface Container {
  Container_ID: number;
  Container_No: string;
  Type: string;
  Capacity_Tons: number;
  Status: string;
  Current_Ship_ID: number | null;
  created_at: string;
}

const UpdateContainer: React.FC = () => {
  const navigate = useNavigate();
  const [containers, setContainers] = useState<Container[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContainers();
  }, []);

  const fetchContainers = async () => {
    try {
      const data = await dashboardAPI.getContainers();
      setContainers(data || []);
    } catch (error) {
      console.error('Error fetching containers:', error);
      alert('Failed to load containers');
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
        <h1 className="text-2xl font-semibold">Update Containers</h1>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium">Containers List</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Container No</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Capacity (Tons)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ship ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {containers.map((container) => (
                <tr key={container.Container_ID}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{container.Container_ID}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{container.Container_No}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{container.Type}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{container.Capacity_Tons}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{container.Status}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{container.Current_Ship_ID || 'N/A'}</td>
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
          {containers.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No containers found
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UpdateContainer;