'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface AnalyticsData {
  totalConversions: number
  successfulConversions: number
  failedConversions: number
  averageProcessingTime: number
  popularConversionTypes: Record<string, number>
  dailyUsage: Array<{ date: string; count: number }>
  monthlySpending: Array<{ month: string; amount: number }>
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')
  const router = useRouter()

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }

      // Calculate date range
      const endDate = new Date()
      const startDate = new Date()
      const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90
      startDate.setDate(startDate.getDate() - days)

      // Fetch conversions data
      const { data: conversions } = await supabase
        .from('conversions')
        .select('*')
        .eq('user_id', user.id)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())
        .order('created_at', { ascending: false })

      // Fetch billing data
      const { data: billing } = await supabase
        .from('billing_history')
        .select('*')
        .eq('user_id', user.id)
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false })

      // Process analytics data
      const totalConversions = conversions?.length || 0
      const successfulConversions = conversions?.filter(c => c.status === 'completed').length || 0
      const failedConversions = conversions?.filter(c => c.status === 'failed').length || 0

      const completedConversions = conversions?.filter(c => c.status === 'completed' && c.processing_time_seconds) || []
      const averageProcessingTime = completedConversions.length > 0
        ? completedConversions.reduce((sum, c) => sum + c.processing_time_seconds, 0) / completedConversions.length
        : 0

      // Popular conversion types
      const popularConversionTypes = conversions?.reduce((acc, conversion) => {
        acc[conversion.conversion_type] = (acc[conversion.conversion_type] || 0) + 1
        return acc
      }, {} as Record<string, number>) || {}

      // Daily usage
      const dailyUsage = []
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        const dateStr = date.toISOString().split('T')[0]
        const count = conversions?.filter(c =>
          c.created_at.split('T')[0] === dateStr
        ).length || 0
        dailyUsage.push({ date: dateStr, count })
      }

      // Monthly spending
      const monthlySpending = billing?.reduce((acc, bill) => {
        const month = new Date(bill.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
        acc[month] = (acc[month] || 0) + (bill.amount_cents / 100)
        return acc
      }, {} as Record<string, number>) || {}

      const monthlySpendingArray = Object.entries(monthlySpending).map(([month, amount]) => ({
        month,
        amount
      }))

      setAnalytics({
        totalConversions,
        successfulConversions,
        failedConversions,
        averageProcessingTime,
        popularConversionTypes,
        dailyUsage,
        monthlySpending: monthlySpendingArray
      })
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
            <Select value={timeRange} onValueChange={(value: '7d' | '30d' | '90d') => setTimeRange(value)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {analytics && (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <svg className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Conversions
                        </dt>
                        <dd className="text-lg font-medium text-gray-900">
                          {analytics.totalConversions}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Success Rate
                        </dt>
                        <dd className="text-lg font-medium text-gray-900">
                          {analytics.totalConversions > 0
                            ? Math.round((analytics.successfulConversions / analytics.totalConversions) * 100)
                            : 0}%
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Failed Conversions
                        </dt>
                        <dd className="text-lg font-medium text-gray-900">
                          {analytics.failedConversions}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Avg Processing Time
                        </dt>
                        <dd className="text-lg font-medium text-gray-900">
                          {analytics.averageProcessingTime.toFixed(1)}s
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Popular Conversion Types */}
              <div className="bg-white shadow rounded-lg">
                <div className="px-4 py-5 sm:px-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">
                    Popular Conversion Types
                  </h3>
                </div>
                <div className="px-4 py-5 sm:px-6">
                  {Object.keys(analytics.popularConversionTypes).length > 0 ? (
                    <div className="space-y-3">
                      {Object.entries(analytics.popularConversionTypes)
                        .sort(([,a], [,b]) => b - a)
                        .slice(0, 10)
                        .map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-600 capitalize">
                            {type.replace(/_/g, ' ')}
                          </span>
                          <div className="flex items-center space-x-2">
                            <div className="w-24 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-indigo-600 h-2 rounded-full"
                                style={{
                                  width: `${(count / Math.max(...Object.values(analytics.popularConversionTypes))) * 100}%`
                                }}
                              />
                            </div>
                            <span className="text-sm text-gray-900 w-8 text-right">{count}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">No conversion data available</p>
                  )}
                </div>
              </div>

              {/* Daily Usage Chart */}
              <div className="bg-white shadow rounded-lg">
                <div className="px-4 py-5 sm:px-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">
                    Daily Usage
                  </h3>
                </div>
                <div className="px-4 py-5 sm:px-6">
                  <div className="h-64 flex items-end space-x-1">
                    {analytics.dailyUsage.map((day, index) => {
                      const maxCount = Math.max(...analytics.dailyUsage.map(d => d.count))
                      const height = maxCount > 0 ? (day.count / maxCount) * 100 : 0

                      return (
                        <div key={day.date} className="flex-1 flex flex-col items-center">
                          <div
                            className="w-full bg-indigo-600 rounded-t"
                            style={{ height: `${Math.max(height, 2)}%` }}
                          />
                          <span className="text-xs text-gray-500 mt-1">
                            {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Spending */}
            {analytics.monthlySpending.length > 0 && (
              <div className="mt-8 bg-white shadow rounded-lg">
                <div className="px-4 py-5 sm:px-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">
                    Monthly Spending
                  </h3>
                </div>
                <div className="px-4 py-5 sm:px-6">
                  <div className="space-y-3">
                    {analytics.monthlySpending.map((month) => (
                      <div key={month.month} className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">
                          {month.month}
                        </span>
                        <span className="text-sm text-gray-900">
                          ${month.amount.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Back to Dashboard */}
            <div className="mt-8 text-center">
              <Button onClick={() => router.push('/dashboard')} variant="outline">
                Back to Dashboard
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}