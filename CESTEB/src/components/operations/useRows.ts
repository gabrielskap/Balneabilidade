import { useEffect, useState } from 'react'
import { request, type Page } from '../../api/balneabilidade'

export function useRows<T>(path: string, refresh = 0) {
  const [result, setResult] = useState<{ rows?: T; error?: string }>({})
  useEffect(() => {
    const controller = new AbortController()
    request<T>(path, { signal: controller.signal }).then((rows) => {
      if (!controller.signal.aborted) setResult({ rows })
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setResult({ error: error.message })
    })
    return () => controller.abort()
  }, [path, refresh])
  return result
}

export function usePage<T>(path: string, revision: number) {
  const [page, setPage] = useState(1)
  const separator = path.includes('?') ? '&' : '?'
  const { rows: data, error } = useRows<Page<T>>(path + separator + 'page=' + page, revision)
  return { data, page, setPage, error }
}
