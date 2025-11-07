import axios from "axios";
import {
  User,
  Booking,
  Invoice,
  Product,
  Port,
  DashboardStats,
  Activity,
} from "../types";

const API_BASE_URL = "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// Auth API
export const authAPI = {
  login: async (
    email: string,
    password: string,
    userType: "admin" | "customer",
  ) => {
    const response = await api.post("/auth/login", {
      email,
      password,
      userType,
    });
    return response.data;
  },

  register: async (userData: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    address?: string;
    password: string;
  }) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
  },

  logout: async () => {
    const response = await api.post("/auth/logout");
    return response.data;
  },

  getProfile: async (): Promise<{ user: User }> => {
    const response = await api.get("/auth/profile");
    return response.data;
  },

  createAdminUser: async (userData: {
    name: string;
    email: string;
    role: string;
    password: string;
  }) => {
    const response = await api.post("/auth/admin/create", userData);
    return response.data;
  },

  getAdminUsers: async () => {
    const response = await api.get("/auth/admin-users");
    return response.data;
  },

  updateAdminUser: async (
    userId: number,
    userData: {
      name: string;
      email: string;
      role: string;
    },
  ) => {
    const response = await api.put(`/auth/admin-users/${userId}`, userData);
    return response.data;
  },

  deleteAdminUser: async (userId: number) => {
    const response = await api.delete(`/auth/admin-users/${userId}`);
    return response.data;
  },
};

// Booking API
export const bookingAPI = {
  getBookings: async (status?: string): Promise<Booking[]> => {
    const url = status ? `/bookings?status=${status}` : "/bookings";
    const response = await api.get(url);
    return response.data;
  },

  getBookingById: async (bookingId: number): Promise<Booking> => {
    const response = await api.get(`/bookings/${bookingId}`);
    return response.data;
  },

  createBooking: async (bookingData: {
    productId: number;
    originPortId: number;
    destPortId: number;
    quantity: number;
  }) => {
    const response = await api.post("/bookings", bookingData);
    return response.data;
  },

  updateBookingStatus: async (
    bookingId: number,
    status: string,
    expectedDelivery?: string,
    notes?: string,
  ) => {
    try {
      console.log(`🔄 Updating booking ${bookingId} status to: ${status}`);
      const response = await api.put(`/bookings/${bookingId}/status`, {
        status,
        expectedDelivery: expectedDelivery || null,
        notes: notes || null,
      });
      console.log(`✅ Booking status updated successfully:`, response.data);
      return response.data;
    } catch (error: any) {
      console.error(`❌ Failed to update booking ${bookingId} status:`, error.response?.data || error.message);
      throw error;
    }
  },

  deleteBooking: async (bookingId: number) => {
    const response = await api.delete(`/bookings/${bookingId}`);
    return response.data;
  },

  getProducts: async (): Promise<Product[]> => {
    const response = await api.get("/bookings/products");
    return response.data;
  },

  getPorts: async (): Promise<Port[]> => {
    const response = await api.get("/bookings/ports");
    return response.data;
  },
};

// Invoice API
export const invoiceAPI = {
  getInvoices: async (): Promise<Invoice[]> => {
    const response = await api.get("/invoices");
    return response.data;
  },

  getInvoiceById: async (invoiceId: number): Promise<Invoice> => {
    const response = await api.get(`/invoices/${invoiceId}`);
    return response.data;
  },

  updatePaymentStatus: async (invoiceId: number, paymentAmount: number) => {
    const response = await api.put(`/invoices/${invoiceId}/payment`, {
      paymentAmount,
    });
    return response.data;
  },

  updateInvoice: async (
    invoiceId: number,
    invoiceData: {
      Amount: number;
      Paid_Amount: number;
      Payment_Status: string;
    },
  ) => {
    const response = await api.put(`/invoices/${invoiceId}`, invoiceData);
    return response.data;
  },
};

