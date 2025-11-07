# Design Document

## Overview

The Editable Invoice Management Table feature transforms the existing read-only invoice display into an interactive data management interface. The design leverages the current React/TypeScript frontend with Express.js backend architecture, extending the existing invoice API and UI components to support inline editing with role-based access controls and comprehensive validation.

## Architecture

### System Components

The feature integrates with the existing LogiPro system architecture:

- **Frontend**: React 18 with TypeScript, Tailwind CSS, and Vite
- **Backend**: Express.js with MySQL2 database driver
- **Database**: MySQL with existing triggers and stored procedures
- **Authentication**: JWT-based with role-based access control

### Component Interaction Flow

```mermaid
graph TD
    A[Invoice Table UI] --> B[Edit State Management]
    B --> C[Validation Layer]
    C --> D[API Service Layer]
    D --> E[Backend Controller]
    E --> F[Database with Triggers]
    F --> G[Response Processing]
    G --> A
    
    H[Role Check Middleware] --> B
    I[Toast Notifications] --> A
```

## Components and Interfaces

### Frontend Components

#### 1. Enhanced Invoice Table Component
**Location**: `frontend/src/pages/Invoices.tsx`

**Key Modifications**:
- Convert static display cells to conditional edit/view components
- Add inline editing state management for each row
- Implement role-based rendering logic
- Add save/cancel action buttons per row

**New Props Interface**:
```typescript
interface EditableInvoiceTableProps {
  invoices: Invoice[];
  userRole: string;
  onInvoiceUpdate: (invoiceId: number, updates: InvoiceUpdateData) => Promise<void>;
  onStatusChange: (invoiceId: number, status: string) => Promise<void>;
}
```

#### 2. Editable Cell Components
**Location**: `frontend/src/components/invoice/EditableCells.tsx`

**Components**:
- `EditableAmountCell`: Numeric input with currency formatting
- `EditableStatusCell`: Dropdown with validation logic
- `EditableActionsCell`: Save/Cancel/Update buttons

#### 3. Validation and Confirmation Modals
**Location**: `frontend/src/components/invoice/InvoiceModals.tsx`

**Components**:
- `PaymentValidationModal`: Warns when marking Complete with insufficient payment
- `SaveConfirmationModal`: Confirms changes before submission
- `SuccessToast`: Shows update success messages

### Backend API Extensions

#### 1. Enhanced Invoice Controller
**Location**: `server/controllers/invoiceController.js`

**New Method**: `updateInvoiceDetails`
```javascript
const updateInvoiceDetails = async (req, res) => {
  // Validate user permissions
  // Validate Complete status payment requirements
  // Update invoice with database trigger integration
  // Return updated invoice data
}
```

#### 2. New API Endpoint
**Route**: `PUT /api/invoices/:id`
**Purpose**: Update invoice Total_Amount, Paid_Amount, and Status

**Request Body**:
```json
{
  "Total_Amount": 15000,
  "Paid_Amount": 14900,
  "Status": "Partial"
}
```

**Response Validation**:
- Status 400 if Complete status with insufficient payment
- Status 403 if user lacks edit permissions
- Status 200 with updated invoice data on success

### Database Integration

#### Existing Trigger Preservation
The design maintains compatibility with existing database triggers:
- `trg_before_invoice_update`: Handles Payment_Date updates
- `trg_after_invoice_update`: Updates booking status on payment completion

#### New Validation Logic
```sql
-- Backend validation before trigger execution
IF (NEW.Payment_Status = 'Complete' AND NEW.Paid_Amount < NEW.Total_Amount) THEN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot mark complete — payment not fully made';
END IF;
```

## Data Models

### Enhanced Invoice Interface
```typescript
interface Invoice {
  Invoice_ID: number;
  Amount: number;           // Total_Amount (editable)
  Paid_Amount: number;      // Paid_Amount (editable)
  Payment_Status: string;   // Status (editable dropdown)
  Payment_Date?: string;
  Booking_ID: number;
  Booking_Date: string;
  Product_Name: string;
  Origin_Port: string;
  Dest_Port: string;
  Customer_Name?: string;
  Customer_Email?: string;
  // Additional fields for UI calculations
  Remaining_Amount?: number; // Calculated: Amount - Paid_Amount
  Is_Editable?: boolean;     // Based on user role
  Is_Complete?: boolean;     // Payment_Status === 'Complete'
}
```

