import { useCallback, useEffect, useState } from 'react'

const demoSearchDelay = 1000

export function useDemoSearch() {
  const [search, setSearch] = useState({ query: '', isSearching: false })

  useEffect(() => {
    if (!search.isSearching) return

    const timer = window.setTimeout(() => {
      setSearch((current) => current === search ? { ...search, isSearching: false } : current)
    }, demoSearchDelay)
    return () => window.clearTimeout(timer)
  }, [search])

  const setQuery = useCallback((query: string) => {
    setSearch((current) => current.query === query ? current : { query, isSearching: Boolean(query.trim()) })
  }, [])

  function replay(sampleQuery: string) {
    setSearch((current) => ({ query: current.query.trim() ? current.query : sampleQuery, isSearching: true }))
  }

  return { ...search, setQuery, replay }
}
