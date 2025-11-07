export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  userType: "admin" | "customer";
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  dateCreated: string;
}

export interface Booking {
  Booking_ID: number;
  Status: string;
  Booking_Date: string;
  Expected_Delivery?: string;
  Quantity: number;
  Product_Name: string;
  Product_Type: string;
  PricePerItem: number;
  Origin_Port_ID: number;
  Dest_Port_ID: number;
  Origin_Port: string;
  Dest_Port: string;
  Amount?: number;
  Payment_Status?: string;
  Customer_Name?: string;
  Customer_Email?: string;
  Notes?: string;
}

export interface Invoice {
  Invoice_ID: number;
  Amount: number;
  Paid_Amount: number;
  Payment_Status: string;
  Payment_Date?: string;
  Booking_ID: number;
  Booking_Date: string;
  Product_Name: string;
  Origin_Port: string;
  Dest_Port: string;
  Customer_Name?: string;
  Customer_Email?: string;
  Quantity?: number;
  Product_Type?: string;
  PricePerItem?: number;
  Customer_Phone?: string;
  Customer_Address?: string;
}

export interface EditableInvoice extends Invoice {
  isEditing?: boolean;
  editAmount?: number;
  editPaidAmount?: number;
  editStatus?: "Pending" | "Partial" | "Paid";
}

export interface Product {
  Product_ID: number;
  Product_Name: string;
  Product_Type: string;
  Quantity: number;
  PricePerItem: number;
  Supplier_Name?: string;
}

export interface Port {
  Port_ID: number;
  Port_Name: string;
  Capacity: number;
  Country: string;
  Location: string;
}

export interface DashboardStats {
  general?: {
    total_bookings: number;
    total_customers: number;
    total_products: number;
    total_products_available: number;
    total_ports: number;
    total_ships: number;
    available_containers: number;
  };
  revenue?: {
    total_revenue: number;
    collected_revenue: number;
    total_invoices: number;
    paid_invoices: number;
    partial_invoices?: number;
  };
  bookings?: {
    total_bookings: number;
    delivered_bookings: number;
    pending_bookings: number;
    shipped_bookings: number;
  };
  invoices?: {
    total_invoices: number;
    total_amount: number;
    paid_amount: number;
    paid_invoices: number;
    partial_invoices?: number;
  };
  bookingStatus?: Array<{
    Status: string;
    count: number;
  }>;
  monthlyRevenue?: Array<{
    month: string;
    revenue: number;
  }>;

  ports?: Array<{
    Port_ID?: number;
    Port_Name: string;
    bookings_count?: number;
    Capacity: number;
    origin_utilization?: number;
    total_utilization?: number;
  }>;
  portUtilization?: Array<{
    Port_ID: number;
    Port_Name: string;
    Capacity: number;
    Country: string;
    total_bookings: number;
    utilization_percentage: number;
  }>;
}

export interface Activity {
  type: string;
  id: number;
  description: string;
  date: string;
}
export interface WeatherRecord {
  Port_ID: number;
  Port_Name: string;
  Date_Time: string;
  Sea_Condition: string;
  Temperature: number;
  Wind_Speed?: number;
  Visibility?: string;
}

export interface TrackingRecord {
  Tracking_ID: number;
  Location: string;
  Container_No: string;
  Booking_Date: string;
  Booking_Status: string;
}

export interface ShipmentStatus {
  Booking_ID: number;
  Status: string;
  Booking_Date: string;
  Quantity: number;
  Customer_Name: string;
  Product_Name: string;
  Origin_Port: string;
  Dest_Port: string;
  Payment_Status: string;
  Amount: number;
  Paid_Amount: number;
  Latest_Location?: string;
}

export interface TrackingDetails {
  Booking_ID: number;
  Customer_Name: string;
  Product_Name: string;
  Origin_Port: string;
  Dest_Port: string;
  Ship_Name?: string;
  Container_No?: string;
  Departure_Date?: string;
  Estimated_Arrival?: string;
  Current_Status: string;
}

