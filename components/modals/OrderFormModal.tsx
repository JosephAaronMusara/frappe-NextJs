import { Button } from '@/components/ui/button'
import { X, Plus } from 'lucide-react'

interface PortalOrderItem {
  item_code: string
  qty: number
  rate: number
  name?: string
}

interface OrderFormData {
  customer: string
  order_date: string
  items: PortalOrderItem[]
}

interface OrderFormModalProps {
  isOpen: boolean
  mode: 'create' | 'edit'
  formData: OrderFormData
  selectedOrderName?: string
  selectedOrderDate?: string
  isSubmitting?: boolean
  onClose: () => void
  onSubmit: () => void
  onFormChange: (data: OrderFormData) => void
}

export function OrderFormModal({
  isOpen,
  mode,
  formData,
  selectedOrderName,
  selectedOrderDate,
  isSubmitting = false,
  onClose,
  onSubmit,
  onFormChange
}: OrderFormModalProps) {
  if (!isOpen) return null

  const addItem = () => {
    onFormChange({
      ...formData,
      items: [...formData.items, { item_code: '', qty: 1, rate: 0 }]
    })
  }

  const removeItem = (index: number) => {
    if (formData.items.length === 1) return
    onFormChange({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    })
  }

  const updateItem = (index: number, field: keyof PortalOrderItem, value: any) => {
    const newItems = [...formData.items]
    newItems[index] = { ...newItems[index], [field]: value }
    onFormChange({ ...formData, items: newItems })
  }

  const calculateTotal = (items: PortalOrderItem[]) => {
    return items.reduce((sum, item) => sum + (item.qty * item.rate), 0)
  }

  const isFormValid = formData.customer && formData.items.every(item => item.item_code)

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white">
          <h2 className="text-xl font-semibold text-gray-800">
            {mode === 'create' ? 'Create New Order' : 'Edit Order'}
          </h2>
          <X
            className="w-5 h-5 cursor-pointer text-gray-500 hover:text-gray-700"
            onClick={onClose}
          />
        </div>
        
        <div className="p-6 space-y-6">
          {mode === 'edit' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-2">
                  Order Name
                </label>
                <p className="text-gray-800 font-medium py-2">{selectedOrderName}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 mb-2">
                  Order Date
                </label>
                <p className="text-gray-800 py-2">{selectedOrderDate}</p>
              </div>
            </div>
          )}

          <div className={mode === 'create' ? 'grid grid-cols-2 gap-4' : ''}>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Customer Name *
              </label>
              <input
                type="text"
                value={formData.customer}
                onChange={(e) => onFormChange({ ...formData, customer: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter customer name"
              />
            </div>

            {mode === 'create' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Order Date *
                </label>
                <input
                  type="date"
                  value={formData.order_date}
                  onChange={(e) => onFormChange({ ...formData, order_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>

          <div className="border-t pt-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-gray-800">Order Items *</h3>
              <Button
                onClick={addItem}
                size="sm"
                variant="outline"
                className="flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add Item
              </Button>
            </div>

            <div className="space-y-3">
              {formData.items.map((item, index) => (
                <div key={index} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-sm font-medium text-gray-600">Item {index + 1}</span>
                    {formData.items.length > 1 && (
                      <button
                        onClick={() => removeItem(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Item Code *
                      </label>
                      <input
                        type="text"
                        value={item.item_code}
                        onChange={(e) => updateItem(index, 'item_code', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="e.g., ITEM-001"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Quantity *
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => updateItem(index, 'qty', parseInt(e.target.value) || 1)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Rate *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.rate}
                        onChange={(e) => updateItem(index, 'rate', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    </div>
                  </div>
                  <div className="mt-2 text-right text-sm text-gray-600">
                    Amount: <span className="font-semibold">${(item.qty * item.rate).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 text-right bg-blue-50 p-3 rounded-lg">
              <span className="text-sm font-medium text-gray-700">Total Amount: </span>
              <span className="text-lg font-bold text-blue-600">
                ${calculateTotal(formData.items).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t bg-gray-50 rounded-b-2xl sticky bottom-0">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={onSubmit}
            disabled={!isFormValid || isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSubmitting 
              ? (mode === 'create' ? 'Creating...' : 'Updating...') 
              : (mode === 'create' ? 'Create Order' : 'Update Order')
            }
          </Button>
        </div>
      </div>
    </div>
  )
}