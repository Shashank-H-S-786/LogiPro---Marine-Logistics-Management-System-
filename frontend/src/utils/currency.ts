/**
 * Formats a number as currency with proper formatting
 * @param amount - The amount to format
 * @param currency - The currency symbol (default: '₹')
 * @returns Formatted currency string (e.g., "₹12,000.00")
 */
export const formatCurrency = (amount: number, currency: string = '₹'): string => {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return `${currency}0.00`;
  }

  return `${currency}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * Calculates the total amount by multiplying unit price by quantity
 * @param pricePerUnit - The price per unit/item
 * @param quantity - The quantity
 * @param existingAmount - Optional existing amount from backend
 * @returns The calculated total amount
 */
export const calculateTotalAmount = (
  pricePerUnit: number, 
  quantity: number, 
  existingAmount?: number
): number => {
  // If backend already provides the calculated amount, use it
  if (existingAmount && existingAmount > 0) {
    return existingAmount;
  }

  // Otherwise, calculate it from unit price and quantity
  const unitPrice = Number(pricePerUnit) || 0;
  const qty = Number(quantity) || 0;
  
  return unitPrice * qty;
};