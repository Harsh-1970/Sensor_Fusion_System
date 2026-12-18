/**
 * Application Constants
 */

// API Configuration
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  API_PREFIX: import.meta.env.VITE_API_PREFIX || '/api/v1',
  WS_URL: import.meta.env.VITE_WS_URL || 'ws://localhost:8000',
  TIMEOUT: 30000,
}

// App Configuration
export const APP_CONFIG = {
  NAME: import.meta.env.VITE_APP_NAME || 'Sensor Fusion Dashboard',
  VERSION: import.meta.env.VITE_APP_VERSION || '1.0.0',
  DEBUG: import.meta.env.VITE_DEBUG === 'true',
}

// Routes
export const ROUTES = {
  HOME: '/',
  LIVE: '/live',
  ANOMALIES: '/anomalies',
  ANOMALY_DETAILS: '/anomalies/:id',
  CLIPS: '/clips',
  CLIP_PLAYER: '/clips/:id',
  SETTINGS: '/settings',
  SYSTEM: '/system',
}

// WebSocket Events
export const WS_EVENTS = {
  FRAME: 'frame',
  ANOMALY: 'anomaly',
  METRICS: 'metrics',
  STATUS: 'status',
  SYSTEM_STATUS: 'system_status',
  SETTINGS_UPDATED: 'settings_updated',
  PONG: 'pong',
}

// Default Settings
export const DEFAULT_SETTINGS = {
  sensitivity: 0.5,
  confidenceThreshold: 0.75,
  clipDuration: 10,
  preRoll: 5,
  alertChannels: ['dashboard'],
  databaseEnabled: true,
}

// Severity Levels
export const SEVERITY = {
  CRITICAL: { value: 'critical', label: 'Critical', threshold: 0.9, color: 'red' },
  HIGH: { value: 'high', label: 'High', threshold: 0.7, color: 'yellow' },
  MEDIUM: { value: 'medium', label: 'Medium', threshold: 0.5, color: 'orange' },
  LOW: { value: 'low', label: 'Low', threshold: 0, color: 'blue' },
}

// Colors
export const COLORS = {
  primary: '#3b82f6',
  secondary: '#8b5cf6',
  success: '#22c55e',
  danger: '#ef4444',
  warning: '#f59e0b',
  info: '#3b82f6',
  dark: {
    900: '#0a0a0f',
    800: '#14141f',
    700: '#1a1a2e',
    600: '#2a2a3e',
    500: '#3a3a5e',
  },
}

// Chart Colors
export const CHART_COLORS = [
  '#3b82f6',
  '#8b5cf6',
  '#22c55e',
  '#ef4444',
  '#f59e0b',
  '#06b6d4',
  '#ec4899',
  '#6366f1',
]

// Time Formats
export const TIME_FORMATS = {
  FULL: 'MMM d, yyyy hh:mm:ss a',
  DATE: 'MMM d, yyyy',
  TIME: 'hh:mm a',
  TIME_SHORT: 'hh:mm',
  DATE_SHORT: 'MMM d',
  RELATIVE: 'relative',
}

// Pagination
export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
}

// Notification Types
export const NOTIFICATION_TYPES = {
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
}

// Feature Flags
export const FEATURES = {
  ENABLE_WEBSOCKET: true,
  ENABLE_REALTIME: true,
  ENABLE_ANIMATIONS: true,
  ENABLE_AUTO_REFRESH: true,
}

// Refresh Intervals (in milliseconds)
export const REFRESH_INTERVALS = {
  METRICS: 5000,
  ANOMALIES: 30000,
  CLIPS: 30000,
  SYSTEM_HEALTH: 30000,
}

// Storage Keys
export const STORAGE_KEYS = {
  THEME: 'sensor-fusion-theme',
  SETTINGS: 'sensor-fusion-settings',
  TOKEN: 'sensor-fusion-token',
  REFRESH_TOKEN: 'sensor-fusion-refresh-token',
}