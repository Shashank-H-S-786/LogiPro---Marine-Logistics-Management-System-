# Requirements Document

## Introduction

This specification addresses the issue where the "Total Amount" column in the Pending Cargo Allocations table displays "N/A" instead of the calculated monetary value. The system needs to properly calculate and display the total amount for each pending cargo booking using the formula: Total Amount = Quantity × Unit Price.

## Glossary

- **Pending Cargo Allocations Table**: A React component that displays a list of cargo bookings awaiting allocation
- **Total Amount**: The calculated monetary value for a booking (Quantity × Unit Price)
- **LogiPro System**: The main cargo management application built with React + TypeScript frontend and Node.js backend
- **Booking Object**: A data structure containing booking details including Booking_ID, Customer_Name, Product_Name, Quantity, Unit_Price, and Status
- **Frontend**: The React + TypeScript client application
- **Backend**: The Node.js server that provides booking and product data via API endpoints

## Requirements

### Requirement 1

**User Story:** As a logistics coordinator, I want to see the correct total amount for each pending cargo booking, so that I can make informed allocation decisions based on booking values.

#### Acceptance Criteria

1. WHEN the Pending Cargo Allocations table is displayed, THE LogiPro System SHALL show the calculated total amount for each booking
2. WHERE a booking has both Quantity and Unit_Price available, THE LogiPro System SHALL calculate the total amount using the formula: Total Amount = Quantity × Unit_Price
3. THE LogiPro System SHALL display the total amount in Indian Rupee format as "₹<value>.00"
4. THE LogiPro System SHALL never display "N/A" in the Total Amount column
5. IF the Total_Amount field already exists in the booking response, THEN THE LogiPro System SHALL display that value directly

### Requirement 2

**User Story:** As a logistics coordinator, I want the system to handle missing price data gracefully, so that I can still view booking information even when some data is incomplete.

#### Acceptance Criteria

1. IF Unit_Price is not available in the booking object, THEN THE LogiPro System SHALL fetch the price from the product table
2. IF both Unit_Price and product price are unavailable, THEN THE LogiPro System SHALL display "₹0.00" instead of "N/A"
3. WHEN fetching product price data, THE LogiPro System SHALL handle API errors gracefully without breaking the table display
4. THE LogiPro System SHALL maintain table performance by minimizing unnecessary API calls for price data

### Requirement 3

**User Story:** As a system administrator, I want the amount calculation logic to be consistent across the application, so that users see uniform pricing information throughout the system.

#### Acceptance Criteria

1. THE LogiPro System SHALL use consistent currency formatting across all amount displays
2. THE LogiPro System SHALL round calculated amounts to two decimal places
3. THE LogiPro System SHALL handle edge cases such as zero quantities or negative values appropriately
4. THE LogiPro System SHALL maintain calculation accuracy for large monetary values