### Edit State Management
```typescript
interface InvoiceEditState {
  [invoiceId: number]: {
    isEditing: boolean;
    originalValues: Partial<Invoice>;
    currentValues: Partial<Invoice>;
    hasChanges: boolean;
    validationErrors: string[];
  }
}
```

### API Request/Response Models
```typescript
interface InvoiceUpdateRequest {
  Total_Amount: number;
  Paid_Amount: number;
  Status: 'Pending' | 'Partial' | 'Complete';
}

interface InvoiceUpdateResponse {
  success: boolean;
  message: string;
  invoice?: Invoice;
  errors?: string[];
}
```

## Error Handling

### Frontend Error Management
1. **Validation Errors**: Display inline field-level errors
2. **API Errors**: Show toast notifications with specific error messages
3. **Network Errors**: Retry mechanism with user notification
4. **Permission Errors**: Graceful fallback to read-only mode

### Backend Error Responses
```javascript
// Payment validation error
{
  status: 400,
  message: "Cannot mark complete — customer hasn't paid full amount.",
  field: "Status"
}

// Permission error
{
  status: 403,
  message: "Insufficient permissions to edit invoices."
}

// Database constraint error
{
  status: 422,
  message: "Invalid payment amount. Must be positive number.",
  field: "Paid_Amount"
}
```

### Database Error Integration
- Preserve existing trigger error messages
- Map SQL constraint violations to user-friendly messages
- Maintain transaction integrity during updates

## Testing Strategy

### Unit Testing Focus
1. **Component Testing**: Editable cell components with different user roles
2. **Validation Logic**: Payment status validation rules
3. **API Integration**: Invoice update endpoint with various scenarios
4. **State Management**: Edit state transitions and data persistence

### Integration Testing Scenarios
1. **Role-Based Access**: Admin/Finance vs Customer permissions
2. **Database Triggers**: Ensure existing automation continues working
3. **Concurrent Edits**: Handle multiple users editing different invoices
4. **Payment Validation**: Complete status with insufficient/sufficient payment

### End-to-End Testing Flows
1. **Admin Edit Flow**: Login as Admin → Edit invoice → Save → Verify database update
2. **Validation Flow**: Attempt Complete status with low payment → See error → Correct payment → Success
3. **Customer View Flow**: Login as Customer → Verify read-only display → Attempt edit → Blocked
4. **Payment Integration**: Edit Paid_Amount → Verify trigger updates Payment_Date and Status

### Performance Testing
1. **Large Dataset**: Test table performance with 1000+ invoices
2. **Real-time Calculations**: Verify remaining amount calculations don't impact performance
3. **API Response Times**: Ensure update operations complete within 2 seconds
4. **Database Load**: Test concurrent invoice updates without deadlocks

## Security Considerations

### Authentication and Authorization
- JWT token validation for all edit operations
- Role-based middleware to restrict edit access to Admin/Finance users
- Customer users limited to read-only access with Pay button functionality

### Data Validation
- Server-side validation of all numeric inputs
- SQL injection prevention through parameterized queries
- Input sanitization for all user-provided data

### Audit Trail
- Leverage existing database triggers for automatic audit logging
- Log all invoice update attempts with user identification
- Maintain data integrity through transaction-based updates

## Implementation Phases

### Phase 1: Backend API Enhancement
- Extend invoice controller with update endpoint
- Add role-based permission middleware
- Implement validation logic for Complete status

### Phase 2: Frontend Component Development
- Create editable cell components
- Implement edit state management
- Add validation and confirmation modals

### Phase 3: Integration and Testing
- Connect frontend to new API endpoint
- Integrate with existing authentication system
- Comprehensive testing of all user roles and scenarios

### Phase 4: UI/UX Polish
- Add real-time remaining amount calculations
- Implement toast notifications and success feedback
- Optimize table performance for large datasets