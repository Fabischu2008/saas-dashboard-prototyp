'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useEffect, useState } from 'react'
import CryptoIcon from './CryptoIcon'

interface ChartData {
  date: string
  bitcoin?: number
  ethereum?: number
  solana?: number
}

interface CryptoChartProps {
  days?: number
  currentPrices?: {
    bitcoin?: { price: number; change_24h: number }
    ethereum?: { price: number; change_24h: number }
    solana?: { price: number; change_24h: number }
  }
}

export default function CryptoChart({ days: initialDays = 7, currentPrices }: CryptoChartProps) {
  const [chartData, setChartData] = useState<ChartData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedDays, setSelectedDays] = useState(initialDays)
  const [selectedCoin, setSelectedCoin] = useState<'bitcoin' | 'ethereum' | 'solana'>('bitcoin')

  useEffect(() => {
    const fetchChartData = async () => {
      setIsLoading(true)
      try {
        // Hole nur Daten für die ausgewählte Coin
        const response = await fetch(`/api/crypto/history?coin=${selectedCoin}&days=${selectedDays}`)
        const result = await response.json()

        if (!result || !result.data || !Array.isArray(result.data)) {
          console.warn(`No data for ${selectedCoin}`)
          setChartData([])
          return
        }

        // Formatiere die Daten für den Chart
        const formattedData = result.data.map((point: { date: string; price: number; timestamp?: number }) => {
          const chartPoint: ChartData = {
            date: point.date,
          }
          
          // Setze nur die ausgewählte Coin
          if (selectedCoin === 'bitcoin') chartPoint.bitcoin = point.price
          if (selectedCoin === 'ethereum') chartPoint.ethereum = point.price
          if (selectedCoin === 'solana') chartPoint.solana = point.price
          
          return chartPoint
        })

        // Sortiere nach Timestamp falls verfügbar
        const sortedData = formattedData.sort((a: any, b: any) => {
          const aTime = a.timestamp || new Date(a.date).getTime()
          const bTime = b.timestamp || new Date(b.date).getTime()
          return aTime - bTime
        })

        setChartData(sortedData)
      } catch (error) {
        console.error('Error fetching chart data:', error)
        setChartData([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchChartData()
  }, [selectedDays, selectedCoin])

  const timeframes = [
    { label: '24h', days: 1 },
    { label: '30d', days: 30 },
  ]

  const coins = [
    { id: 'bitcoin' as const, name: 'Bitcoin' },
    { id: 'ethereum' as const, name: 'Ethereum' },
    { id: 'solana' as const, name: 'Solana' },
  ]

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 dark:bg-gray-800 rounded-xl">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Lade Chart-Daten...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            Preis-Entwicklung
          </h3>
          
          {/* Current Price & Change Display */}
          {currentPrices && currentPrices[selectedCoin] && (
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  ${currentPrices[selectedCoin]!.price.toLocaleString(undefined, { 
                    minimumFractionDigits: currentPrices[selectedCoin]!.price < 1 ? 4 : 2, 
                    maximumFractionDigits: currentPrices[selectedCoin]!.price < 1 ? 4 : 2 
                  })}
                </p>
                <p className={`text-sm font-semibold ${
                  currentPrices[selectedCoin]!.change_24h >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {currentPrices[selectedCoin]!.change_24h >= 0 ? '+' : ''}
                  {currentPrices[selectedCoin]!.change_24h.toFixed(2)}% (24h)
                </p>
              </div>
            </div>
          )}
        </div>
        
        {/* Coin Navigation */}
        <div className="flex items-center gap-2 mb-4 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          {coins.map((coin) => (
            <button
              key={coin.id}
              onClick={() => setSelectedCoin(coin.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                selectedCoin === coin.id
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              <CryptoIcon coinId={coin.id} className="w-5 h-5" />
              <span>{coin.name}</span>
            </button>
          ))}
        </div>
        
        {/* Timeframe Selector */}
        <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg p-1 w-fit">
          {timeframes.map((timeframe) => (
            <button
              key={timeframe.days}
              onClick={() => setSelectedDays(timeframe.days)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                selectedDays === timeframe.days
                  ? 'bg-green-600 text-white shadow-md'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {timeframe.label}
            </button>
          ))}
        </div>
      </div>
      
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-700" />
          <XAxis 
            dataKey="date" 
            stroke="#6b7280"
            className="dark:stroke-gray-400"
            tick={{ fill: '#6b7280' }}
          />
          <YAxis 
            stroke="#6b7280"
            className="dark:stroke-gray-400"
            tick={{ fill: '#6b7280' }}
            tickFormatter={(value) => {
              if (value >= 1000) {
                return `$${(value / 1000).toFixed(1)}k`
              }
              return `$${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
            }}
            domain={['auto', 'auto']}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
            }}
            formatter={(value: number) => `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          />
          <Legend 
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="line"
          />
          {selectedCoin === 'bitcoin' && (
            <Line 
              type="monotone" 
              dataKey="bitcoin" 
              stroke="#f97316" 
              strokeWidth={3}
              dot={false}
              name="Bitcoin"
              activeDot={{ r: 8 }}
            />
          )}
          {selectedCoin === 'ethereum' && (
            <Line 
              type="monotone" 
              dataKey="ethereum" 
              stroke="#3b82f6" 
              strokeWidth={3}
              dot={false}
              name="Ethereum"
              activeDot={{ r: 8 }}
            />
          )}
          {selectedCoin === 'solana' && (
            <Line 
              type="monotone" 
              dataKey="solana" 
              stroke="#a855f7" 
              strokeWidth={3}
              dot={false}
              name="Solana"
              activeDot={{ r: 8 }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
