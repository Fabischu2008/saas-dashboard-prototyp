'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Activity, Users, TrendingUp, DollarSign, Zap, Clock, Cloud, CloudRain, Sun, Wind, Droplets, RefreshCw, ArrowUp, ArrowDown, TrendingDown, Calendar } from 'lucide-react'
import CryptoIcon from '@/components/CryptoIcon'
import CryptoChart from '@/components/CryptoChart'

interface Metric {
  id: string
  name: string
  value: number
  change: number
  timestamp: string
}

interface LiveEvent {
  id: string
  type: string
  message: string
  timestamp: string
}

interface WeatherData {
  id: string
  city: string
  temperature: number
  description: string
  humidity: number
  wind_speed: number
  icon: string
  timestamp: string
}

interface CryptoData {
  id: string
  coin_id: string
  coin_name: string
  price: number
  change_24h: number
  change_7d?: number
  change_30d?: number
  change_1y?: number
  volume_24h: number
  timestamp: string
}

export default function Dashboard() {
  const [metrics, setMetrics] = useState<Metric[]>([])
  const [liveEvents, setLiveEvents] = useState<LiveEvent[]>([])
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [cryptoData, setCryptoData] = useState<CryptoData[]>([])
  const [isConnected] = useState(true) // Immer verbunden
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())
  const [isFetching, setIsFetching] = useState(false)

  useEffect(() => {
    // Initial fetch
    fetchMetrics()
    fetchLiveEvents()
    fetchWeatherData()
    fetchCryptoData()
    
    // Hole auch direkt Crypto-Daten beim Start (falls Supabase leer ist)
    fetch('/api/crypto')
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data) && cryptoData.length === 0) {
          const convertedData: CryptoData[] = data.map((coin: any) => ({
            id: coin.id,
            coin_id: coin.id,
            coin_name: coin.name,
            price: coin.price,
            change_24h: coin.change24h,
            change_7d: coin.change7d,
            change_30d: coin.change30d,
            change_1y: coin.change1y,
            volume_24h: coin.volume24h,
            timestamp: coin.timestamp,
          }))
          setCryptoData(convertedData)
        }
      })
      .catch(err => console.log('Direct crypto fetch failed:', err))

    // Real-time subscription for metrics
    const metricsChannel = supabase
      .channel('metrics-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'metrics',
        },
        (payload) => {
          console.log('Metrics update:', payload)
          fetchMetrics()
          setLastUpdate(new Date())
        }
      )
      .subscribe()

    // Real-time subscription for live events
    const eventsChannel = supabase
      .channel('events-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'live_events',
        },
        (payload) => {
          console.log('Event update:', payload)
          fetchLiveEvents()
        }
      )
      .subscribe()

    // Real-time subscription for weather
    const weatherChannel = supabase
      .channel('weather-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'weather_data',
        },
        (payload) => {
          console.log('Weather update:', payload)
          fetchWeatherData()
          setLastUpdate(new Date())
        }
      )
      .subscribe()

    // Real-time subscription for crypto
    const cryptoChannel = supabase
      .channel('crypto-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'crypto_data',
        },
        (payload) => {
          console.log('Crypto update:', payload)
          fetchCryptoData()
          setLastUpdate(new Date())
        }
      )
      .subscribe()

    // Automatische Updates alle 5 Minuten
    const autoUpdateInterval = setInterval(() => {
      fetchExternalData()
    }, 5 * 60 * 1000) // 5 Minuten

    return () => {
      supabase.removeChannel(metricsChannel)
      supabase.removeChannel(eventsChannel)
      supabase.removeChannel(weatherChannel)
      supabase.removeChannel(cryptoChannel)
      clearInterval(autoUpdateInterval)
    }
  }, [])

  const fetchMetrics = async () => {
    try {
      const { data, error } = await supabase
        .from('metrics')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(4)

      if (error) throw error
      if (data) setMetrics(data)
    } catch (error) {
      console.error('Error fetching metrics:', error)
    }
  }

  const fetchLiveEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('live_events')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(10)

      if (error) throw error
      if (data) setLiveEvents(data)
    } catch (error) {
      console.error('Error fetching events:', error)
    }
  }

  const fetchWeatherData = async () => {
    try {
      const { data, error } = await supabase
        .from('weather_data')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      if (data) setWeatherData(data)
    } catch (error) {
      console.error('Error fetching weather:', error)
    }
  }

  const fetchCryptoData = async () => {
    try {
      // Versuche zuerst von Supabase
      const { data, error } = await supabase
        .from('crypto_data')
        .select('*')
        .order('timestamp', { ascending: false })

      if (error) throw error
      if (data && data.length > 0) {
        // Neueste Daten pro Coin
        const latestByCoin = new Map<string, CryptoData>()
        data.forEach((coin) => {
          if (!latestByCoin.has(coin.coin_id)) {
            latestByCoin.set(coin.coin_id, coin)
          }
        })
        setCryptoData(Array.from(latestByCoin.values()))
      } else {
        // Falls keine Daten in Supabase, hole direkt von der API
        const response = await fetch('/api/crypto')
        const apiData = await response.json()
        if (apiData && Array.isArray(apiData)) {
          // Konvertiere API Format zu Supabase Format
          const convertedData: CryptoData[] = apiData.map((coin: any) => ({
            id: coin.id,
            coin_id: coin.id,
            coin_name: coin.name,
            price: coin.price,
            change_24h: coin.change24h,
            change_7d: coin.change7d,
            change_30d: coin.change30d,
            change_1y: coin.change1y,
            volume_24h: coin.volume24h,
            timestamp: coin.timestamp,
          }))
          setCryptoData(convertedData)
        }
      }
    } catch (error) {
      console.error('Error fetching crypto:', error)
      // Fallback: Direkt von API holen
      try {
        const response = await fetch('/api/crypto')
        const apiData = await response.json()
        if (apiData && Array.isArray(apiData)) {
          const convertedData: CryptoData[] = apiData.map((coin: any) => ({
            id: coin.id,
            coin_id: coin.id,
            coin_name: coin.name,
            price: coin.price,
            change_24h: coin.change24h,
            change_7d: coin.change7d,
            change_30d: coin.change30d,
            change_1y: coin.change1y,
            volume_24h: coin.volume24h,
            timestamp: coin.timestamp,
          }))
          setCryptoData(convertedData)
        }
      } catch (apiError) {
        console.error('Error fetching crypto from API:', apiError)
      }
    }
  }

  const fetchExternalData = async () => {
    setIsFetching(true)
    try {
      // Hole Crypto-Daten direkt von der API (funktioniert immer)
      const cryptoResponse = await fetch('/api/crypto')
      const cryptoApiData = await cryptoResponse.json()
      if (cryptoApiData && Array.isArray(cryptoApiData)) {
        const convertedData: CryptoData[] = cryptoApiData.map((coin: any) => ({
          id: coin.id,
          coin_id: coin.id,
          coin_name: coin.name,
          price: coin.price,
          change_24h: coin.change24h,
          change_7d: coin.change7d,
          change_30d: coin.change30d,
          change_1y: coin.change1y,
          volume_24h: coin.volume24h,
          timestamp: coin.timestamp,
        }))
        setCryptoData(convertedData)
      }

      // Hole Wetter-Daten direkt von der API
      const weatherResponse = await fetch('/api/weather')
      const weatherApiData = await weatherResponse.json()
      if (weatherApiData && !weatherApiData.error) {
        const convertedWeather: WeatherData = {
          id: 'direct',
          city: weatherApiData.city,
          temperature: weatherApiData.temperature,
          description: weatherApiData.description,
          humidity: weatherApiData.humidity,
          wind_speed: weatherApiData.windSpeed,
          icon: weatherApiData.icon,
          timestamp: weatherApiData.timestamp,
        }
        setWeatherData(convertedWeather)
      }

      // Versuche auch in Supabase zu speichern (falls konfiguriert)
      try {
        const response = await fetch('/api/fetch-external-data')
        const result = await response.json()
        console.log('External data saved to Supabase:', result)
      } catch (supabaseError) {
        console.log('Supabase not available, using direct API data')
      }

      setLastUpdate(new Date())
    } catch (error) {
      console.error('Error fetching external data:', error)
    } finally {
      setIsFetching(false)
    }
  }

  const addTestMetric = async () => {
    const testMetrics = [
      { name: 'Active Users', value: Math.floor(Math.random() * 10000), change: Math.floor(Math.random() * 20) - 10 },
      { name: 'Revenue', value: Math.floor(Math.random() * 100000), change: Math.floor(Math.random() * 30) - 15 },
      { name: 'API Calls', value: Math.floor(Math.random() * 1000000), change: Math.floor(Math.random() * 25) - 12 },
      { name: 'Response Time', value: Math.floor(Math.random() * 500), change: Math.floor(Math.random() * 15) - 7 },
    ]

    const randomMetric = testMetrics[Math.floor(Math.random() * testMetrics.length)]
    
    const { error } = await supabase
      .from('metrics')
      .insert({
        name: randomMetric.name,
        value: randomMetric.value,
        change: randomMetric.change,
        timestamp: new Date().toISOString(),
      })

    if (error) {
      console.error('Error adding metric:', error)
    }
  }

  const addTestEvent = async () => {
    const eventTypes = ['user_signup', 'payment_received', 'api_error', 'feature_used']
    const messages = [
      'New user registered',
      'Payment processed successfully',
      'API error detected',
      'Feature accessed',
    ]

    const randomIndex = Math.floor(Math.random() * eventTypes.length)

    const { error } = await supabase
      .from('live_events')
      .insert({
        type: eventTypes[randomIndex],
        message: messages[randomIndex],
        timestamp: new Date().toISOString(),
      })

    if (error) {
      console.error('Error adding event:', error)
    }
  }

  const getMetricIcon = (name: string) => {
    if (name.includes('User')) return <Users className="w-6 h-6" />
    if (name.includes('Revenue')) return <DollarSign className="w-6 h-6" />
    if (name.includes('API')) return <Zap className="w-6 h-6" />
    if (name.includes('Time')) return <Clock className="w-6 h-6" />
    return <Activity className="w-6 h-6" />
  }

  const formatValue = (value: number, name: string) => {
    if (name.includes('Revenue')) {
      return `$${value.toLocaleString()}`
    }
    if (name.includes('Time')) {
      return `${value}ms`
    }
    return value.toLocaleString()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                SaaS Dashboard - Prototyp
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Real-time Analytics & Monitoring
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Verbunden
                </span>
              </div>
              {lastUpdate && (
                <span className="text-sm text-gray-500">
                  Letzte Aktualisierung: {lastUpdate.toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {metrics.map((metric) => (
            <div
              key={metric.id}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg text-blue-600 dark:text-blue-400">
                  {getMetricIcon(metric.name)}
                </div>
                <span
                  className={`text-sm font-semibold ${
                    metric.change >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {metric.change >= 0 ? '+' : ''}
                  {metric.change}%
                </span>
              </div>
              <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">
                {metric.name}
              </h3>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {formatValue(metric.value, metric.name)}
              </p>
            </div>
          ))}
        </div>

        {/* Crypto Section - Full Width */}
        <div className="mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-blue-600" />
                Krypto Preise & Entwicklung
              </h2>
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                Live
              </div>
            </div>
            {cryptoData.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {cryptoData.map((coin, index) => {
                  const isPositive24h = coin.change_24h >= 0
                  
                  return (
                    <div
                      key={coin.id}
                      className={`group relative overflow-hidden rounded-xl border-2 transition-all duration-500 hover:shadow-2xl hover:scale-[1.02] ${
                        isPositive24h 
                          ? 'bg-gradient-to-br from-green-50 via-white to-white dark:from-green-900/20 dark:via-gray-800 dark:to-gray-800 border-green-200 dark:border-green-800' 
                          : 'bg-gradient-to-br from-red-50 via-white to-white dark:from-red-900/20 dark:via-gray-800 dark:to-gray-800 border-red-200 dark:border-red-800'
                      }`}
                      style={{ 
                        animationDelay: `${index * 150}ms`,
                        animation: 'fadeInUp 0.6s ease-out'
                      }}
                    >
                      <div className="p-6">
                        {/* Header mit Logo und Name */}
                        <div className="flex items-center gap-4 mb-4">
                          <CryptoIcon coinId={coin.coin_id} className="w-14 h-14" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-xl text-gray-900 dark:text-white">
                                {coin.coin_name}
                              </h3>
                              {isPositive24h ? (
                                <ArrowUp className="w-5 h-5 text-green-600 animate-pulse" />
                              ) : (
                                <ArrowDown className="w-5 h-5 text-red-600 animate-pulse" />
                              )}
                            </div>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                              ${coin.price.toLocaleString(undefined, { 
                                minimumFractionDigits: coin.price < 1 ? 4 : 2, 
                                maximumFractionDigits: coin.price < 1 ? 4 : 2 
                              })}
                            </p>
                          </div>
                        </div>

                        {/* Historische Entwicklung */}
                        <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-gray-500" />
                              <span className="text-sm text-gray-600 dark:text-gray-400">24h</span>
                            </div>
                            <span className={`font-semibold ${isPositive24h ? 'text-green-600' : 'text-red-600'}`}>
                              {isPositive24h ? '+' : ''}{coin.change_24h?.toFixed(2) || '0.00'}%
                            </span>
                          </div>
                          
                          {coin.change_7d !== undefined && (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-gray-500" />
                                <span className="text-sm text-gray-600 dark:text-gray-400">7d</span>
                              </div>
                              <span className={`font-semibold ${coin.change_7d >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {coin.change_7d >= 0 ? '+' : ''}{coin.change_7d.toFixed(2)}%
                              </span>
                            </div>
                          )}
                          
                          {coin.change_30d !== undefined && (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-gray-500" />
                                <span className="text-sm text-gray-600 dark:text-gray-400">30d</span>
                              </div>
                              <span className={`font-semibold ${coin.change_30d >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {coin.change_30d >= 0 ? '+' : ''}{coin.change_30d.toFixed(2)}%
                              </span>
                            </div>
                          )}
                          
                          {coin.change_1y !== undefined && (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-gray-500" />
                                <span className="text-sm text-gray-600 dark:text-gray-400">1y</span>
                              </div>
                              <span className={`font-semibold ${coin.change_1y >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {coin.change_1y >= 0 ? '+' : ''}{coin.change_1y.toFixed(2)}%
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-700 mb-4">
                  <TrendingUp className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500 dark:text-gray-400">
                  Keine Krypto-Daten verfügbar
                </p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                  Klicke auf "Daten aktualisieren"!
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Crypto Chart Section */}
        <div className="mb-8">
          <CryptoChart 
            days={30} 
            currentPrices={cryptoData.length > 0 ? (() => {
              const btc = cryptoData.find(c => c.coin_id === 'bitcoin')
              const eth = cryptoData.find(c => c.coin_id === 'ethereum')
              const sol = cryptoData.find(c => c.coin_id === 'solana')
              
              return {
                ...(btc && { bitcoin: { price: btc.price, change_24h: btc.change_24h } }),
                ...(eth && { ethereum: { price: eth.price, change_24h: eth.change_24h } }),
                ...(sol && { solana: { price: sol.price, change_24h: sol.change_24h } }),
              }
            })() : undefined}
          />
        </div>

        {/* Weather Section - Moved Down */}
        <div className="mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Cloud className="w-6 h-6" />
                Wetter
              </h2>
              {weatherData && (
                <span className="text-xs text-gray-500">
                  {new Date(weatherData.timestamp).toLocaleTimeString()}
                </span>
              )}
            </div>
            {weatherData ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                      {weatherData.temperature}°C
                    </p>
                    <p className="text-gray-600 dark:text-gray-400 capitalize">
                      {weatherData.city} - {weatherData.description}
                    </p>
                  </div>
                  <div className="text-5xl">
                    {weatherData.icon.includes('01') && <Sun className="text-yellow-500" />}
                    {weatherData.icon.includes('02') && <Cloud className="text-gray-400" />}
                    {weatherData.icon.includes('09') || weatherData.icon.includes('10') ? (
                      <CloudRain className="text-blue-500" />
                    ) : null}
                    {!weatherData.icon.includes('01') && !weatherData.icon.includes('02') && 
                     !weatherData.icon.includes('09') && !weatherData.icon.includes('10') && (
                      <Cloud className="text-gray-400" />
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2">
                    <Droplets className="w-5 h-5 text-blue-500" />
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Luftfeuchtigkeit</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{weatherData.humidity}%</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Wind className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Wind</p>
                      <p className="font-semibold text-gray-900 dark:text-white">{weatherData.wind_speed} km/h</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                Keine Wetterdaten verfügbar. Klicke auf "Daten aktualisieren"!
              </p>
            )}
          </div>
        </div>

        {/* Live Events Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Activity className="w-6 h-6" />
                Live Events
              </h2>
              <button
                onClick={addTestEvent}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                Add Test Event
              </button>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {liveEvents.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  No events yet. Click "Add Test Event" to see real-time updates!
                </p>
              ) : (
                liveEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600"
                  >
                    <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                      <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          {event.type}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(event.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {event.message}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Control Panel */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <TrendingUp className="w-6 h-6" />
              Control Panel
            </h2>
            <div className="space-y-4">
              <button
                onClick={fetchExternalData}
                disabled={isFetching}
                className="w-full px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all font-medium shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
                {isFetching ? 'Lädt...' : 'Daten aktualisieren'}
              </button>
              <button
                onClick={addTestMetric}
                className="w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all font-medium shadow-md"
              >
                Add Test Metric
              </button>
              <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                  Real-time Status
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Verbindung:</span>
                    <span className="text-green-600 font-semibold">
                      Aktiv
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Metrics:</span>
                    <span className="text-gray-900 dark:text-white font-semibold">
                      {metrics.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Events:</span>
                    <span className="text-gray-900 dark:text-white font-semibold">
                      {liveEvents.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
