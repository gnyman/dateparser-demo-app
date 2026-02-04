import { useState, useEffect, useCallback } from 'react'

/**
 * Custom React hook that provides localStorage persistence with the same API as Spark's useKV.
 * Features:
 * - Automatic JSON serialization/deserialization
 * - Cross-tab synchronization via storage events
 * - Graceful fallback when localStorage is unavailable
 * - Key prefixing to avoid collisions
 */
export function useLocalStorage<T>(
  key: string,
  defaultValue: T
): [T, (value: T) => void] {
  const prefixedKey = `dateparser-demo:${key}`

  // Initialize state from localStorage or use default
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(prefixedKey)
      return item ? JSON.parse(item) : defaultValue
    } catch (error) {
      console.warn(`Error reading localStorage key "${prefixedKey}":`, error)
      return defaultValue
    }
  })

  // Update localStorage when state changes
  const setValue = useCallback(
    (value: T) => {
      try {
        setStoredValue(value)
        window.localStorage.setItem(prefixedKey, JSON.stringify(value))
      } catch (error) {
        console.warn(`Error setting localStorage key "${prefixedKey}":`, error)
      }
    },
    [prefixedKey]
  )

  // Listen for changes in other tabs/windows
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === prefixedKey && e.newValue !== null) {
        try {
          setStoredValue(JSON.parse(e.newValue))
        } catch (error) {
          console.warn(`Error parsing storage event for "${prefixedKey}":`, error)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [prefixedKey])

  return [storedValue, setValue]
}
