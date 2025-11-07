import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import Card from "../components/ui/Card";
import Table from "../components/ui/Table";
import Button from "../components/ui/Button";
import Spinner from "../components/ui/Spinner";
import PaymentModal from "../components/PaymentModal";
import EditableInvoiceCell from "../components/EditableInvoiceCell";
import EditableStatusDropdown from "../components/EditableStatusDropdown";
import { invoiceAPI } from "../services/api";
import { Invoice } from "../types";
import { formatCurrency } from "../utils/currency";
import {
  FileText,
  DollarSign,
  Calendar,
  CreditCard,
  Eye,
  Download,
  X,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

const Invoices: React.FC = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentModal, setPaymentModal] = useState<{
    isOpen: boolean;
    invoice: Invoice | null;
  }>({
    isOpen: false,
    invoice: null,
  });

  const [invoiceDetailsModal, setInvoiceDetailsModal] = useState<{
    isOpen: boolean;
    invoice: Invoice | null;
    loading?: boolean;
  }>({
    isOpen: false,
    invoice: null,
    loading: false,
  });

  // Restrict access for Port Authority
  if (user?.role === "Port Authority") {
    return (
      <div className="flex flex-col justify-center items-center h-64 space-y-4">
        <div className="text-red-500 text-center">
          <FileText className="h-12 w-12 mx-auto mb-4" />
          <p className="text-lg font-medium">Access Restricted</p>
          <p className="text-sm">
            Port Authority does not have access to financial data including
            invoices and payments.
          </p>
        </div>
      </div>
    );
  }

  // Read-only mode for Operations Manager
  const isReadOnlyUser = user?.role === "Operations Manager";

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const data = await invoiceAPI.getInvoices();
      setInvoices(data);
    } catch (error) {
      console.error("Error fetching invoices:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = (invoice: Invoice) => {
    setPaymentModal({ isOpen: true, invoice });
  };

  const handleViewInvoiceDetails = async (invoice: Invoice) => {
    try {
      // Show loading state
      setInvoiceDetailsModal({ isOpen: true, invoice: null, loading: true });

      // Fetch detailed invoice data with all joined information
      const detailedInvoice = await invoiceAPI.getInvoiceById(
        invoice.Invoice_ID,
      );
      setInvoiceDetailsModal({
        isOpen: true,
        invoice: detailedInvoice,
        loading: false,
      });
    } catch (error) {
      console.error("Error fetching invoice details:", error);
      toast.error("Failed to load invoice details");
      setInvoiceDetailsModal({ isOpen: false, invoice: null, loading: false });
    }
  };

  const handleDownloadInvoice = (invoiceId: number) => {
    window.open(`/api/invoices/download/${invoiceId}`, "_blank");
  };

  const handlePaymentConfirm = async (paymentAmount: number) => {
    if (paymentModal.invoice) {
      try {
        await invoiceAPI.updatePaymentStatus(
          paymentModal.invoice.Invoice_ID,
          paymentAmount,
        );
        await fetchInvoices(); // Refresh the list
        toast.success("Payment processed successfully");
      } catch (error) {
        console.error("Error updating payment status:", error);
        toast.error("Failed to process payment");
      }
    }
    setPaymentModal({ isOpen: false, invoice: null });
  };

  const handleUpdateInvoice = async (
    invoiceId: number,
    field: "Amount" | "Paid_Amount" | "Payment_Status",
    value: number | string,
  ) => {
    const invoice = invoices.find((inv) => inv.Invoice_ID === invoiceId);
    if (!invoice) return;

    const updatedData = {
      Amount: invoice.Amount,
      Paid_Amount: invoice.Paid_Amount,
      Payment_Status: invoice.Payment_Status,
      [field]: value,
    };

    // Validate Complete status
    if (
      updatedData.Payment_Status === "Complete" &&
      updatedData.Paid_Amount < updatedData.Amount
    ) {
      toast.error("Cannot mark as complete — customer hasn't paid full amount");
      throw new Error("Payment validation failed");
    }

    try {
      await invoiceAPI.updateInvoice(invoiceId, updatedData);
      await fetchInvoices(); // Refresh the list
      toast.success("Invoice updated successfully");
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || "Failed to update invoice";
      toast.error(errorMessage);
      throw error;
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch ((status || "").toLowerCase()) {
      case "paid":
        return "bg-green-100 text-green-800";
      case "partial":
        return "bg-blue-100 text-blue-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "overdue":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const columns = [
    {
      key: "Invoice_ID",
      header: "Invoice ID",
      render: (value: number) => `#${value}`,
    },
    ...(user?.userType !== "customer"
      ? [
          {
            key: "Customer_Name",
            header: "Customer",
            render: (value: string, row: Invoice) => (
              <div>
                <div className="font-medium">{value}</div>
                <div className="text-sm text-gray-500">
                  {row.Customer_Email}
                </div>
              </div>
            ),
          },
        ]
      : []),
    {
      key: "Product_Name",
      header: "Product",
      render: (value: string, row: Invoice) => (
        <div>
          <div className="font-medium">{value}</div>
          <div className="text-sm text-gray-500">
            {row.Origin_Port} → {row.Dest_Port}
          </div>
        </div>
      ),
    },
    {
      key: "Amount",
      header: "Total Amount",
      render: (value: number, row: Invoice) => {
        const canEdit =
          (user?.role === "admin" || user?.role === "finance") &&
          !isReadOnlyUser;

        return (
          <div className="flex items-center">
            <DollarSign className="h-4 w-4 text-gray-400 mr-1" />
            {canEdit ? (
              <EditableInvoiceCell
                value={value}
                onSave={(newValue) =>
                  handleUpdateInvoice(row.Invoice_ID, "Amount", newValue)
                }
                type="currency"
                disabled={!canEdit}
              />
            ) : (
              <span className="font-medium">{formatCurrency(value)}</span>
            )}
          </div>
        );
      },
    },
    {
      key: "Paid_Amount",
      header: "Paid Amount",
      render: (_value: number, row: Invoice) => {
        const canEdit =
          (user?.role === "admin" || user?.role === "finance") &&
          !isReadOnlyUser;
        const paidAmount = Number(row.Paid_Amount) || 0;
        const totalAmount = Number(row.Amount) || 0;
        const remaining = totalAmount - paidAmount;

        return (
          <div className="text-sm">
            {canEdit ? (
              <EditableInvoiceCell
                value={paidAmount}
                onSave={(newValue) =>
                  handleUpdateInvoice(row.Invoice_ID, "Paid_Amount", newValue)
                }
                type="currency"
                disabled={!canEdit}
                className="mb-1"
              />
            ) : (
              <div className="font-medium">{paidAmount.toFixed(2)} (Paid)</div>
            )}
            <div className="text-gray-500 text-xs">
              {remaining.toFixed(2)} (Remaining)
            </div>
          </div>
        );
      },
    },
    {
      key: "Payment_Status",
      header: "Status",
      render: (value: string, row: Invoice) => {
        const canEdit =
          (user?.role === "admin" || user?.role === "finance") &&
          !isReadOnlyUser;

        return canEdit ? (
          <EditableStatusDropdown
            value={value}
            onSave={(newValue) =>
              handleUpdateInvoice(row.Invoice_ID, "Payment_Status", newValue)
            }
            disabled={!canEdit}
          />
        ) : (
          <span
            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPaymentStatusColor(value)}`}
          >
            {value}
          </span>
        );
      },
    },
    {
      key: "Booking_Date",
      header: "Date",
      render: (value: string) => (
        <div className="flex items-center">
          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
          <span className="text-sm">
            {new Date(value).toLocaleDateString()}
          </span>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (_value: any, row: Invoice) => (
        <div className="flex space-x-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleViewInvoiceDetails(row)}
            title="View Details"
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleDownloadInvoice(row.Invoice_ID)}
            title="Download Invoice"
          >
            <Download className="h-4 w-4" />
          </Button>
          {user?.userType === "customer" &&
            row.Payment_Status !== "Complete" && (
              <Button size="sm" onClick={() => handlePayment(row)}>
                <CreditCard className="h-4 w-4 mr-1" />
                PAY
              </Button>
            )}
          {user?.userType === "customer" &&
            row.Payment_Status === "Complete" && (
              <span className="text-xs text-green-600 font-medium px-2 py-1">
                Paid Full Amount
              </span>
            )}
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  const totalAmount = invoices.reduce(
    (sum, invoice) => sum + (Number(invoice.Amount) || 0),
    0,
  );
  const paidAmount = invoices.reduce(
    (sum, invoice) => sum + (Number(invoice.Paid_Amount) || 0),
    0,
  );
  const pendingAmount = totalAmount - paidAmount;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {user?.userType === "customer" ? "My Invoices" : "All Invoices"}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {user?.userType === "customer"
              ? "View and pay your shipping invoices"
              : isReadOnlyUser
                ? "View all customer invoices and payments (read-only access)"
                : "Manage all customer invoices and payments"}
          </p>
        </div>
        {isReadOnlyUser && (
          <div className="bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
            <p className="text-sm text-blue-800 font-medium">Read-Only Mode</p>
            <p className="text-xs text-blue-600">Operations Manager access</p>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <FileText className="h-8 w-8 text-blue-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  Total Invoices
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {invoices.length}
                </dd>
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
                <dt className="text-sm font-medium text-gray-500 truncate">
                  Paid Amount
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {formatCurrency(paidAmount)}
                </dd>
              </dl>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <CreditCard className="h-8 w-8 text-yellow-500" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  Pending Amount
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {formatCurrency(pendingAmount)}
                </dd>
              </dl>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <Table columns={columns} data={invoices} loading={loading} />
      </Card>

      {invoices.length === 0 && !loading && (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            No invoices
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {user?.userType === "customer"
              ? "You don't have any invoices yet. Create a booking to get started."
              : "No invoices have been generated yet."}
          </p>
        </div>
      )}

      {/* Invoice Details Modal */}
      {invoiceDetailsModal.isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setInvoiceDetailsModal({
                isOpen: false,
                invoice: null,
                loading: false,
              });
            }
          }}
        >
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                Invoice Details{" "}
                {invoiceDetailsModal.invoice
                  ? `— #${invoiceDetailsModal.invoice.Invoice_ID}`
                  : ""}
              </h2>
              <button
                onClick={() =>
                  setInvoiceDetailsModal({
                    isOpen: false,
                    invoice: null,
                    loading: false,
                  })
                }
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {invoiceDetailsModal.loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                  <span className="ml-3 text-gray-600">
                    Loading invoice details...
                  </span>
                </div>
              ) : invoiceDetailsModal.invoice ? (
                <>
                  {/* Customer Information */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="text-lg font-medium text-gray-900 mb-3">
                      Customer Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Customer Name
                        </label>
                        <p className="mt-1 text-sm text-gray-900">
                          {invoiceDetailsModal.invoice.Customer_Name || "N/A"}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Email
                        </label>
                        <p className="mt-1 text-sm text-gray-900">
                          {invoiceDetailsModal.invoice.Customer_Email || "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Product & Shipping Information */}
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h3 className="text-lg font-medium text-gray-900 mb-3">
                      Product & Shipping Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Product Name
                        </label>
                        <p className="mt-1 text-sm text-gray-900">
                          {invoiceDetailsModal.invoice.Product_Name || "N/A"}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Product Type
                        </label>
                        <p className="mt-1 text-sm text-gray-900">
                          {invoiceDetailsModal.invoice.Product_Type || "N/A"}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Route
                        </label>
                        <p className="mt-1 text-sm text-gray-900">
                          {invoiceDetailsModal.invoice.Origin_Port} →{" "}
                          {invoiceDetailsModal.invoice.Dest_Port}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Quantity
                        </label>
                        <p className="mt-1 text-sm text-gray-900">
                          {invoiceDetailsModal.invoice.Quantity || "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Financial Information */}
                  <div className="bg-green-50 rounded-lg p-4">
                    <h3 className="text-lg font-medium text-gray-900 mb-3">
                      Financial Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Total Amount
                        </label>
                        <p className="mt-1 text-lg font-semibold text-gray-900">
                          {formatCurrency(invoiceDetailsModal.invoice.Amount)}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Paid Amount
                        </label>
                        <p className="mt-1 text-lg font-semibold text-green-600">
                          {formatCurrency(
                            invoiceDetailsModal.invoice.Paid_Amount,
                          )}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Remaining Amount
                        </label>
                        <p className="mt-1 text-lg font-semibold text-red-600">
                          {formatCurrency(
                            (invoiceDetailsModal.invoice.Amount || 0) -
                              (invoiceDetailsModal.invoice.Paid_Amount || 0),
                          )}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Payment Status
                        </label>
                        <span
                          className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getPaymentStatusColor(invoiceDetailsModal.invoice.Payment_Status)}`}
                        >
                          {invoiceDetailsModal.invoice.Payment_Status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Booking Information */}
                  <div className="bg-yellow-50 rounded-lg p-4">
                    <h3 className="text-lg font-medium text-gray-900 mb-3">
                      Booking Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Booking Date
                        </label>
                        <p className="mt-1 text-sm text-gray-900">
                          {new Date(
                            invoiceDetailsModal.invoice.Booking_Date,
                          ).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Payment Date
                        </label>
                        <p className="mt-1 text-sm text-gray-900">
                          {invoiceDetailsModal.invoice.Payment_Date
                            ? new Date(invoiceDetailsModal.invoice.Payment_Date).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              })
                            : "Not paid yet"}
                        </p>
                      </div>
                      {invoiceDetailsModal.invoice.PricePerItem && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700">
                            Price Per Item
                          </label>
                          <p className="mt-1 text-sm text-gray-900">
                            {formatCurrency(
                              invoiceDetailsModal.invoice.PricePerItem,
                            )}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">No invoice data available</p>
                </div>
              )}
            </div>

            {invoiceDetailsModal.invoice && (
              <div className="flex justify-end space-x-3 p-6 border-t bg-gray-50">
                <Button
                  variant="secondary"
                  onClick={() =>
                    handleDownloadInvoice(
                      invoiceDetailsModal.invoice!.Invoice_ID,
                    )
                  }
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download Invoice
                </Button>
                <Button
                  onClick={() =>
                    setInvoiceDetailsModal({
                      isOpen: false,
                      invoice: null,
                      loading: false,
                    })
                  }
                >
                  Close
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment Modal */}
      <PaymentModal
        isOpen={paymentModal.isOpen}
        onClose={() => setPaymentModal({ isOpen: false, invoice: null })}
        amount={paymentModal.invoice?.Amount || 0}
        paidAmount={paymentModal.invoice?.Paid_Amount || 0}
        onPaymentConfirm={handlePaymentConfirm}
      />

      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: "#363636",
            color: "#fff",
          },
          success: {
            style: {
              background: "#10b981",
            },
          },
          error: {
            style: {
              background: "#ef4444",
            },
          },
        }}
      />
    </div>
  );
};

export default Invoices;
