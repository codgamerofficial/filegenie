'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'

interface BillingHistory {
  id: string
  amount_cents: number
  currency: string
  status: string
  billing_period_start: string
  billing_period_end: string
  created_at: string
}

interface SubscriptionInfo {
  tier: string
  status: string
  current_period_start: string
  current_period_end: string
  cancel_at_period_end: boolean
}

export default function BillingPage() {
  const [billingHistory, setBillingHistory] = useState<BillingHistory[]>([])
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    fetchBillingData()
  }, [])

  const fetchBillingData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }

      // Fetch billing history
      const { data: billing } = await supabase
        .from('billing_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      // Fetch subscription info
      const { data: sub } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .single()

      setBillingHistory(billing || [])
      setSubscription(sub ? {
        tier: sub.tier,
        status: sub.status,
        current_period_start: sub.current_period_start,
        current_period_end: sub.current_period_end,
        cancel_at_period_end: sub.cancel_at_period_end
      } : null)
    } catch (error) {
      console.error('Error fetching billing data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getTierDisplayName = (tier: string) => {
    switch (tier) {
      case 'free': return 'Free'
      case 'pro': return 'Pro'
      case 'enterprise': return 'Enterprise'
      default: return tier
    }
  }

  const getTierPrice = (tier: string) => {
    switch (tier) {
      case 'free': return '$0'
      case 'pro': return '$19'
      case 'enterprise': return '$99'
      default: return '$0'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'text-green-600 bg-green-100'
      case 'pending': return 'text-yellow-600 bg-yellow-100'
      case 'failed': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading billing information...</p>
        </div>
      </div>
    )
  }

  const totalSpent = billingHistory.reduce((sum, bill) => sum + (bill.amount_cents / 100), 0)

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Billing & Subscription</h1>
          <p className="mt-2 text-gray-600">
            Manage your subscription and view billing history
          </p>
        </div>

        {/* Current Subscription */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Current Subscription</h2>

          {subscription ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {getTierDisplayName(subscription.tier)} Plan
                </h3>
                <p className="text-2xl font-bold text-indigo-600 mb-4">
                  {getTierPrice(subscription.tier)}<span className="text-sm text-gray-500">/month</span>
                </p>
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Status:</span>{' '}
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      subscription.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {subscription.status}
                    </span>
                  </p>
                  {subscription.current_period_start && subscription.current_period_end && (
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Current Period:</span>{' '}
                      {formatDate(subscription.current_period_start)} - {formatDate(subscription.current_period_end)}
                    </p>
                  )}
                  {subscription.cancel_at_period_end && (
                    <p className="text-sm text-orange-600">
                      ⚠️ Subscription will cancel at the end of the current period
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-center">
                <div className="space-y-3">
                  <Button className="w-full" variant="outline">
                    Change Plan
                  </Button>
                  <Button className="w-full" variant="outline">
                    Update Payment Method
                  </Button>
                  <Button className="w-full" variant="destructive">
                    Cancel Subscription
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">No active subscription</h3>
              <p className="mt-1 text-sm text-gray-500">
                You're currently on the free plan. Upgrade to access more features.
              </p>
              <div className="mt-6">
                <Button>View Plans</Button>
              </div>
            </div>
          )}
        </div>

        {/* Billing Summary */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Billing Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{billingHistory.length}</p>
              <p className="text-sm text-gray-600">Total Invoices</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">
                {billingHistory.filter(b => b.status === 'paid').length}
              </p>
              <p className="text-sm text-gray-600">Paid Invoices</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-indigo-600">${totalSpent.toFixed(2)}</p>
              <p className="text-sm text-gray-600">Total Spent</p>
            </div>
          </div>
        </div>

        {/* Billing History */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:px-6">
            <h2 className="text-xl font-semibold text-gray-900">Billing History</h2>
            <p className="mt-1 text-sm text-gray-500">
              Your recent invoices and payments
            </p>
          </div>
          <div className="px-4 py-5 sm:px-6">
            {billingHistory.length > 0 ? (
              <div className="space-y-4">
                {billingHistory.map((bill) => (
                  <div key={bill.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          Invoice #{bill.id.slice(-8)}
                        </p>
                        <p className="text-sm text-gray-500">
                          {formatDate(bill.created_at)}
                        </p>
                        {bill.billing_period_start && bill.billing_period_end && (
                          <p className="text-xs text-gray-400">
                            Period: {formatDate(bill.billing_period_start)} - {formatDate(bill.billing_period_end)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          ${(bill.amount_cents / 100).toFixed(2)}
                        </p>
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(bill.status)}`}>
                          {bill.status}
                        </span>
                      </div>
                      <Button variant="outline" size="sm">
                        Download
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No billing history</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Your invoices and payments will appear here
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Back to Dashboard */}
        <div className="mt-8 text-center">
          <Button onClick={() => router.push('/dashboard')} variant="outline">
            Back to Dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}