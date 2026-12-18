/**
 * Helper Functions
 */

import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { TIME_FORMATS, SEVERITY } from './constants'

/**
 * Format a date to a readable string
 */
export const formatDate = (date, formatStr = TIME_FORMATS.FULL) => {
  if (!date) return 'N/A'
  try {
    const parsed = typeof date === 'string' ? parseISO(date) : date
    return format(parsed, formatStr)
  } catch (error) {
    return 'Invalid Date'
  }
}

/**
 * Get relative time from a date
 */
export const timeAgo = (date) => {
  if (!date) return 'N/A'
  try {
    const parsed = typeof date === 'string' ? parseISO(date) : date
    return formatDistanceToNow(parsed, { addSuffix: true })
  } catch (error) {
    return 'Invalid Date'
  }
}

/**
 * Format a number with commas
 */
export const formatNumber = (num) => {
  if (num === undefined || num === null) return '0'
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/**
 * Format a percentage
 */
export const formatPercentage = (value, decimals = 1) => {
  if (value === undefined || value === null) return '0%'
  return `${(value * 100).toFixed(decimals)}%`
}

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text, maxLength = 50) => {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return `${text.substring(0, maxLength)}...`
}

/**
 * Generate a random ID
 */
export const generateId = (prefix = 'id') => {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`
}

/**
 * Debounce function
 */
export const debounce = (func, wait = 300) => {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * Throttle function
 */
export const throttle = (func, limit = 300) => {
  let inThrottle
  return function executedFunction(...args) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => {
        inThrottle = false
      }, limit)
    }
  }
}

/**
 * Get severity from confidence score
 */
export const getSeverity = (confidence) => {
  if (confidence >= SEVERITY.CRITICAL.threshold) return SEVERITY.CRITICAL
  if (confidence >= SEVERITY.HIGH.threshold) return SEVERITY.HIGH
  if (confidence >= SEVERITY.MEDIUM.threshold) return SEVERITY.MEDIUM
  return SEVERITY.LOW
}

/**
 * Get severity color for confidence
 */
export const getSeverityColor = (confidence) => {
  return getSeverity(confidence).color
}

/**
 * Get severity label for confidence
 */
export const getSeverityLabel = (confidence) => {
  return getSeverity(confidence).label
}

/**
 * Check if a value is empty
 */
export const isEmpty = (value) => {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === 'object') return Object.keys(value).length === 0
  return false
}

/**
 * Deep clone an object
 */
export const deepClone = (obj) => {
  try {
    return JSON.parse(JSON.stringify(obj))
  } catch (error) {
    return obj
  }
}

/**
 * Safely access nested object properties
 */
export const getNested = (obj, path, defaultValue = null) => {
  try {
    const keys = path.split('.')
    let result = obj
    for (const key of keys) {
      if (result === undefined || result === null) return defaultValue
      result = result[key]
    }
    return result === undefined ? defaultValue : result
  } catch (error) {
    return defaultValue
  }
}

/**
 * Group array by key
 */
export const groupBy = (array, key) => {
  if (!array || !Array.isArray(array)) return {}
  return array.reduce((result, item) => {
    const groupKey = typeof key === 'function' ? key(item) : item[key]
    if (!result[groupKey]) {
      result[groupKey] = []
    }
    result[groupKey].push(item)
    return result
  }, {})
}

/**
 * Sort array by key
 */
export const sortBy = (array, key, ascending = true) => {
  if (!array || !Array.isArray(array)) return []
  const sorted = [...array]
  sorted.sort((a, b) => {
    const aVal = typeof key === 'function' ? key(a) : a[key]
    const bVal = typeof key === 'function' ? key(b) : b[key]
    if (aVal < bVal) return ascending ? -1 : 1
    if (aVal > bVal) return ascending ? 1 : -1
    return 0
  })
  return sorted
}

/**
 * Convert bytes to human readable size
 */
export const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

/**
 * Download file from URL
 */
export const downloadFile = (url, filename) => {
  const link = document.createElement('a')
  link.href = url
  link.download = filename || url.split('/').pop()
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Copy text to clipboard
 */
export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (error) {
    console.error('Failed to copy:', error)
    return false
  }
}

/**
 * Get error message from API response
 */
export const getErrorMessage = (error) => {
  if (error.response?.data?.message) {
    return error.response.data.message
  }
  if (error.response?.data?.error) {
    return error.response.data.error
  }
  if (error.message) {
    return error.message
  }
  return 'An unexpected error occurred'
}

/**
 * Check if running in development mode
 */
export const isDev = () => {
  return import.meta.env.DEV === true
}

/**
 * Check if running in production mode
 */
export const isProd = () => {
  return import.meta.env.PROD === true
}