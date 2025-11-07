import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Table from '../components/ui/Table';
import Spinner from '../components/ui/Spinner';
import { weatherAPI, bookingAPI } from '../services/api';
import { WeatherRecord, Port } from '../types';
import { Cloud, Thermometer, Waves, Plus, Edit, Save, X } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

const Weather: React.FC = () => {
  const { user } = useAuth();
  const [weatherRecords, setWeatherRecords] = useState<WeatherRecord[]>([]);
  const [ports, setPorts] = useState<Port[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<number | null>(null);
  const [updating, setUpdating] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    portId: '',
    seaCondition: '',
    temperature: '',
    windSpeed: '',
    visibility: ''
  });
  const [editData, setEditData] = useState({
    seaCondition: '',
    temperature: '',
    windSpeed: '',
    visibility: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [weatherData, portsData] = await Promise.all([
        weatherAPI.getWeatherRecords(),
        bookingAPI.getPorts()
      ]);
      setWeatherRecords(weatherData);
      setPorts(portsData);
    } catch (error) {
      console.error('Error fetching weather data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await weatherAPI.addWeatherRecord({
        portId: parseInt(formData.portId),
        seaCondition: formData.seaCondition,
        temperature: parseFloat(formData.temperature),
        windSpeed: formData.windSpeed ? parseFloat(formData.windSpeed) : undefined,
        visibility: formData.visibility || undefined
      });
      
      toast.success('Weather record added successfully');
      setFormData({ portId: '', seaCondition: '', temperature: '', windSpeed: '', visibility: '' });
      setShowAddForm(false);
      await fetchData();
    } catch (error: any) {
      console.error('Error adding weather record:', error);
      const errorMessage = error.response?.data?.error || 'Failed to add weather record';
      toast.error(errorMessage);
    }
  };

  const handleEditClick = (record: WeatherRecord) => {
    setEditingRecord(record.Port_ID);
    setEditData({
      seaCondition: record.Sea_Condition,
      temperature: record.Temperature.toString(),
      windSpeed: record.Wind_Speed?.toString() || '',
      visibility: record.Visibility || ''
    });
  };

  const handleCancelEdit = () => {
    setEditingRecord(null);
    setEditData({ seaCondition: '', temperature: '', windSpeed: '', visibility: '' });
  };

  const handleUpdateSubmit = async (portId: number) => {
    if (!editData.seaCondition || !editData.temperature) {
      toast.error('Please fill in all fields');
      return;
    }

    const temperature = parseFloat(editData.temperature);
    if (isNaN(temperature)) {
      toast.error('Please enter a valid temperature');
      return;
    }

    setUpdating(portId);
    try {
      await weatherAPI.updateWeatherRecord(portId, {
        seaCondition: editData.seaCondition,
        temperature: temperature
      });
      
      toast.success('Weather record updated successfully');
      setEditingRecord(null);
      setEditData({ seaCondition: '', temperature: '' });
      await fetchData();
    } catch (error: any) {
      console.error('Error updating weather record:', error);
      const errorMessage = error.response?.data?.error || 'Failed to update weather record';
      toast.error(errorMessage);
    } finally {
      setUpdating(null);
    }
  };

  const columns = [
    {
      key: 'Port_Name',
      header: 'Port',
      render: (value: string) => (
        <div className="flex items-center">
          <Cloud className="h-4 w-4 text-gray-400 mr-2" />
          <span className="font-medium">{value}</span>
        </div>
      ),
    },
    {
      key: 'Date_Time',
      header: 'Date & Time',
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      key: 'Sea_Condition',
      header: 'Sea Condition',
      render: (value: string, row: WeatherRecord) => {
        if (editingRecord === row.Port_ID) {
          return (
            <div className="flex items-center">
              <Waves className="h-4 w-4 text-blue-500 mr-2" />
              <select
                value={editData.seaCondition}
                onChange={(e) => setEditData({ ...editData, seaCondition: e.target.value })}
                className="text-xs border border-gray-300 rounded px-2 py-1 min-w-[100px]"
              >
                <option value="Calm">Calm</option>
                <option value="Moderate">Moderate</option>
                <option value="Rough">Rough</option>
                <option value="Very Rough">Very Rough</option>
              </select>
            </div>
          );
        }
        return (
          <div className="flex items-center">
            <Waves className="h-4 w-4 text-blue-500 mr-2" />
            <span className={`px-2 py-1 text-xs rounded-full ${
              (value || '').toLowerCase() === 'calm' ? 'bg-green-100 text-green-800' :
              (value || '').toLowerCase() === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
              'bg-red-100 text-red-800'
            }`}>
              {value}
            </span>
          </div>
        );
      },
    },
    {
      key: 'Temperature',
      header: 'Temperature',
      render: (value: number, row: WeatherRecord) => {
        if (editingRecord === row.Port_ID) {
          return (
            <div className="flex items-center">
              <Thermometer className="h-4 w-4 text-orange-500 mr-2" />
              <input
                type="number"
                step="0.1"
                value={editData.temperature}
                onChange={(e) => setEditData({ ...editData, temperature: e.target.value })}
                className="text-xs border border-gray-300 rounded px-2 py-1 w-16"
              />
              <span className="ml-1 text-xs">°C</span>
            </div>
          );
        }
        return (
          <div className="flex items-center">
            <Thermometer className="h-4 w-4 text-orange-500 mr-2" />
            <span>{value}°C</span>
          </div>
        );
      },
    },
    {
      key: 'Wind_Speed',
      header: 'Wind Speed',
      render: (value: number | undefined, row: WeatherRecord) => {
        if (editingRecord === row.Port_ID) {
          return (
            <div className="flex items-center">
              <input
                type="number"
                step="0.1"
                value={editData.windSpeed}
                onChange={(e) => setEditData({ ...editData, windSpeed: e.target.value })}
                className="text-xs border border-gray-300 rounded px-2 py-1 w-16"
                placeholder="km/h"
              />
              <span className="ml-1 text-xs">km/h</span>
            </div>
          );
        }
        return value ? `${value} km/h` : 'N/A';
      },
    },
    {
      key: 'Visibility',
      header: 'Visibility',
      render: (value: string | undefined, row: WeatherRecord) => {
        if (editingRecord === row.Port_ID) {
          return (
            <select
              value={editData.visibility}
              onChange={(e) => setEditData({ ...editData, visibility: e.target.value })}
              className="text-xs border border-gray-300 rounded px-2 py-1 min-w-[80px]"
            >
              <option value="">Select...</option>
              <option value="Excellent">Excellent</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Poor">Poor</option>
            </select>
          );
        }
        return (
          <span className={`px-2 py-1 text-xs rounded-full ${
            (value || '').toLowerCase() === 'excellent' ? 'bg-green-100 text-green-800' :
            (value || '').toLowerCase() === 'good' ? 'bg-blue-100 text-blue-800' :
            (value || '').toLowerCase() === 'fair' ? 'bg-yellow-100 text-yellow-800' :
            (value || '').toLowerCase() === 'poor' ? 'bg-red-100 text-red-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {value || 'N/A'}
          </span>
        );
      },
    },
    ...(user?.role === 'Port Authority' || user?.role === 'Admin' ? [{
      key: 'actions',
      header: 'Actions',
      render: (value: any, row: WeatherRecord) => {
        if (editingRecord === row.Port_ID) {
          return (
            <div className="flex items-center space-x-2">
              <Button
                size="sm"
                onClick={() => handleUpdateSubmit(row.Port_ID)}
                disabled={updating === row.Port_ID}
                loading={updating === row.Port_ID}
              >
                <Save className="h-3 w-3 mr-1" />
                Save
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleCancelEdit}
                disabled={updating === row.Port_ID}
              >
                <X className="h-3 w-3 mr-1" />
                Cancel
              </Button>
            </div>
          );
        }
        return (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleEditClick(row)}
          >
            <Edit className="h-3 w-3 mr-1" />
            Update
          </Button>
        );
      },
    }] : []),
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Weather Monitoring</h1>
          <p className="mt-1 text-sm text-gray-600">
            Monitor and update weather conditions at ports
          </p>
        </div>
        {(user?.role === 'Port Authority' || user?.role === 'Admin') && (
          <Button onClick={() => setShowAddForm(!showAddForm)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Weather Record
          </Button>
        )}
      </div>

      {showAddForm && (
        <Card title="Add Weather Record">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Port
              </label>
              <select
                value={formData.portId}
                onChange={(e) => setFormData({ ...formData, portId: e.target.value })}
                required
                className="input-field"
              >
                <option value="">Select a port...</option>
                {ports.map((port) => (
                  <option key={port.Port_ID} value={port.Port_ID}>
                    {port.Port_Name}, {port.Country}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sea Condition
              </label>
              <select
                value={formData.seaCondition}
                onChange={(e) => setFormData({ ...formData, seaCondition: e.target.value })}
                required
                className="input-field"
              >
                <option value="">Select condition...</option>
                <option value="Calm">Calm</option>
                <option value="Moderate">Moderate</option>
                <option value="Rough">Rough</option>
                <option value="Very Rough">Very Rough</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Temperature (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={formData.temperature}
                onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
                required
                className="input-field"
                placeholder="Enter temperature"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Wind Speed (km/h) <span className="text-gray-400">(Optional)</span>
              </label>
              <input
                type="number"
                step="0.1"
                value={formData.windSpeed}
                onChange={(e) => setFormData({ ...formData, windSpeed: e.target.value })}
                className="input-field"
                placeholder="Enter wind speed"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Visibility <span className="text-gray-400">(Optional)</span>
              </label>
              <select
                value={formData.visibility}
                onChange={(e) => setFormData({ ...formData, visibility: e.target.value })}
                className="input-field"
              >
                <option value="">Select visibility...</option>
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Poor">Poor</option>
              </select>
            </div>

            <div className="flex space-x-4">
              <Button type="submit" className="flex-1">
                Add Record
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowAddForm(false)}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <Table columns={columns} data={weatherRecords} loading={loading} />
      </Card>

      {weatherRecords.length === 0 && !loading && (
        <div className="text-center py-12">
          <Cloud className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No weather records</h3>
          <p className="mt-1 text-sm text-gray-500">
            Start by adding weather conditions for ports.
          </p>
        </div>
      )}
    </div>
  );
};

export default Weather;