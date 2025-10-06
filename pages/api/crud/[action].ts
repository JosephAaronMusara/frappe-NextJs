import type { NextApiRequest, NextApiResponse } from 'next'

/**
 * ERPNext CRUD Proxy with CSRF Forwarding
 * ---------------------------------------
 * Handles Create, Read (with pagination), Update, and Delete
 * while forwarding cookies + csrf_token from ERPNext session.
 */

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const DOCTYPE = 'Portal Order'

//Helper: extract csrf_token from cookie string
function extractCsrfToken(cookieHeader?: string): string | null {
  if (!cookieHeader) return null
  const match = cookieHeader.match(/csrf_token=([^;]+)/)
  return match ? match[1] : null
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { action } = req.query

  try {
    switch (action) {
      case 'create':
        return await handleCreate(req, res)
      case 'read':
        return await handleRead(req, res)
      case 'update':
        return await handleUpdate(req, res)
      case 'delete':
        return await handleDelete(req, res)
      default:
        return res.status(400).json({ error: 'Invalid CRUD action' })
    }
  } catch (err: any) {
    console.error('[CRUD Proxy Error]', err)
    res.status(500).json({ error: err.message || 'Unexpected server error' })
  }
}

/**
 * CREATE
 */
async function handleCreate(req: NextApiRequest, res: NextApiResponse) {
  const cookieHeader = req.headers.cookie || ''
  const csrfToken = extractCsrfToken(cookieHeader)

  const response = await fetch(`${BASE}/api/resource/${encodeURIComponent(DOCTYPE)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookieHeader,
      ...(csrfToken ? { 'X-Frappe-CSRF-Token': csrfToken } : {}),
    },
    body: JSON.stringify(req.body),
  })

  const data = await response.json()
  res.status(response.status).json(data)
}

/**
 * READ (with pagination + search + child tables)
 */
async function handleRead(req: NextApiRequest, res: NextApiResponse) {
  const page = parseInt((req.query.page as string) || '1', 10)
  const pageSize = parseInt((req.query.pageSize as string) || '10', 10)
  const search = (req.query.search as string) || ''
  const cookieHeader = req.headers.cookie || ''

  let url = `${BASE}/api/resource/${encodeURIComponent(DOCTYPE)}?limit_start=${(page - 1) * pageSize}&limit_page_length=${pageSize}`

  // search filter
  if (search) {
    const filters = encodeURIComponent(JSON.stringify([['customer', 'like', `%${search}%`]]))
    url += `&filters=${filters}`
  }

  //Fetch paginated list of doc names
  const listRes = await fetch(url, { headers: { Cookie: cookieHeader } })
  const listData = await listRes.json()

  if (!listData.data) return res.status(200).json({ data: [], total: 0, totalPages: 0 })

  //Fetch full documents (with child tables)
  const fullDocs = await Promise.all(
    listData.data.map(async (item: any) => {
      const docRes = await fetch(
        `${BASE}/api/resource/${encodeURIComponent(DOCTYPE)}/${encodeURIComponent(item.name)}`,
        { headers: { Cookie: cookieHeader } }
      )
      const docData = await docRes.json()
      return docData.data
    })
  )

  // total count
  const countUrl = `${BASE}/api/resource/${encodeURIComponent(DOCTYPE)}?fields=["count(*) as total"]`
  const countRes = await fetch(countUrl, { headers: { Cookie: cookieHeader } })
  const countData = await countRes.json()
  const total = countData.data?.[0]?.total || fullDocs.length
  const totalPages = Math.ceil(total / pageSize)

  res.status(200).json({
    data: fullDocs,
    total,
    totalPages,
    currentPage: page,
    pageSize,
  })
}

/**
 * UPDATE
 */
async function handleUpdate(req: NextApiRequest, res: NextApiResponse) {
  const cookieHeader = req.headers.cookie || ''
  const csrfToken = extractCsrfToken(cookieHeader)
  const name = req.query.name as string
  if (!name) return res.status(400).json({ error: 'Missing document name' })

  // Fetch doc first
  const getResponse = await fetch(
    `${BASE}/api/resource/${encodeURIComponent(DOCTYPE)}/${encodeURIComponent(name)}`,
    { headers: { Cookie: cookieHeader } }
  )
  const existingDoc = await getResponse.json()
  if (!existingDoc.data) return res.status(404).json({ error: 'Document not found' })

  const updatedDoc = { ...existingDoc.data, ...req.body }

  const updateResponse = await fetch(
    `${BASE}/api/resource/${encodeURIComponent(DOCTYPE)}/${encodeURIComponent(name)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
        ...(csrfToken ? { 'X-Frappe-CSRF-Token': csrfToken } : {}),
      },
      body: JSON.stringify(updatedDoc),
    }
  )

  const data = await updateResponse.json()
  res.status(updateResponse.status).json(data)
}

/**
 * DELETE
 */
async function handleDelete(req: NextApiRequest, res: NextApiResponse) {
  const cookieHeader = req.headers.cookie || ''
  const csrfToken = extractCsrfToken(cookieHeader)
  const name = req.query.name as string
  if (!name) return res.status(400).json({ error: 'Missing document name' })

  const response = await fetch(
    `${BASE}/api/resource/${encodeURIComponent(DOCTYPE)}/${encodeURIComponent(name)}`,
    {
      method: 'DELETE',
      headers: {
        Cookie: cookieHeader,
        ...(csrfToken ? { 'X-Frappe-CSRF-Token': csrfToken } : {}),
      },
    }
  )

  const data = await response.json()
  res.status(response.status).json(data)
}
