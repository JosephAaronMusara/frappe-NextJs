import axios, { AxiosError } from 'axios'

/**
 * Base Axios instance
 * --------------------
 * - All requests go through your Next.js proxy routes (/api/*)
 * - Automatically includes credentials (cookies) for ERPNext session reuse
 */
export const   api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})


/**
 * ERPNext Portal Order Types
 * ---------------------------
 * Define interfaces for my DocType structure
 */
export interface PortalOrderItem {
  item_code: string
  qty: number
  rate: number
}

export interface PortalOrder {
  name?: string
  customer: string
  order_date: string
  items: PortalOrderItem[]
}

/**
 * Unified API Response type
 */
export interface ApiResponse<T = any> {
  data?: T
  error?: string
  loading?: boolean
}

/**
 * API Utility Functions
 */

export const apiClient = {
  /** GET: Fetch all portal orders */
  async getOrders(): Promise<ApiResponse<PortalOrder[]>> {
    try {
      const res = await api.get('/crud/read')
      return { data: res.data.data }
    } catch (err) {
      return handleError(err)
    }
  },

  /** POST: Create new portal order */
  async createOrder(order: PortalOrder): Promise<ApiResponse<PortalOrder>> {
    try {
      const res = await api.post('/crud/create', order)
      return { data: res.data.data }
    } catch (err) {
      return handleError(err)
    }
  },

  /** PUT: Update existing order */
  async updateOrder(name: string, updates: Partial<PortalOrder>): Promise<ApiResponse<PortalOrder>> {
    try {
      const res = await api.put(`/crud/update?name=${name}`, updates)
      return { data: res.data.data }
    } catch (err) {
      return handleError(err)
    }
  },

  /** DELETE: Remove order */
  async deleteOrder(name: string): Promise<ApiResponse<null>> {
    try {
      await api.delete(`/crud/delete?name=${name}`)
      return { data: null }
    } catch (err) {
      return handleError(err)
    }
  },
}

/**
 * Error handler
 * Converts Axios errors into a consistent shape what what
 */
function handleError(error: unknown): ApiResponse {
  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<any>
    const message =
      err.response?.data?.message ||
      err.response?.data?._server_messages ||
      err.message ||
      'Unknown error occurred'
    console.error('[API Error]', message)
    return { error: message }
  }
  return { error: 'Unexpected error' }
}
