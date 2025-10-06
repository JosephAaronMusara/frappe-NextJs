import type { NextApiRequest, NextApiResponse } from 'next'

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

/**
 * ERPNext Login Proxy
 * --------------------------
 * Forwards user credentials to ERPNext and returns the session cookies
 * (sid, csrf_token, system_user, full_name, etc.) back to the browser.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  try {
    const body = new URLSearchParams({
      usr: req.body.username,
      pwd: req.body.password,
    })

    const erpRes = await fetch(`${BASE}/api/method/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })

    const data = await erpRes.json()
    const setCookie = erpRes.headers.get('set-cookie')

    //Forward ERPNext cookies to the browser.
    // Without the cookies, Im facing the challenge that PUT, DEL, CREATE are failing lol
    if (setCookie) {
      res.setHeader('Set-Cookie', setCookie)
    }

    if (!erpRes.ok) {
      return res.status(erpRes.status).json({ error: data.message || 'Login failed' })
    }

    return res.status(200).json({ message: 'Login successful', data })
  } catch (err: any) {
    console.error('[Login Error]', err)
    return res.status(500).json({ error: 'Login proxy failed', details: err.message })
  }
}
