import type { NextApiRequest, NextApiResponse } from 'next'

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const response = await fetch(`${BASE}/api/method/logout`, {
      method: 'GET',
      headers: {
        Cookie: req.headers.cookie || '',
      },
    })

    // Clear cookies client-side
    res.setHeader('Set-Cookie', [
      'sid=; Max-Age=0; Path=/;',
      'csrf_token=; Max-Age=0; Path=/;',
    ])

    const data = await response.json()
    res.status(response.status).json(data)
  } catch (err: any) {
    res.status(500).json({ error: 'Logout failed', details: err.message })
  }
}
