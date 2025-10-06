'use client'
import { useState, useCallback } from 'react'

/**
 * useApi Hook -- A generic hook for handling API requests with loading and error states.
 */

export interface UseApiReturn<T, A extends any[]> {
  data: T | null
  error: string | null
  loading: boolean
  execute: (...args: A) => Promise<T | null>
}


export function useApi<T = any, A extends any[] = any[]>(
  apiFunction: (...args: A) => Promise<{ data?: T; error?: string }>
): UseApiReturn<T, A> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const execute = useCallback(async (...args: A): Promise<T | null> => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiFunction(...args)
      if (res.error) setError(res.error)
      if (res.data) setData(res.data)
      return res.data || null
    } catch (err: any) {
      console.error('[useApi Error]', err)
      setError(err.message || 'Unexpected error')
      return null
    } finally {
      setLoading(false)
    }
  }, [apiFunction])

  return { data, error, loading, execute }
}
