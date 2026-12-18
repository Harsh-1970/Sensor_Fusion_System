/**
 * Custom hook for WebSocket connection
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { websocketService } from '../services/websocket'
import { WS_EVENTS } from '../utils/constants'

export const useWebSocket = () => {
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState(null)
  const [error, setError] = useState(null)
  const messageHandlers = useRef(new Map())

  useEffect(() => {
    // Setup WebSocket connection
    websocketService.connect()
    
    // Handle connection status
    const checkConnection = setInterval(() => {
      const connected = websocketService.isConnected()
      setIsConnected(connected)
    }, 1000)

    // Cleanup
    return () => {
      clearInterval(checkConnection)
      websocketService.disconnect()
    }
  }, [])

  const sendMessage = useCallback((type, data) => {
    if (websocketService.isConnected()) {
      websocketService.send({ type, data })
    } else {
      console.warn('WebSocket not connected')
    }
  }, [])

  const subscribe = useCallback((eventType, handler) => {
    if (!messageHandlers.current.has(eventType)) {
      messageHandlers.current.set(eventType, [])
    }
    messageHandlers.current.get(eventType).push(handler)
    
    // Return unsubscribe function
    return () => {
      const handlers = messageHandlers.current.get(eventType)
      if (handlers) {
        const index = handlers.indexOf(handler)
        if (index > -1) {
          handlers.splice(index, 1)
        }
      }
    }
  }, [])

  // Handle incoming messages
  useEffect(() => {
    const handleMessage = (message) => {
      setLastMessage(message)
      
      // Call handlers for specific event types
      if (message.type && messageHandlers.current.has(message.type)) {
        const handlers = messageHandlers.current.get(message.type)
        handlers.forEach(handler => handler(message.data))
      }
      
      // Call generic handlers
      if (messageHandlers.current.has('*')) {
        const handlers = messageHandlers.current.get('*')
        handlers.forEach(handler => handler(message))
      }
    }

    websocketService.onMessage(handleMessage)

    return () => {
      websocketService.offMessage(handleMessage)
    }
  }, [])

  // Commands
  const startSystem = useCallback(() => {
    sendMessage('start')
  }, [sendMessage])

  const stopSystem = useCallback(() => {
    sendMessage('stop')
  }, [sendMessage])

  const getAnomalies = useCallback(() => {
    sendMessage('get_anomalies')
  }, [sendMessage])

  const getMetrics = useCallback(() => {
    sendMessage('get_metrics')
  }, [sendMessage])

  const getStatus = useCallback(() => {
    sendMessage('get_status')
  }, [sendMessage])

  const ping = useCallback(() => {
    sendMessage('ping')
  }, [sendMessage])

  return {
    isConnected,
    lastMessage,
    error,
    sendMessage,
    subscribe,
    startSystem,
    stopSystem,
    getAnomalies,
    getMetrics,
    getStatus,
    ping,
  }
}

export default useWebSocket