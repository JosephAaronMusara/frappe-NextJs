'use client'
import { JSXElementConstructor, Key, ReactElement, ReactNode, ReactPortal, useEffect, useState } from 'react'
import { useApi } from '@/lib/hooks/useApi'
import { useAuthStore } from '@/lib/store'
import { api, apiClient } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Pencil, Trash2, Plus, Search, ChevronDown, ChevronRight } from 'lucide-react'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import { OrderFormModal } from '@/components/modals/OrderFormModal'
import { DeleteConfirmationModal } from '@/components/modals/DeleteConfirmationModal'

interface PortalOrderItem {
  item_code: string
  qty: number
  rate: number
  name?: string
}

interface PortalOrder {
  name?: string
  customer: string
  order_date: string
  items?: PortalOrderItem[]
}

interface OrderFormData {
  customer: string
  order_date: string
  items: PortalOrderItem[]
}

export function LogoutButton() {
  const logout = useAuthStore((s) => s.logout)

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'GET', credentials: 'include' })
    logout()
    window.location.href = '/login'
  }

  return <Button onClick={handleLogout}>Logout</Button>
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  )
}

function DashboardContent() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [pageInfo, setPageInfo] = useState({ totalPages: 1, total: 0 })
  const [updating, setUpdating] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<PortalOrder | null>(null)
  
  // Form state
  const [formData, setFormData] = useState<OrderFormData>({
    customer: '',
    order_date: new Date().toISOString().split('T')[0],
    items: [{ item_code: '', qty: 1, rate: 0 }]
  })
  
  const { data: orders, loading, error, execute } = useApi<PortalOrder[]>(() =>
    api.get(`/crud/read?page=${page}&pageSize=5&search=${encodeURIComponent(search)}`)
  )

  useEffect(() => {
    const fetchData = async () => {
      const res: any = await execute()
      if (res && res.data && res.data.totalPages) {
        setPageInfo({
          totalPages: res.data.totalPages,
          total: res.data.total,
        })
      }
    }
    fetchData()
  }, [page, search])

  const toggleRow = (orderName: string) => {
    const newExpanded = new Set(expandedRows)
    if (newExpanded.has(orderName)) {
      newExpanded.delete(orderName)
    } else {
      newExpanded.add(orderName)
    }
    setExpandedRows(newExpanded)
  }

  const resetForm = () => {
    setFormData({
      customer: '',
      order_date: new Date().toISOString().split('T')[0],
      items: [{ item_code: '', qty: 1, rate: 0 }]
    })
  }

  const handleDelete = async () => {
    if (!selectedOrder?.name) return
    setDeleting(selectedOrder.name)
    try {
      await apiClient.deleteOrder(selectedOrder.name)
      await execute()
      setShowDeleteModal(false)
      setSelectedOrder(null)
    } catch (err) {
      console.error('Delete failed:', err)
    } finally {
      setDeleting(null)
    }
  }

  const handleEdit = async () => {
    if (!selectedOrder?.name || !formData.customer) return
    setUpdating(selectedOrder.name)
    try {
      const updatePayload: any = {
        customer: formData.customer,
      }
      
      if (formData.items && formData.items.length > 0) {
        updatePayload.items = formData.items.map((item, index) => {
          const itemData: any = {
            item_code: item.item_code,
            qty: item.qty,
            rate: item.rate,
            idx: index + 1
          }
          
          if (item.name) {
            itemData.name = item.name
          }
          
          return itemData
        })
      }
      
      await apiClient.updateOrder(selectedOrder.name, updatePayload)
      await execute()
      setShowEditModal(false)
      setSelectedOrder(null)
      resetForm()
    } catch (err) {
      console.error('Update failed:', err)
      alert('Failed to update order. Please check the console for details.')
    } finally {
      setUpdating(null)
    }
  }

  const handleCreate = async () => {
    if (!formData.customer || formData.items.length === 0) return
    
    const hasEmptyItems = formData.items.some(item => !item.item_code || item.qty <= 0 || item.rate < 0)
    if (hasEmptyItems) {
      alert('Please fill in all item fields correctly')
      return
    }
    
    try {
      const createPayload = {
        customer: formData.customer,
        order_date: formData.order_date,
        items: formData.items.map((item, index) => ({
          item_code: item.item_code,
          qty: item.qty,
          rate: item.rate,
          idx: index + 1
        }))
      }
      
      await apiClient.createOrder(createPayload)
      setPage(1)
      await execute()
      setShowCreateModal(false)
      resetForm()
    } catch (err) {
      console.error('Create failed:', err)
      alert('Failed to create order. Please check the console for details.')
    }
  }

  const openEditModal = (order: PortalOrder) => {
    setSelectedOrder(order)
    setFormData({
      customer: order.customer,
      order_date: order.order_date,
      items: order.items && order.items.length > 0 
        ? order.items.map(item => ({ ...item }))
        : [{ item_code: '', qty: 1, rate: 0 }]
    })
    setShowEditModal(true)
  }

  const openDeleteModal = (order: PortalOrder) => {
    setSelectedOrder(order)
    setShowDeleteModal(true)
  }

  const calculateTotal = (items: PortalOrderItem[]) => {
    return items.reduce((sum, item) => sum + (item.qty * item.rate), 0)
  }

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gray-50">
      <Card className="w-full max-w-6xl mx-auto p-4 md:p-6 rounded-2xl shadow-md bg-white">
        {/* Top Bar */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-3">
          <h1 className="text-2xl font-semibold">Portal Orders</h1>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search customer..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                className="w-full pl-9 pr-3 py-2 border rounded-lg focus:outline-none focus:ring focus:ring-blue-100 text-sm"
              />
            </div>
            <Button variant="outline" onClick={() => execute()} disabled={loading}>
              {loading ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
        </div>

        {/* Table */}
        {error && <p className="text-red-500 text-center">{error}</p>}
        {loading && <p className="text-center text-gray-500">Loading...</p>}

        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-200 rounded-lg">
            <thead className="bg-gray-100">
              <tr className="text-left text-sm font-semibold text-gray-600">
                <th className="py-3 px-4 border-b w-12"></th>
                <th className="py-3 px-4 border-b">#</th>
                <th className="py-3 px-4 border-b">Order Name</th>
                <th className="py-3 px-4 border-b">Customer</th>
                <th className="py-3 px-4 border-b">Order Date</th>
                <th className="py-3 px-4 border-b">Items</th>
                <th className="py-3 px-4 border-b text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {orders?.data?.length ? (
                orders.data.map((o, i) => (
                  <>
                    <tr
                      key={o.name}
                      className="hover:bg-gray-50 transition border-b text-sm md:text-base"
                    >
                      <td className="py-3 px-4">
                        <button
                          onClick={() => toggleRow(o.name!)}
                          className="hover:bg-gray-200 rounded p-1"
                        >
                          {expandedRows.has(o.name!) ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4">{i + 1 + (page - 1) * 5}</td>
                      <td className="py-3 px-4 font-medium text-gray-800">{o.name}</td>
                      <td className="py-3 px-4">{o.customer}</td>
                      <td className="py-3 px-4">{o.order_date}</td>
                      <td className="py-3 px-4">{o.items?.length ?? 0}</td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <Pencil
                            className="w-4 h-4 cursor-pointer text-blue-600 hover:text-blue-800"
                            onClick={() => openEditModal(o)}
                          />
                          <Trash2
                            className="w-4 h-4 cursor-pointer text-red-600 hover:text-red-800"
                            onClick={() => openDeleteModal(o)}
                          />
                        </div>
                      </td>
                    </tr>
                    {expandedRows.has(o.name!) && o.items && o.items.length > 0 && (
                      <tr>
                        <td colSpan={7} className="bg-gray-50 px-4 py-3">
                          <div className="ml-8">
                            <h4 className="font-semibold text-sm text-gray-700 mb-2">Order Items:</h4>
                            <table className="w-full text-sm">
                              <thead className="bg-gray-100">
                                <tr>
                                  <th className="text-left py-2 px-3 border">Item Code</th>
                                  <th className="text-left py-2 px-3 border">Quantity</th>
                                  <th className="text-left py-2 px-3 border">Rate</th>
                                  <th className="text-left py-2 px-3 border">Amount</th>
                                </tr>
                              </thead>
                              <tbody>
                                {o.items.map((item: { item_code: string | number | bigint | boolean | ReactElement<unknown, string | JSXElementConstructor<any>> | Iterable<ReactNode> | ReactPortal | Promise<string | number | bigint | boolean | ReactPortal | ReactElement<unknown, string | JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | null | undefined; qty: number; rate: number }, idx: Key | null | undefined) => (
                                  <tr key={idx} className="border-b">
                                    <td className="py-2 px-3 border">{item.item_code}</td>
                                    <td className="py-2 px-3 border">{item.qty}</td>
                                    <td className="py-2 px-3 border">${item.rate.toFixed(2)}</td>
                                    <td className="py-2 px-3 border">${(item.qty * item.rate).toFixed(2)}</td>
                                  </tr>
                                ))}
                                <tr className="font-semibold bg-gray-100">
                                  <td colSpan={3} className="py-2 px-3 border text-right">Total:</td>
                                  <td className="py-2 px-3 border">${calculateTotal(o.items).toFixed(2)}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-4 text-gray-500">
                    No orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Add Button */}
        <div className="flex flex-col md:flex-row justify-between items-center mt-6 gap-4">
          <p className="text-sm text-gray-600">
            Page {page} of {pageInfo.totalPages} ({pageInfo.total} total)
          </p>
          
          <div className="flex items-center gap-3">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1 || loading}
              >
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(p + 1, pageInfo.totalPages))}
                disabled={page === pageInfo.totalPages || loading}
              >
                Next
              </Button>
            </div>
            
            <Button
              onClick={() => {
                resetForm()
                setShowCreateModal(true)
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-md"
            >
              <Plus className="w-4 h-4" /> Add Order
            </Button>
          </div>
        </div>
      </Card>

      {/* Modals */}
      <OrderFormModal
        isOpen={showCreateModal}
        mode="create"
        formData={formData}
        onClose={() => {
          setShowCreateModal(false)
          resetForm()
        }}
        onSubmit={handleCreate}
        onFormChange={setFormData}
      />

      <OrderFormModal
        isOpen={showEditModal}
        mode="edit"
        formData={formData}
        selectedOrderName={selectedOrder?.name}
        selectedOrderDate={selectedOrder?.order_date}
        isSubmitting={updating !== null}
        onClose={() => setShowEditModal(false)}
        onSubmit={handleEdit}
        onFormChange={setFormData}
      />

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        order={selectedOrder}
        isDeleting={deleting !== null}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}