export interface ShipmentTrackingData {
  Booking_ID: number;
  Customer_Name: string;
  Product_Name: string;
  Origin_Port: string;
  Dest_Port: string;
  Ship_Name?: string;
  Container_No?: string;
  Departure_Date?: string;
  Estimated_Arrival?: string;
  Current_Status: string;
  Booking_Date: string;
}

export interface CargoAllocation {
  Allocation_ID: number;
  Booking_ID: number;
  Container_No: string;
  Ship_Name: string;
  Captain_Name: string;
  Departure_Date?: string;
  Estimated_Arrival?: string;
  Remarks?: string;
  Created_At: string;
  Updated_At?: string;
  // Joined data from booking
  Booking_Status?: string;
  Customer_Name?: string;
  Product_Name?: string;
  Origin_Port?: string;
  Dest_Port?: string;
}

export interface UnallocatedBooking {
  Booking_ID: number;
  Status: string;
  Booking_Date: string;
  Quantity: number;
  Amount?: number | null;
  Customer_Name: string;
  Product_Name: string;
  Origin_Port: string;
  Dest_Port: string;
}

export interface DispatchSchedule {
  Booking_ID: number;
  Loading_Date: string;
  Loading_Time: string;
  Unloading_Date: string;
  Unloading_Time: string;
  Vessel_Name?: string;
  Notes?: string;
}

export interface PortAuthorityNotice {
  Notice_ID: number;
  Title: string;
  Description: string;
  Priority: "Low" | "Medium" | "High";
  Status: "Active" | "Resolved";
  Created_Date: string;
  Port_Name?: string;
}

// New logistics entities
export interface Ship {
  Ship_ID: number;
  Ship_Name: string;
  Port_ID: number;
  Capacity: number;
  Current_Status: "Docked" | "Sailing" | "Maintenance" | "Reserved";
  Created_At: string;
  Port_Name?: string;
}

export interface Container {
  Container_ID: number;
  Container_No: string;
  Type: "Standard" | "Refrigerated" | "Tank" | "Open-Top" | "Flat-Rack";
  Capacity_Tons: number;
  Status: "Available" | "In Use" | "Under Maintenance";
  Current_Ship_ID?: number;
  Created_At: string;
  Ship_Name?: string;
}

export interface Captain {
  Captain_ID: number;
  Captain_Name: string;
  License_Number: string;
  Experience_Years: number;
  Assigned_Ship_ID?: number;
  Contact_Number: string;
  Created_At: string;
  Ship_Name?: string;
}

export interface CargoAllocationData {
  Allocation_ID: number;
  Booking_ID: number;
  Container_ID: number;
  Ship_ID: number;
  Captain_ID: number;
  Departure_Date?: string;
  Estimated_Arrival?: string;
  Remarks?: string;
  Created_At: string;
  // Joined data
  Ship_Name?: string;
  Container_No?: string;
  Captain_Name?: string;
  Container_Type?: string;
}

export interface AllocatedShipBooking {
  Allocation_ID: number;
  Booking_ID: number;
  Container_No: string;
  Ship_Name: string;
  Captain_Name: string;
  Departure_Date?: string;
  Estimated_Arrival?: string;
  Remarks?: string;
  Created_At: string;
  Booking_Status: string;
  Quantity: number;
  Amount: string;
  Customer_Name: string;
  Customer_Email?: string;
  Product_Name: string;
  Product_Type?: string;
  Origin_Port: string;
  Dest_Port: string;
  Ship_Status?: string;
  Ship_Capacity?: number;
  Container_Status?: string;
  Container_Type?: string;
  Capacity_Tons?: string;
}

export interface Supplier {
  Supplier_ID: number;
  Company_Name: string;
  Contact_Person: string;
  Email: string;
  Phone: string;
}
