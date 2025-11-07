import React, { useState } from 'react';
import Modal from './ui/Modal';
import Button from './ui/Button';
import { QrCode, CheckCircle } from 'lucide-react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  paidAmount?: number;
  onPaymentConfirm: (paymentAmount: number) => void;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, onClose, amount, paidAmount = 0, onPaymentConfirm }) => {
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(amount - paidAmount);

  const remainingAmount = amount - paidAmount;

  const handleConfirmPayment = async () => {
    setLoading(true);
    // Simulate payment processing
    setTimeout(() => {
      setPaymentConfirmed(true);
      setLoading(false);
      setTimeout(() => {
        onPaymentConfirm(paymentAmount);
        setPaymentConfirmed(false);
        setPaymentAmount(remainingAmount);
        onClose();
      }, 2000);
    }, 1500);
  };

  const handleClose = () => {
    if (!loading && !paymentConfirmed) {
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="UPI Payment" size="md">
      <div className="text-center">
        {!paymentConfirmed ? (
          <>
            <div className="mb-6">
              <div className="mx-auto w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                <QrCode size={120} className="text-gray-400" />
              </div>
              <p className="text-sm text-gray-600 mb-2">Scan QR code to pay</p>
              <div className="space-y-2">
                <p className="text-sm text-gray-600">Total Amount: ₹{(Number(amount) || 0).toFixed(2)}</p>
                <p className="text-sm text-gray-600">Paid Amount: ₹{(Number(paidAmount) || 0).toFixed(2)}</p>
                <p className="text-sm text-gray-600">Remaining: ₹{(Number(remainingAmount) || 0).toFixed(2)}</p>
              </div>
              
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Amount
                </label>
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Math.min(Number(e.target.value), remainingAmount))}
                  max={remainingAmount}
                  min={0}
                  step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <p className="text-2xl font-bold text-gray-900 mt-4">₹{(Number(paymentAmount) || 0).toFixed(2)}</p>
            </div>
            
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-800">
                This is a demo payment. In a real application, this would integrate with actual UPI payment gateways.
              </p>
            </div>

            <div className="flex space-x-3">
              <Button
                variant="secondary"
                onClick={handleClose}
                className="flex-1"
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmPayment}
                loading={loading}
                className="flex-1"
              >
                Confirm Payment
              </Button>
            </div>
          </>
        ) : (
          <div className="py-8">
            <CheckCircle size={64} className="text-green-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Payment Successful!</h3>
            <p className="text-gray-600">Your payment of ₹{(Number(paymentAmount) || 0).toFixed(2)} has been processed.</p>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default PaymentModal;