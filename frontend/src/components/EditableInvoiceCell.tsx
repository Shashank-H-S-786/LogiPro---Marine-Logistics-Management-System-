
import React, { useState } from 'react';
import { Check, X, Edit3 } from 'lucide-react';

interface EditableInvoiceCellProps {
  value: number;
  onSave: (newValue: number) => Promise<void>;
  type: 'currency' | 'number';
  disabled?: boolean;
  className?: string;
}

const EditableInvoiceCell: React.FC<EditableInvoiceCellProps> = ({
  value,
  onSave,
  type = 'currency',
  disabled = false,
  className = ''
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value.toString());
  const [isLoading, setIsLoading] = useState(false);

  const handleEdit = () => {
    if (disabled) return;
    setIsEditing(true);
    setEditValue(value.toString());
  };

  const handleSave = async () => {
    const numValue = parseFloat(editValue);
    if (isNaN(numValue) || numValue < 0) {
      alert('Please enter a valid positive number');
      return;
    }

    setIsLoading(true);
    try {
      await onSave(numValue);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving:', error);
      alert('Failed to save changes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditValue(value.toString());
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const formatValue = (val: number) => {
    return type === 'currency' ? `$${val.toFixed(2)}` : val.toString();
  };

  if (isEditing) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <input
          type="number"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyPress}
          className="w-24 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          step="0.01"
          min="0"
          autoFocus
          disabled={isLoading}
        />
        <button
          onClick={handleSave}
          disabled={isLoading}
          className="p-1 text-green-600 hover:text-green-800 disabled:opacity-50"
          title="Save"
        >
          <Check className="h-4 w-4" />
        </button>
        <button
          onClick={handleCancel}
          disabled={isLoading}
          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
          title="Cancel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div 
      className={`flex items-center space-x-2 group cursor-pointer ${disabled ? 'cursor-not-allowed opacity-50' : ''} ${className}`}
      onClick={handleEdit}
    >
      <span className="font-medium">{formatValue(value)}</span>
      {!disabled && (
        <Edit3 className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
      )}
    </div>
  );
};

export default EditableInvoiceCell;