// Dashboard API
export const dashboardAPI = {
  getStats: async (): Promise<DashboardStats> => {
    const response = await api.get("/dashboard/stats");
    return response.data;
  },

  getRecentActivity: async (): Promise<Activity[]> => {
    const response = await api.get("/dashboard/activity");
    return response.data;
  },

  // Products API
  getProducts: async () => {
    const response = await api.get("/products");
    return response.data;
  },

  createProduct: async (productData: {
    Product_Name: string;
    Product_Type: string;
    Quantity: number;
    Supplier_ID: number;
    PricePerItem: number;
  }) => {
    const response = await api.post("/products", productData);
    return response.data;
  },

  updateProduct: async (
    productId: number,
    productData: {
      Product_Name: string;
      Product_Type: string;
      Quantity: number;
      Supplier_ID: number;
      PricePerItem: number;
    },
  ) => {
    const response = await api.put(`/products/${productId}`, productData);
    return response.data;
  },

  // Ships API
  getShips: async () => {
    const response = await api.get("/ships");
    return response.data;
  },

  createShip: async (shipData: {
    Ship_Name: string;
    Port_ID: number;
    Capacity: number;
    Current_Status: string;
  }) => {
    const response = await api.post("/ships", shipData);
    return response.data;
  },

  // Suppliers API
  getSuppliers: async () => {
    const response = await api.get("/suppliers");
    return response.data;
  },

  createSupplier: async (supplierData: {
    Company_Name: string;
    Contact_Person: string;
    Email: string;
    Phone: string;
  }) => {
    const response = await api.post("/suppliers", supplierData);
    return response.data;
  },

  // Containers API
  getContainers: async () => {
    const response = await api.get("/containers");
    return response.data;
  },

  createContainer: async (containerData: {
    Container_No: string;
    Type: string;
    Capacity_Tons: number;
    Status: string;
    Current_Ship_ID: number | null;
  }) => {
    const response = await api.post("/containers", containerData);
    return response.data;
  },
};

export default api;

// Weather API
export const weatherAPI = {
  getWeatherRecords: async (portId?: number) => {
    const url = portId ? `/weather/${portId}` : "/weather";
    const response = await api.get(url);
    return response.data;
  },

  addWeatherRecord: async (weatherData: {
    portId: number;
    seaCondition: string;
    temperature: number;
    windSpeed?: number;
    visibility?: string;
  }) => {
    const response = await api.post("/weather", weatherData);
    return response.data;
  },

  updateWeatherRecord: async (
    portId: number,
    weatherData: {
      seaCondition: string;
      temperature: number;
      windSpeed?: number;
      visibility?: string;
    },
  ) => {
    const response = await api.put(`/weather/${portId}`, weatherData);
    return response.data;
  },
};

// Tracking API
export const trackingAPI = {
  getShipmentStatus: async (bookingId: number) => {
    const response = await api.get(`/tracking/shipment/${bookingId}`);
    return response.data;
  },

  getTrackingHistory: async (bookingId: number) => {
    const response = await api.get(`/tracking/history/${bookingId}`);
    return response.data;
  },

  updateTrackingLocation: async (
    trackingId: number,
    locationData: {
      location: string;
      containerNo?: string;
    },
  ) => {
    const response = await api.put(`/tracking/${trackingId}`, locationData);
    return response.data;
  },

  trackShipment: async (bookingId: number) => {
    const response = await api.get(`/shipments/track/${bookingId}`);
    return response.data;
  },

  getAllShipments: async () => {
    const response = await api.get('/tracking/all');
    return response.data;
  },
};

// Ports API
export const portsAPI = {
  getAllPorts: async (): Promise<Port[]> => {
    const response = await api.get("/ports");
    return response.data;
  },

  getPortById: async (portId: number): Promise<Port> => {
    const response = await api.get(`/ports/${portId}`);
    return response.data;
  },

  createPort: async (portData: {
    portName: string;
    location: string;
    country: string;
    capacity?: number;
  }) => {
    const response = await api.post("/ports", portData);
    return response.data;
  },

  updatePort: async (
    portId: number,
    portData: {
      portName: string;
      location: string;
      country: string;
      capacity?: number;
    },
  ) => {
    const response = await api.put(`/ports/${portId}`, portData);
    return response.data;
  },

  deletePort: async (portId: number) => {
    const response = await api.delete(`/ports/${portId}`);
    return response.data;
  },
};

