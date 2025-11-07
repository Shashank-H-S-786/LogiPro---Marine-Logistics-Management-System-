import React, { useState, useEffect } from 'react';
import { Port } from '../types';
import { portsAPI } from '../services/api';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import PortModal from '../components/ui/PortModal';
import { Plus, Edit2, Trash2 } from 'lucide-react';

interface PortFormData {
  portName: string;
  location: string;
  country: string;
  capacity: number;
}

const Ports: React.FC = () => {
  const [ports, setPorts] = useState<Port[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPort, setEditingPort] = useState<Port | null>(null);
  const [formData, setFormData] = useState<PortFormData>({
    portName: '',
    location: '',
    country: '',
    capacity: 0
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchPorts();
  }, []);

  const fetchPorts = async () => {
    try {
      setError(null);
      const portsData = await portsAPI.getAllPorts();
      setPorts(portsData);
    } catch (error) {
      console.error('Error fetching ports:', error);
      setError('Failed to load ports. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPort = () => {
    setFormData({
      portName: '',
      location: '',
      country: '',
      capacity: 0
    });
    setEditingPort(null);
    setShowModal(true);
  };

  const handleEditPort = (port: Port) => {
    setFormData({
      portName: port.Port_Name,
      location: port.Location,
      country: port.Country,
      capacity: port.Capacity
    });
    setEditingPort(port);
    setShowModal(true);
  };

  const handleSubmit = async (formData: PortFormData) => {
    setSubmitting(true);

    try {
      if (editingPort) {
        await portsAPI.updatePort(editingPort.Port_ID, formData);
      } else {
        await portsAPI.createPort(formData);
      }
      
      await fetchPorts();
      setShowModal(false);
      setEditingPort(null);
    } catch (error) {
      console.error('Error saving port:', error);
      setError(`Failed to ${editingPort ? 'update' : 'create'} port. Please try again.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePort = async (portId: number) => {
    if (!confirm('Are you sure you want to delete this port? This action cannot be undone.')) {
      return;
    }

    try {
      await portsAPI.deletePort(portId);
      await fetchPorts();
    } catch (error: any) {
      console.error('Error deleting port:', error);
      const errorMessage = error.response?.data?.error || 'Failed to delete port. Please try again.';
      setError(errorMessage);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingPort(null);
    setFormData({
      portName: '',
      location: '',
      country: '',
      capacity: 0
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Port Management</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage ports in the logistics network
          </p>
        </div>
        <button
          onClick={handleAddPort}
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Port</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={() => setError(null)}
                  className="text-sm bg-red-100 text-red-800 px-3 py-1 rounded-md hover:bg-red-200"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Port Modal */}
      <PortModal
        isOpen={showModal}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        formData={formData}
        setFormData={setFormData}
        isEditing={!!editingPort}
        submitting={submitting}
      />

      {/* Ports Table */}
      <Card title="All Ports">
        {ports.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">No ports found. Add your first port to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Port ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Port Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location / City
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Country
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Capacity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {ports.map((port) => (
                  <tr key={port.Port_ID} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {port.Port_ID}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {port.Port_Name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {port.Location}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {port.Country}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {port.Capacity || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => handleEditPort(port)}
                        className="text-primary-600 hover:text-primary-900 inline-flex items-center space-x-1"
                      >
                        <Edit2 className="h-4 w-4" />
                        <span>Update</span>
                      </button>
                      <button
                        onClick={() => handleDeletePort(port.Port_ID)}
                        className="text-red-600 hover:text-red-900 inline-flex items-center space-x-1"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Ports;