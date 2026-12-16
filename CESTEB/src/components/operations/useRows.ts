import { useEffect, useState } from 'react'
import { loadOptions, queryRoute, request, type Page } from '../../api/balneabilidade'

type QueryState<T> = { key: string; rows?: T; error?: string }

function fetchRows<T>(path: string, signal: AbortSignal) {
  return request<T>(path, { signal })
}

function useQuery<T>(path: string | null, refresh: number,
  load: (path: string, signal: AbortSignal) => Promise<T>): Omit<QueryState<T>, 'key'> {
  const key = path === null ? '' : JSON.stringify([path, refresh])
  const [result, setResult] = useState<QueryState<T>>()
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    load(path, controller.signal).then((rows) => {
      if (!controller.signal.aborted) setResult({ key, rows })
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setResult({ key, error: error.message })
    })
    return () => controller.abort()
  }, [path, key, load])
  return result?.key === key ? result : {}
}

export function useRows<T>(path: string | null, refresh = 0) {
  return useQuery<T>(path, refresh, fetchRows<T>)
}

export function useOptions<T>(path: string | null, refresh = 0) {
  return useQuery<T[]>(path, refresh, loadOptions<T>)
}

export function usePage<T>(path: string | null, revision = 0) {
  const [page, setPage] = useState(1)
  const { rows: data, error } = useRows<Page<T>>(path === null ? null : queryRoute(path, { page }), revision)
  return { data, page, setPage, error }
}

export function useFilteredPage<T>(path: string, revision = 0) {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const list = usePage<T>(queryRoute(path, filters), revision)
  return {
    list,
    applyFilters(values: Record<string, string>) {
      setFilters(values)
      list.setPage(1)
    },
  }
}
