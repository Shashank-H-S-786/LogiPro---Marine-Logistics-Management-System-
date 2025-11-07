# Implementation Plan

- [ ] 1. Backend API Enhancement
  - Create new PUT endpoint for invoice updates with role-based validation
  - Add middleware to check Admin/Finance permissions for edit operations
  - Implement payment validation logic for Complete status requirements
  - _Requirements: 2.3, 3.1, 3.3_

- [ ] 1.1 Extend invoice controller with update endpoint
  - Add `updateInvoiceDetails` method to `server/controllers/invoiceController.js`
  - Implement validation for Total_Amount, Paid_Amount, and Status fields
  - Add Complete status validation that checks Paid_Amount >= Total_Amount
  - Return appropriate error responses for validation failures
  - _Requirements: 2.1, 2.3, 3.3_

- [ ] 1.2 Add role-based permission middleware
  - Create middleware function to check if user has Admin or Finance role
  - Apply middleware to the new PUT /api/invoices/:id endpoint
  - Return 403 error for unauthorized users (Customer role)
  - _Requirements: 1.1, 1.2_

- [ ] 1.3 Create new API route for invoice updates
  - Add PUT /api/invoices/:id route to `server/routes/invoices.js`
  - Connect route to updateInvoiceDetails controller method
  - Apply authentication and role-based middleware
  - _Requirements: 3.2_

- [ ] 1.4 Write backend API tests
  - Create unit tests for updateInvoiceDetails controller method
  - Test role-based access control middleware
  - Test payment validation scenarios for Complete status
  - _Requirements: 2.1, 2.3, 3.3_

- [ ] 2. Frontend Editable Components
  - Create reusable editable cell components for amounts and status
  - Implement edit state management for invoice table rows
  - Add role-based rendering logic to show/hide edit capabilities
  - _Requirements: 1.1, 1.3, 1.4_

- [ ] 2.1 Create editable cell components
  - Create `frontend/src/components/invoice/EditableCells.tsx` file
  - Implement EditableAmountCell component with numeric input and currency formatting
  - Implement EditableStatusCell component with dropdown for Pending/Partial/Complete
  - Add validation and error display for each cell type
  - _Requirements: 1.3, 1.4, 5.1_

- [ ] 2.2 Implement edit state management
  - Add edit state management to `frontend/src/pages/Invoices.tsx`
  - Create state for tracking which invoices are being edited
  - Implement functions to enter/exit edit mode for invoice rows
  - Add logic to track original vs current values for change detection
  - _Requirements: 1.1, 6.3_

- [ ] 2.3 Add role-based rendering logic
  - Modify invoice table columns to conditionally render editable vs read-only cells
  - Show editable components only for Admin and Finance users
  - Display read-only values for Customer users
  - _Requirements: 1.1, 1.2_

- [ ] 2.4 Create action buttons for save/cancel operations
  - Add Save and Cancel buttons to each editable invoice row
  - Implement save confirmation before submitting changes
  - Add Update button that appears after successful saves
  - _Requirements: 1.5, 6.1_

- [ ] 3. Validation and User Feedback
  - Implement payment validation modals and error handling
  - Add toast notifications for successful updates and errors
  - Create confirmation dialogs for save operations
  - _Requirements: 2.1, 2.4, 6.1, 6.2_

- [ ] 3.1 Create validation modal components
  - Create `frontend/src/components/invoice/InvoiceModals.tsx` file
  - Implement PaymentValidationModal for Complete status warnings
  - Add SaveConfirmationModal for confirming changes before submission
  - Display appropriate error messages for validation failures
  - _Requirements: 2.1, 6.1_

- [ ] 3.2 Add toast notification system
  - Implement success toast for "Invoice updated successfully" message
  - Add error toast for validation failures and API errors
  - Create warning toast for payment validation issues
  - _Requirements: 2.4_

- [ ] 3.3 Implement API integration for updates
  - Add updateInvoice method to `frontend/src/services/api.ts`
  - Connect editable components to API update calls
  - Handle API responses and error states appropriately
  - Refresh invoice data after successful updates
  - _Requirements: 3.2, 3.4_

- [ ] 4. Enhanced UI Features
  - Add real-time remaining amount calculations
  - Implement Pay button visibility logic for completed invoices
  - Add visual indicators for paid-in-full status
  - _Requirements: 4.1, 4.2, 4.3, 5.1, 5.2_

- [ ] 4.1 Implement real-time amount calculations
  - Add calculated Remaining_Amount field to Invoice interface in `frontend/src/types.ts`
  - Create utility function to calculate remaining amount as Total_Amount - Paid_Amount
  - Update calculations in real-time as user types in amount fields
  - Display remaining amount in invoice table
  - _Requirements: 5.1, 5.2_

- [ ] 4.2 Update Pay button visibility logic
  - Modify Pay button rendering to hide when Status is "Complete"
  - Add green "Paid in Full" badge for completed invoices
  - Update button visibility immediately when status changes to Complete
  - _Requirements: 4.1, 4.2, 4.3_

- [ ] 4.3 Add input field disabling for completed invoices
  - Disable Total_Amount and Paid_Amount inputs when Status is "Complete"
  - Add visual styling to indicate disabled state
  - Prevent editing of completed invoices
  - _Requirements: 5.3_

- [ ] 4.4 Write frontend component tests
  - Create unit tests for editable cell components
  - Test edit state management functionality
  - Test role-based rendering logic
  - Test real-time calculation updates
  - _Requirements: 1.1, 1.2, 5.1_

- [ ] 5. Integration and Database Compatibility
  - Ensure compatibility with existing database triggers
  - Test invoice update flow with trigger automation
  - Verify Payment_Date and Payment_Status updates work correctly
  - _Requirements: 3.1, 3.4_

- [ ] 5.1 Test database trigger integration
  - Verify that existing `trg_before_invoice_update` trigger continues to work
  - Test that `trg_after_invoice_update` trigger updates booking status correctly
  - Ensure Payment_Date is automatically set when status changes to Complete
  - _Requirements: 3.1_

- [ ] 5.2 Validate end-to-end update flow
  - Test complete invoice update flow from frontend to database
  - Verify that all validation rules work correctly in integrated environment
  - Test concurrent invoice updates to ensure no conflicts
  - _Requirements: 3.4_

- [ ] 5.3 Create integration tests
  - Write tests for complete invoice update workflow
  - Test role-based access control in integrated environment
  - Test database trigger functionality with new update endpoint
  - _Requirements: 3.1, 3.4_