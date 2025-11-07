const db = require('../config/db');

const getDashboardStats = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userId = req.user.id;
    const userType = req.user.userType;

    let stats = {};

    if (userType === 'customer') {
      // Try to use the custom function for customer bookings count, fallback to regular query
      let bookingCountResult;
      try {
        [bookingCountResult] = await db.execute(
          'SELECT GetCustomerBookingsCount(?) as total_bookings',
          [userId]
        );
      } catch (error) {
        // Fallback if function doesn't exist
        [bookingCountResult] = await db.execute(
          'SELECT COUNT(*) as total_bookings FROM booking WHERE Customer_ID = ?',
          [userId]
        );
      }

      const [bookingStats] = await db.execute(`
        SELECT 
          SUM(CASE WHEN Status = 'Delivered' THEN 1 ELSE 0 END) as delivered_bookings,
          SUM(CASE WHEN Status = 'Pending' THEN 1 ELSE 0 END) as pending_bookings,
          SUM(CASE WHEN Status = 'Shipped' THEN 1 ELSE 0 END) as shipped_bookings
        FROM booking 
        WHERE Customer_ID = ?
      `, [userId]);

      const [invoiceStats] = await db.execute(`
        SELECT 
          COUNT(*) as total_invoices,
          SUM(Amount) as total_amount,
          SUM(Paid_Amount) as paid_amount,
          SUM(CASE WHEN Payment_Status = 'Paid' THEN 1 ELSE 0 END) as paid_invoices,
          SUM(CASE WHEN Payment_Status = 'Partial' THEN 1 ELSE 0 END) as partial_invoices
        FROM invoice i
        JOIN booking b ON i.Booking_ID = b.Booking_ID
        WHERE b.Customer_ID = ?
      `, [userId]);

      stats = {
        bookings: {
          total_bookings: bookingCountResult[0].total_bookings,
          ...bookingStats[0]
        },
        invoices: invoiceStats[0]
      };
    } else {
      // Admin dashboard stats
      const [generalStats] = await db.execute(`
        SELECT 
          (SELECT COUNT(*) FROM booking) as total_bookings,
          (SELECT COUNT(*) FROM customer) as total_customers,
          (SELECT COUNT(*) FROM product WHERE Quantity > 0) as total_products_available,
          (SELECT COUNT(*) FROM product) as total_products,
          (SELECT COUNT(*) FROM port) as total_ports,
          (SELECT COUNT(*) FROM ship) as total_ships,
          (SELECT COUNT(*) FROM container WHERE Status = 'Available') as available_containers
      `);

      const [revenueStats] = await db.execute(`
        SELECT 
          SUM(Amount) as total_revenue,
          SUM(Paid_Amount) as collected_revenue,
          COUNT(*) as total_invoices,
          SUM(CASE WHEN Payment_Status = 'Paid' THEN 1 ELSE 0 END) as paid_invoices,
          SUM(CASE WHEN Payment_Status = 'Partial' THEN 1 ELSE 0 END) as partial_invoices
        FROM invoice
      `);

      const [bookingStatusStats] = await db.execute(`
        SELECT 
          Status,
          COUNT(*) as count
        FROM booking
        GROUP BY Status
      `);

      const [monthlyRevenue] = await db.execute(`
        SELECT 
          DATE_FORMAT(Payment_Date, '%Y-%m') as month,
          SUM(Paid_Amount) as revenue
        FROM invoice
        WHERE Payment_Status IN ('Paid', 'Partial') AND Payment_Date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
        GROUP BY DATE_FORMAT(Payment_Date, '%Y-%m')
        ORDER BY month
      `);

      // Get port utilization data
      const [portUtilization] = await db.execute(`
        SELECT 
          p.Port_ID,
          p.Port_Name,
          p.Capacity,
          p.Country,
          COUNT(DISTINCT CASE WHEN b.Origin_Port_ID = p.Port_ID OR b.Dest_Port_ID = p.Port_ID THEN b.Booking_ID END) as total_bookings,
          ROUND((COUNT(DISTINCT CASE WHEN b.Origin_Port_ID = p.Port_ID OR b.Dest_Port_ID = p.Port_ID THEN b.Booking_ID END) / p.Capacity) * 100, 2) as utilization_percentage
        FROM port p
        LEFT JOIN booking b ON (p.Port_ID = b.Origin_Port_ID OR p.Port_ID = b.Dest_Port_ID)
        WHERE b.Status IN ('Confirmed', 'Cargo Allocated', 'Shipped') OR b.Status IS NULL
        GROUP BY p.Port_ID, p.Port_Name, p.Capacity, p.Country
        ORDER BY utilization_percentage DESC
      `);

      stats = {
        general: generalStats[0],
        revenue: revenueStats[0],
        bookingStatus: bookingStatusStats,
        monthlyRevenue: monthlyRevenue,
        portUtilization: portUtilization
      };

      // Role-specific additional stats


      if (userRole === 'Port Authority') {
        // Port Authority specific dashboard data
        try {
          // Port utilization and operations data
          const [portStats] = await db.execute(`
            SELECT 
              p.Port_ID,
              p.Port_Name,
              p.Capacity,
              p.Country,
              COUNT(DISTINCT CASE WHEN b.Status IN ('Pending', 'Shipped') THEN b.Booking_ID END) as active_shipments,
              COUNT(DISTINCT CASE WHEN b.Status = 'Shipped' AND b.Origin_Port_ID = p.Port_ID THEN b.Booking_ID END) as docked_vessels
            FROM port p
            LEFT JOIN booking b ON (p.Port_ID = b.Origin_Port_ID OR p.Port_ID = b.Dest_Port_ID)
            GROUP BY p.Port_ID, p.Port_Name, p.Capacity, p.Country
          `);
          
          // Weather summary for all ports
          const [weatherSummary] = await db.execute(`
            SELECT 
              p.Port_Name,
              w.Sea_Condition,
              w.Temperature,
              w.Date_Time
            FROM weather w
            JOIN port p ON w.Port_ID = p.Port_ID
            WHERE w.Date_Time >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
            ORDER BY w.Date_Time DESC
          `);

          // Port activity summary
          const [activitySummary] = await db.execute(`
            SELECT 
              COUNT(DISTINCT CASE WHEN Status IN ('Pending', 'Shipped') THEN Booking_ID END) as total_active_shipments,
              COUNT(DISTINCT CASE WHEN Status = 'Shipped' THEN Booking_ID END) as total_docked_vessels,
              COUNT(DISTINCT Origin_Port_ID) as active_ports
            FROM booking
            WHERE Status IN ('Pending', 'Shipped', 'Delivered')
          `);

          stats = {
            general: generalStats[0],
            ports: portStats,
            weather: weatherSummary,
            portActivity: activitySummary[0]
          };
        } catch (error) {
          console.error('Port Authority dashboard error:', error);
          // Fallback to basic port data
          const [portStats] = await db.execute(`
            SELECT 
              p.Port_ID,
              p.Port_Name,
              p.Capacity,
              p.Country,
              COUNT(b.Booking_ID) as bookings_count
            FROM port p
            LEFT JOIN booking b ON (p.Port_ID = b.Origin_Port_ID OR p.Port_ID = b.Dest_Port_ID)
            GROUP BY p.Port_ID, p.Port_Name, p.Capacity, p.Country
          `);
          stats.ports = portStats;
        }
      }
    }

    res.json(stats);
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getRecentActivity = async (req, res) => {
  try {
    const userType = req.user.userType;
    const userRole = req.user.role;
    const userId = req.user.id;

    let query;
    let params = [];

    if (userType === 'customer') {
      query = `
        SELECT 
          'booking' as type,
          b.Booking_ID as id,
          CONCAT('Booking #', b.Booking_ID, ' - ', b.Status) as description,
          b.Booking_Date as date
        FROM booking b
        WHERE b.Customer_ID = ?
        UNION ALL
        SELECT 
          'invoice' as type,
          i.Invoice_ID as id,
          CONCAT('Invoice #', i.Invoice_ID, ' - ', i.Payment_Status) as description,
          COALESCE(i.Payment_Date, b.Booking_Date) as date
        FROM invoice i
        JOIN booking b ON i.Booking_ID = b.Booking_ID
        WHERE b.Customer_ID = ?
        ORDER BY date DESC
        LIMIT 10
      `;
      params = [userId, userId];
    } else if (userRole === 'Port Authority') {
      // Port Authority sees port-related activities only
      query = `
        SELECT 
          'booking' as type,
          b.Booking_ID as id,
          CONCAT('Shipment #', b.Booking_ID, ' - ', b.Status, ' (', op.Port_Name, ' → ', dp.Port_Name, ')') as description,
          b.Booking_Date as date
        FROM booking b
        JOIN port op ON b.Origin_Port_ID = op.Port_ID
        JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
        WHERE b.Status IN ('Pending', 'Shipped', 'Delivered')
        UNION ALL
        SELECT 
          'weather' as type,
          w.Port_ID as id,
          CONCAT('Weather updated for ', p.Port_Name, ' - ', w.Sea_Condition, ', ', w.Temperature, '°C') as description,
          w.Date_Time as date
        FROM weather w
        JOIN port p ON w.Port_ID = p.Port_ID
        WHERE w.Date_Time >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        ORDER BY date DESC
        LIMIT 10
      `;
    } else {
      query = `
        SELECT 
          'booking' as type,
          b.Booking_ID as id,
          CONCAT('New booking from ', c.First_Name, ' ', c.Last_Name) as description,
          b.Booking_Date as date
        FROM booking b
        JOIN customer c ON b.Customer_ID = c.Customer_ID
        UNION ALL
        SELECT 
          'payment' as type,
          i.Invoice_ID as id,
          CONCAT('Payment received for Invoice #', i.Invoice_ID) as description,
          i.Payment_Date as date
        FROM invoice i
        WHERE i.Payment_Status = 'Paid' AND i.Payment_Date IS NOT NULL
        ORDER BY date DESC
        LIMIT 10
      `;
    }

    const [activities] = await db.execute(query, params);
    res.json(activities);
  } catch (error) {
    console.error('Get recent activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getDashboardStats,
  getRecentActivity
};