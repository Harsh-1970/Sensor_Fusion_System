class WebSocketService {
  constructor() {
    this.ws = null
    this.messageHandlers = []
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 3000
    this.isConnecting = false
    this.shouldReconnect = true
    this.pingInterval = null
    this.lastPongTime = null
    this.pingTimeout = null
    this.isPingWaiting = false
  }

  /**
   * Connect to WebSocket server
   */
  connect() {
    if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
      console.log('WebSocket already connected or connecting')
      return
    }

    this.isConnecting = true
    // Use relative WebSocket URL (proxied by Vite) to avoid CORS
    const wsUrl = import.meta.env.VITE_WS_URL || ''
    
    // If no custom URL is set, use relative path for Vite proxy
    const endpoint = wsUrl ? `${wsUrl}/ws` : '/ws'
    
    console.log(`Connecting to WebSocket: ${endpoint}`)
    
    try {
      this.ws = new WebSocket(endpoint)
      
      this.ws.onopen = this.handleOpen.bind(this)
      this.ws.onmessage = this.handleMessage.bind(this)
      this.ws.onclose = this.handleClose.bind(this)
      this.ws.onerror = this.handleError.bind(this)
    } catch (error) {
      console.error('WebSocket connection error:', error)
      this.isConnecting = false
      this.reconnect()
    }
  }

  /**
   * Handle WebSocket open event
   */
  handleOpen() {
    console.log('WebSocket connected')
    this.isConnecting = false
    this.reconnectAttempts = 0
    this.shouldReconnect = true
    this.isPingWaiting = false
    
    // Start ping to keep connection alive
    this.startPing()
    
    // Notify all handlers
    this.notifyHandlers({
      type: 'connection_status',
      data: { status: 'connected' }
    })
  }

  /**
   * Handle WebSocket message event
   */
  handleMessage(event) {
    try {
      const data = JSON.parse(event.data)
      
      // Handle pong response
      if (data.type === 'pong') {
        this.lastPongTime = Date.now()
        this.isPingWaiting = false
        console.log('Pong received')
        return
      }
      
      // Notify all handlers
      this.messageHandlers.forEach(handler => {
        try {
          handler(data)
        } catch (error) {
          console.error('Error in message handler:', error)
        }
      })
    } catch (error) {
      console.error('WebSocket message parse error:', error)
    }
  }

  /**
   * Handle WebSocket close event
   */
  handleClose(event) {
    console.log(`WebSocket disconnected (code: ${event.code})`)
    this.isConnecting = false
    this.isPingWaiting = false
    this.stopPing()
    
    // Notify handlers
    this.notifyHandlers({
      type: 'connection_status',
      data: { status: 'disconnected', code: event.code }
    })
    
    // Attempt reconnect if not manually closed
    if (this.shouldReconnect && event.code !== 1000) {
      this.reconnect()
    }
  }

  /**
   * Handle WebSocket error event
   */
  handleError(error) {
    console.error('WebSocket error:', error)
    this.isConnecting = false
    this.isPingWaiting = false
    
    // Notify handlers
    this.notifyHandlers({
      type: 'connection_error',
      data: { error: error.message || 'Unknown error' }
    })
  }

  /**
   * Start ping to keep connection alive
   */
  startPing() {
    this.stopPing()
    this.lastPongTime = Date.now()
    this.isPingWaiting = false
    
    // Send ping every 25 seconds
    this.pingInterval = setInterval(() => {
      if (this.isConnected()) {
        // If we sent a ping and didn't get pong in 10 seconds, reconnect
        if (this.isPingWaiting) {
          const timeSincePong = Date.now() - this.lastPongTime
          if (timeSincePong > 10000) {
            console.warn('Ping timeout - reconnecting...')
            this.reconnect()
            return
          }
        }
        
        // Send ping
        this.send({ command: 'ping' })
        this.isPingWaiting = true
        this.lastPongTime = Date.now()
        console.log('Ping sent')
      }
    }, 25000)
  }

  /**
   * Stop ping
   */
  stopPing() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval)
      this.pingInterval = null
    }
    if (this.pingTimeout) {
      clearTimeout(this.pingTimeout)
      this.pingTimeout = null
    }
    this.isPingWaiting = false
  }

  /**
   * Attempt to reconnect with exponential backoff
   */
  reconnect() {
    if (!this.shouldReconnect) {
      console.log('Reconnection disabled')
      return
    }
    
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error(`Max reconnection attempts (${this.maxReconnectAttempts}) reached`)
      this.notifyHandlers({
        type: 'connection_error',
        data: { error: 'Max reconnection attempts reached' }
      })
      return
    }
    
    this.reconnectAttempts++
    const delay = Math.min(this.reconnectDelay * this.reconnectAttempts, 30000)
    
    console.log(`Reconnecting... Attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`)
    
    // Clear any existing connection
    if (this.ws) {
      try {
        this.ws.close()
      } catch (e) {
        // Ignore
      }
      this.ws = null
    }
    this.isConnecting = false
    this.isPingWaiting = false
    
    setTimeout(() => {
      if (this.shouldReconnect) {
        this.connect()
      }
    }, delay)
  }

  /**
   * Check if WebSocket is connected
   */
  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN
  }

  /**
   * Send data through WebSocket
   */
  send(data) {
    if (this.isConnected()) {
      try {
        const message = typeof data === 'string' ? data : JSON.stringify(data)
        this.ws.send(message)
        return true
      } catch (error) {
        console.error('WebSocket send error:', error)
        return false
      }
    } else {
      console.warn('WebSocket not connected - message not sent')
      return false
    }
  }

  /**
   * Send command with optional data
   */
  sendCommand(command, data = null) {
    const message = { command }
    if (data) {
      message.data = data
    }
    return this.send(message)
  }

  /**
   * Register message handler
   */
  onMessage(handler) {
    if (typeof handler !== 'function') {
      console.error('Handler must be a function')
      return
    }
    this.messageHandlers.push(handler)
  }

  /**
   * Remove message handler
   */
  offMessage(handler) {
    const index = this.messageHandlers.indexOf(handler)
    if (index > -1) {
      this.messageHandlers.splice(index, 1)
    }
  }

  /**
   * Notify all handlers with data
   */
  notifyHandlers(data) {
    this.messageHandlers.forEach(handler => {
      try {
        handler(data)
      } catch (error) {
        console.error('Error in message handler:', error)
      }
    })
  }

  /**
   * Disconnect WebSocket
   */
  disconnect() {
    this.shouldReconnect = false
    this.stopPing()
    this.isPingWaiting = false
    
    if (this.ws) {
      try {
        this.ws.close(1000, 'Normal closure')
      } catch (error) {
        console.error('Error closing WebSocket:', error)
      }
      this.ws = null
    }
    
    this.isConnecting = false
    console.log('WebSocket disconnected manually')
  }

  /**
   * Reconnect WebSocket (force)
   */
  forceReconnect() {
    console.log('Forcing reconnection...')
    this.shouldReconnect = true
    this.reconnectAttempts = 0
    this.isPingWaiting = false
    this.disconnect()
    setTimeout(() => {
      this.connect()
    }, 1000)
  }

  /**
   * Get connection status
   */
  getStatus() {
    if (this.isConnected()) {
      return 'connected'
    } else if (this.isConnecting) {
      return 'connecting'
    } else {
      return 'disconnected'
    }
  }

  /**
   * Get connection statistics
   */
  getStats() {
    return {
      status: this.getStatus(),
      reconnectAttempts: this.reconnectAttempts,
      maxReconnectAttempts: this.maxReconnectAttempts,
      handlers: this.messageHandlers.length,
      isConnecting: this.isConnecting,
      isPingWaiting: this.isPingWaiting
    }
  }
}

// Create singleton instance
export const websocketService = new WebSocketService()

// Export commands for easy use
export const WebSocketCommands = {
  START: 'start',
  STOP: 'stop',
  GET_ANOMALIES: 'get_anomalies',
  GET_METRICS: 'get_metrics',
  GET_STATUS: 'get_status',
  PING: 'ping',
}