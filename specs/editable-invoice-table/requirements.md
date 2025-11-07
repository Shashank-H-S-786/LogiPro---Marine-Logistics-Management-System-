# Requirements Document

## Introduction

The Editable Invoice Management Table feature transforms the current read-only invoice display into an interactive table that allows authorized users to edit invoice amounts, payment status, and other key fields directly within the interface. This feature enables efficient invoice management while maintaining data integrity through role-based access controls and validation rules.

## Glossary

- **Invoice_Management_System**: The web application that manages customer invoices and payments
- **Admin_User**: A user with administrative privileges who can edit all invoice fields
- **Finance_User**: A user with finance role privileges who can edit invoice amounts and status
- **Customer_User**: A user with customer role who has read-only access to invoices

- **Invoice_Status**: The current state of an invoice (Pending, Partial, Complete)
- **Total_Amount**: The full amount due for an invoice
- **Paid_Amount**: The amount that has been paid toward an invoice
- **Payment_Validation**: The process of ensuring paid amount meets requirements before status changes
- **Database_Trigger**: Existing database automation that updates Payment_Status and Payment_Date

## Requirements

### Requirement 1

**User Story:** As an Admin or Finance user, I want to edit invoice amounts and status directly in the table, so that I can efficiently manage invoice data without navigating to separate forms.

#### Acceptance Criteria

1. WHEN an Admin_User or Finance_User views the invoice table, THE Invoice_Management_System SHALL display editable input fields for Total_Amount, Paid_Amount, and Status
2. WHEN a Customer_User views the invoice table, THE Invoice_Management_System SHALL display read-only values for all invoice fields
3. THE Invoice_Management_System SHALL provide a dropdown input for Status with options "Pending", "Partial", and "Complete"
4. THE Invoice_Management_System SHALL provide numeric input fields for Total_Amount and Paid_Amount
5. THE Invoice_Management_System SHALL display Save and Update action buttons for each editable invoice row

### Requirement 2

**User Story:** As a Finance user, I want the system to prevent marking invoices as Complete when payment is insufficient, so that invoice status accurately reflects payment state.

#### Acceptance Criteria

1. WHEN a user selects "Complete" status AND Paid_Amount is less than Total_Amount, THE Invoice_Management_System SHALL display a validation popup stating "Paid full amount required before marking as Complete"
2. WHEN a user selects "Complete" status AND Paid_Amount is greater than or equal to Total_Amount, THE Invoice_Management_System SHALL allow the status change
3. IF an invoice status is set to "Complete" AND Paid_Amount is less than Total_Amount, THEN THE Invoice_Management_System SHALL prevent the status update and maintain the current status
4. WHEN an invoice status change is successful, THE Invoice_Management_System SHALL display a success message "Invoice updated successfully"

### Requirement 3

**User Story:** As a system administrator, I want invoice updates to integrate with existing database triggers, so that automated payment processing continues to function correctly.

#### Acceptance Criteria

1. WHEN an invoice Paid_Amount is updated, THE Invoice_Management_System SHALL preserve existing database trigger functionality for Payment_Status and Payment_Date updates
2. THE Invoice_Management_System SHALL send PUT requests to the /api/invoices/:id endpoint with Total_Amount, Paid_Amount, and Status fields
3. WHEN the backend receives an invoice update request, THE Invoice_Management_System SHALL validate that Complete status requires Paid_Amount greater than or equal to Total_Amount
4. IF backend validation fails for Complete status, THEN THE Invoice_Management_System SHALL return a 400 status with message "Cannot mark complete — payment not fully made"

### Requirement 4

**User Story:** As a customer, I want the Pay button to be disabled for completed invoices, so that I don't attempt unnecessary payments.

#### Acceptance Criteria

1. WHEN an invoice Status is "Complete", THE Invoice_Management_System SHALL hide or disable the Pay button for that invoice
2. WHEN an invoice Status is "Complete", THE Invoice_Management_System SHALL display a green "Paid in Full" badge
3. WHEN an invoice Status is "Pending" or "Partial", THE Invoice_Management_System SHALL display an active Pay button
4. THE Invoice_Management_System SHALL update Pay button visibility immediately when Status changes to Complete

### Requirement 5

**User Story:** As a Finance user, I want to see real-time remaining balance calculations, so that I can quickly assess payment status without manual calculations.

#### Acceptance Criteria

1. WHEN Total_Amount or Paid_Amount values change, THE Invoice_Management_System SHALL automatically calculate and display the remaining amount as Total_Amount minus Paid_Amount
2. THE Invoice_Management_System SHALL update the remaining amount calculation in real-time as users type in the input fields
3. WHEN an invoice Status is "Complete", THE Invoice_Management_System SHALL disable Total_Amount and Paid_Amount input fields
4. THE Invoice_Management_System SHALL display invoice table columns for Invoice ID, Customer Name and Email, Product with route info, Total Amount, Paid Amount, Status, Date, and Actions

### Requirement 6

**User Story:** As a Finance user, I want confirmation before saving invoice changes, so that I can prevent accidental modifications to critical financial data.

#### Acceptance Criteria

1. WHEN a user clicks Save or Update for an invoice, THE Invoice_Management_System SHALL display a confirmation modal before processing the changes
2. WHEN a user confirms the save action, THE Invoice_Management_System SHALL submit the invoice updates to the backend API
3. WHEN a user cancels the save action, THE Invoice_Management_System SHALL revert any unsaved changes to their original values
4. THE Invoice_Management_System SHALL validate all required fields before allowing the save confirmation modal to appear