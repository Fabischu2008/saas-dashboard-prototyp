import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  try {
    // Wetter-Daten holen - direkt von der internen Route
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const weatherResponse = await fetch(`${baseUrl}/api/weather`, {
      cache: 'no-store',
    })
    
    if (!weatherResponse.ok) {
      throw new Error('Weather API failed')
    }
    const weatherData = await weatherResponse.json()

    // Crypto-Daten holen - direkt von der internen Route
    const cryptoResponse = await fetch(`${baseUrl}/api/crypto`, {
      cache: 'no-store',
    })
    
    if (!cryptoResponse.ok) {
      throw new Error('Crypto API failed')
    }
    const cryptoData = await cryptoResponse.json()

    // In Supabase speichern
    const results = []

    // Wetter-Daten speichern
    if (weatherData && !weatherData.error) {
      const { error: weatherError } = await supabase
        .from('weather_data')
        .insert({
          city: weatherData.city,
          temperature: weatherData.temperature,
          description: weatherData.description,
          humidity: weatherData.humidity,
          wind_speed: weatherData.windSpeed,
          icon: weatherData.icon,
          timestamp: weatherData.timestamp,
        })

      if (weatherError) {
        console.error('Error saving weather:', weatherError)
      } else {
        results.push('Weather data saved')
      }
    }

    // Crypto-Daten speichern
    if (cryptoData && Array.isArray(cryptoData)) {
      for (const coin of cryptoData) {
        const { error: cryptoError } = await supabase
          .from('crypto_data')
          .insert({
            coin_id: coin.id,
            coin_name: coin.name,
            price: coin.price,
            change_24h: coin.change24h,
            volume_24h: coin.volume24h,
            timestamp: coin.timestamp,
          })

        if (cryptoError) {
          console.error('Error saving crypto:', cryptoError)
        }
      }
      results.push(`${cryptoData.length} crypto coins saved`)
    }

    return NextResponse.json({
      success: true,
      message: 'Data fetched and saved',
      results,
    })
  } catch (error) {
    console.error('Error fetching external data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch and save data' },
      { status: 500 }
    )
  }
}
