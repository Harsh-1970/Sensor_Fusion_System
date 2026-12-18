import React from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area } from 'recharts'
import { FiTrendingUp, FiTrendingDown, FiMinus } from 'react-icons/fi'

const AnomalyChart = ({ anomalies = [] }) => {
  // Prepare data for chart
  const data = anomalies.length > 0 
    ? anomalies.slice(-20).map((a, i) => ({
        index: i + 1,
        confidence: a.confidence || 0,
      }))
    : [{ index: 1, confidence: 0 }]

  // Calculate trend
  const getTrend = () => {
    if (data.length < 2) return 'neutral'
    const first = data[0]?.confidence || 0
    const last = data[data.length - 1]?.confidence || 0
    if (last > first) return 'up'
    if (last < first) return 'down'
    return 'neutral'
  }

  const trend = getTrend()
  
  const trendConfig = {
    up: { icon: FiTrendingUp, color: 'text-green-400', label: 'Improving' },
    down: { icon: FiTrendingDown, color: 'text-red-400', label: 'Declining' },
    neutral: { icon: FiMinus, color: 'text-gray-400', label: 'Stable' },
  }

  const TrendIcon = trendConfig[trend].icon

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-3 shadow-xl">
          <p className="text-xs text-white/40 mb-1">Anomaly #{label}</p>
          <p className="text-lg font-bold text-white">
            {(payload[0].value * 100).toFixed(1)}%
          </p>
          <p className="text-[10px] text-white/30 mt-0.5">Confidence Score</p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="bg-[#0d0d0d] rounded-xl p-5 border border-white/5 hover:border-white/10 transition-all duration-300">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-white font-medium text-sm">Confidence Trend</h3>
          <p className="text-xs text-white/30 mt-0.5">Anomaly detection confidence over time</p>
        </div>
        <div className="flex items-center space-x-3">
          <div className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${trendConfig[trend].color} bg-white/5`}>
            <TrendIcon size={12} />
            <span>{trendConfig[trend].label}</span>
          </div>
          <div className="flex items-center space-x-1 text-xs text-white/30">
            <FiTrendingUp size={12} />
            <span>{data.length} points</span>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div style={{ width: '100%', height: 220 }}>
        <ResponsiveContainer>
          <LineChart 
            data={data}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            {/* Gradient definition */}
            <defs>
              <linearGradient id="confidenceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ffffff" stopOpacity={0.15}/>
                <stop offset="95%" stopColor="#ffffff" stopOpacity={0}/>
              </linearGradient>
            </defs>

            {/* X Axis */}
            <XAxis 
              dataKey="index" 
              stroke="#2a2a2a" 
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#555555' }}
            />
            
            {/* Y Axis */}
            <YAxis 
              stroke="#2a2a2a" 
              fontSize={11}
              tickLine={false}
              axisLine={false}
              domain={[0, 1]}
              tick={{ fill: '#555555' }}
              tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
            />

            {/* Tooltip */}
            <Tooltip content={<CustomTooltip />} />

            {/* Area under line */}
            <Area
              type="monotone"
              dataKey="confidence"
              stroke="none"
              fill="url(#confidenceGradient)"
              fillOpacity={1}
            />

            {/* Main Line */}
            <Line 
              type="monotone" 
              dataKey="confidence" 
              stroke="#ffffff" 
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5, fill: '#ffffff', stroke: '#0d0d0d', strokeWidth: 2 }}
              animationDuration={800}
              animationEasing="ease-in-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Footer stats */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
        <div className="flex items-center space-x-4 text-xs">
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-white/60" />
            <span className="text-white/40">Confidence</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-white/30" />
            <span className="text-white/30">High (&gt;80%)</span>
          </div>
        </div>
        <div className="text-xs text-white/40">
          Avg: <span className="text-white font-medium">
            {(data.reduce((acc, d) => acc + d.confidence, 0) / data.length * 100).toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  )
}

export default AnomalyChart