// Operations API
export const operationsAPI = {
  getPortNotices: async () => {
    const response = await api.get("/operations/notices");
    return response.data;
  },

  // Cargo Allocation API
  getUnallocatedBookings: async () => {
    const response = await api.get("/operations/unallocated-bookings");
    return response.data;
  },

  getCargoAllocations: async () => {
    const response = await api.get("/operations/cargo-allocations");
    return response.data;
  },

  saveCargoAllocation: async (allocationData: {
    Booking_ID: number;
    Container_ID: number;
    Ship_ID: number;
    Captain_ID: number;
    Departure_Date?: string | null;
    Estimated_Arrival?: string | null;
    Remarks?: string | null;
  }) => {
    const response = await api.post(
      "/operations/cargo-allocation",
      allocationData,
    );
    return response.data;
  },

  updateCargoAllocation: async (
    allocationId: number,
    allocationData: {
      Booking_ID: number;
      Container_ID: number;
      Ship_ID: number;
      Captain_ID: number;
      Departure_Date?: string | null;
      Estimated_Arrival?: string | null;
      Remarks?: string | null;
    },
  ) => {
    const response = await api.put(
      `/operations/cargo-allocation/${allocationId}`,
      allocationData,
    );
    return response.data;
  },

  deleteCargoAllocation: async (allocationId: number) => {
    const response = await api.delete(
      `/operations/cargo-allocation/${allocationId}`,
    );
    return response.data;
  },

  // Legacy cargo allocation (for backward compatibility)
  saveLegacyCargoAllocation: async (allocationData: {
    bookingId: number;
    containerType: string;
    containerCount: number;
    allocatedCapacity: number;
    notes?: string;
  }) => {
    const response = await api.post(
      "/operations/cargo-allocation-legacy",
      allocationData,
    );
    return response.data;
  },

  saveDispatchSchedule: async (scheduleData: {
    bookingId: number;
    loadingDate: string;
    loadingTime: string;
    unloadingDate: string;
    unloadingTime: string;
    vesselName?: string;
    notes?: string;
  }) => {
    const response = await api.post(
      "/operations/dispatch-schedule",
      scheduleData,
    );
    return response.data;
  },

  getOperationsStats: async () => {
    const response = await api.get("/operations/stats");
    return response.data;
  },
};

// Ships API
export const shipsAPI = {
  getShips: async () => {
    const response = await api.get("/ships");
    return response.data;
  },

  getAvailableShips: async (originPortId?: number, destPortId?: number) => {
    const params = new URLSearchParams();
    if (originPortId) params.append("originPortId", originPortId.toString());
    if (destPortId) params.append("destPortId", destPortId.toString());

    const response = await api.get(`/ships/available?${params.toString()}`);
    return response.data;
  },

  getContainers: async () => {
    const response = await api.get("/ships/containers");
    return response.data;
  },

  getAvailableContainers: async (containerType?: string) => {
    const params = containerType ? `?containerType=${containerType}` : "";
    const response = await api.get(`/ships/containers/available${params}`);
    return response.data;
  },

  getCaptains: async () => {
    const response = await api.get("/ships/captains");
    return response.data;
  },

  getAvailableCaptains: async () => {
    const response = await api.get("/ships/captains/available");
    return response.data;
  },

  createCargoAllocation: async (allocationData: {
    bookingId: number;
    containerId: number;
    shipId: number;
    captainId: number;
    departureDate?: string;
    estimatedArrival?: string;
    remarks?: string;
  }) => {
    const response = await api.post("/ships/cargo-allocation", allocationData);
    return response.data;
  },

  getCargoAllocations: async () => {
    const response = await api.get("/ships/cargo-allocations");
    return response.data;
  },

  getCargoAllocationByBooking: async (bookingId: number) => {
    const response = await api.get(`/ships/cargo-allocation/${bookingId}`);
    return response.data;
  },

  updateShipStatus: async (shipId: number, status: string) => {
    const response = await api.put(`/ships/${shipId}/status`, { status });
    return response.data;
  },
};

// Cargo API
export const cargoAPI = {
  allocate: async (allocationData: {
    Booking_ID: number;
    Container_ID: number;
    Ship_ID: number;
    Captain_ID: number;
    Departure_Date?: string | null;
    Estimated_Arrival?: string | null;
    Remarks?: string | null;
  }) => {
    try {
      console.log('🚀 Making cargo allocation request:', allocationData);
      const response = await api.post("/cargo/allocate", allocationData);
      console.log('✅ Cargo allocation successful:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Cargo allocation failed:', error.response?.data || error.message);
      throw error;
    }
  },

  getAllocations: async () => {
    const response = await api.get("/cargo/allocations");
    return response.data;
  },

  updateAllocation: async (
    allocationId: number,
    allocationData: {
      Booking_ID: number;
      Container_ID: number;
      Ship_ID: number;
      Captain_ID: number;
      Departure_Date?: string | null;
      Estimated_Arrival?: string | null;
      Remarks?: string | null;
    },
  ) => {
    const response = await api.put(
      `/cargo/allocate/${allocationId}`,
      allocationData,
    );
    return response.data;
  },

  deleteAllocation: async (allocationId: number) => {
    const response = await api.delete(`/cargo/allocate/${allocationId}`);
    return response.data;
  },

  getAllocatedShipBookings: async () => {
    const response = await api.get("/cargo/allocated");
    return response.data;
  },
};
