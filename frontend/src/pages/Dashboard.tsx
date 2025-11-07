import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import { dashboardAPI } from '../services/api';
import { DashboardStats, Activity } from '../types';
import { formatCurrency } from '../utils/currency';
import { 
  Users, 
  Package, 
  FileText, 
  DollarSign, 
  Ship, 
  TrendingUp,
  Clock,
  CheckCircle,
  Anchor
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({});
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setError(null);
      const [statsData, activitiesData] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getRecentActivity(),
      ]);
      setStats(statsData || {});
      setActivities(activitiesData || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data. Please try again.');
      setStats({});
      setActivities([]);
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

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center h-64 space-y-4">
        <div className="text-red-500 text-center">
          <p className="text-lg font-medium">Error Loading Dashboard</p>
          <p className="text-sm">{error}</p>
        </div>
        <button
          onClick={fetchDashboardData}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Welcome back, {user?.name}!
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Here's what's happening with your {user?.userType === 'customer' ? 'shipments' : 'logistics operations'} today.
        </p>
      </div>

      {/* Stats Cards */}
      {user?.userType === 'customer' ? (
        <CustomerStats stats={stats} />
      ) : (
        <AdminStats stats={stats} user={user} />
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Port Authority Weather Summary */}
        {user?.role === 'Port Authority' && stats.weather && (
          <Card title="Recent Weather Reports">
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {stats.weather.slice(0, 5).map((weather: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{weather.Port_Name}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(weather.Date_Time).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{weather.Temperature}°C</p>
                    <p className={`text-xs px-2 py-1 rounded-full ${
                      weather.Sea_Condition?.toLowerCase() === 'calm' ? 'bg-green-100 text-green-800' :
                      weather.Sea_Condition?.toLowerCase() === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {weather.Sea_Condition}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Port Authority Port Status */}
        {user?.role === 'Port Authority' && stats.ports && (
          <Card title="Port Operations Status">
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {stats.ports.slice(0, 5).map((port: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{port.Port_Name}</p>
                    <p className="text-xs text-gray-500">{port.Country}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{port.active_shipments || 0} Active</p>
                    <p className="text-xs text-gray-500">{port.docked_vessels || 0} Docked</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}



        {user?.userType !== 'customer' && user?.role !== 'Port Authority' && stats.bookingStatus && (
          <div className="lg:col-span-2">
            <Card title="Booking Status Distribution">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats.bookingStatus}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ Status, count }) => `${Status}: ${count}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                    nameKey="Status"
                  >
                    {stats.bookingStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </div>
        )}
      </div>

      {/* Recent Activity - Full Width */}
      <div className="grid grid-cols-1 gap-4 mt-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {activities.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No recent activity</p>
              ) : (
                <div className="overflow-x-auto">
                  <div className="min-w-full space-y-3">
                    {activities.map((activity, index) => (
                      <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <div className="flex-shrink-0">
                          {activity.type === 'booking' && <Ship className="h-5 w-5 text-blue-500" />}
                          {activity.type === 'invoice' && <FileText className="h-5 w-5 text-green-500" />}
                          {activity.type === 'payment' && <DollarSign className="h-5 w-5 text-green-500" />}
                          {activity.type === 'weather' && <TrendingUp className="h-5 w-5 text-orange-500" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{activity.description}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(activity.date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const CustomerStats: React.FC<{ stats: DashboardStats }> = ({ stats }) => {
  const { bookings = {}, invoices = {} } = stats || {};

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <Card>
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <Ship className="h-8 w-8 text-blue-500" />
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">Total Bookings</dt>
              <dd className="text-lg font-medium text-gray-900">{bookings?.total_bookings || 0}</dd>
            </dl>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">Delivered</dt>
              <dd className="text-lg font-medium text-gray-900">{bookings?.delivered_bookings || 0}</dd>
            </dl>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <TrendingUp className="h-8 w-8 text-blue-500" />
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">Shipped</dt>
              <dd className="text-lg font-medium text-gray-900">{bookings?.shipped_bookings || 0}</dd>
            </dl>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">Pending</dt>
              <dd className="text-lg font-medium text-gray-900">{bookings?.pending_bookings || 0}</dd>
            </dl>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <DollarSign className="h-8 w-8 text-green-500" />
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">Total Amount</dt>
              <dd className="text-lg font-medium text-gray-900">
{formatCurrency(invoices?.total_amount || 0)}
              </dd>
            </dl>
          </div>
        </div>
      </Card>
    </div>
  );
};

const AdminStats: React.FC<{ stats: DashboardStats; user: any }> = ({ stats, user }) => {
  const { general = {}, revenue = {}, portActivity = {} } = stats || {};

  // Port Authority specific dashboard
  if (user?.role === 'Port Authority') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Ship className="h-8 w-8 text-blue-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Active Shipments</dt>
                <dd className="text-lg font-medium text-gray-900">{portActivity?.total_active_shipments || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Anchor className="h-8 w-8 text-green-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Docked Vessels</dt>
                <dd className="text-lg font-medium text-gray-900">{portActivity?.total_docked_vessels || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Package className="h-8 w-8 text-purple-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Active Ports</dt>
                <dd className="text-lg font-medium text-gray-900">{portActivity?.active_ports || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TrendingUp className="h-8 w-8 text-orange-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Weather Reports</dt>
                <dd className="text-lg font-medium text-gray-900">{stats?.weather?.length || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // Regular admin dashboard
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Ship className="h-8 w-8 text-blue-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Total Bookings</dt>
                <dd className="text-lg font-medium text-gray-900">{general?.total_bookings || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Users className="h-8 w-8 text-green-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Customers</dt>
                <dd className="text-lg font-medium text-gray-900">{general?.total_customers || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Package className="h-8 w-8 text-purple-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Products Available</dt>
                <dd className="text-lg font-medium text-gray-900">{general?.total_products_available || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <DollarSign className="h-8 w-8 text-green-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Total Revenue</dt>
                <dd className="text-lg font-medium text-gray-900">
{formatCurrency(revenue?.total_revenue || 0)}
                </dd>
              </dl>
            </div>
          </div>
        </Card>
      </div>

      {/* Additional metrics row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Anchor className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Total Ports</dt>
                <dd className="text-lg font-medium text-gray-900">{general?.total_ports || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Ship className="h-8 w-8 text-indigo-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Total Ships</dt>
                <dd className="text-lg font-medium text-gray-900">{general?.total_ships || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Package className="h-8 w-8 text-emerald-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Available Containers</dt>
                <dd className="text-lg font-medium text-gray-900">{general?.available_containers || 0}</dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">Collected Revenue</dt>
                <dd className="text-lg font-medium text-gray-900">
{formatCurrency(revenue?.collected_revenue || 0)}
                </dd>
              </dl>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
};

export default Dashboard;