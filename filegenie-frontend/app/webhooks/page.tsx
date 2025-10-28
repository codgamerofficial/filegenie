'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Webhook {
  id: string
  name: string
  url: string
  events: string[]
  is_active: boolean
  created_at: string
  last_triggered_at: string | null
}

const availableEvents = [
  { id: 'conversion_completed', name: 'Conversion Completed' },
  { id: 'conversion_failed', name: 'Conversion Failed' },
  { id: 'batch_completed', name: 'Batch Processing Completed' },
  { id: 'batch_failed', name: 'Batch Processing Failed' },
  { id: 'file_uploaded', name: 'File Uploaded' },
  { id: 'subscription_changed', name: 'Subscription Changed' },
]

export default function WebhooksPage() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([])
  const [newWebhook, setNewWebhook] = useState({
    name: '',
    url: '',
    events: [] as string[]
  })
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const router = useRouter()

  useEffect(() => {
    fetchWebhooks()
  }, [])

  const fetchWebhooks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }

      // In a real implementation, webhooks would be stored in the database
      // For now, we'll simulate with localStorage
      const storedWebhooks = localStorage.getItem(`webhooks_${user.id}`)
      if (storedWebhooks) {
        setWebhooks(JSON.parse(storedWebhooks))
      }
    } catch (error) {
      console.error('Error fetching webhooks:', error)
    } finally {
      setLoading(false)
    }
  }

  const createWebhook = async () => {
    if (!newWebhook.name.trim() || !newWebhook.url.trim() || newWebhook.events.length === 0) {
      alert('Please fill in all fields and select at least one event')
      return
    }

    setCreating(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const webhook: Webhook = {
        id: `wh_${Date.now()}`,
        name: newWebhook.name.trim(),
        url: newWebhook.url.trim(),
        events: newWebhook.events,
        is_active: true,
        created_at: new Date().toISOString(),
        last_triggered_at: null
      }

      const updatedWebhooks = [...webhooks, webhook]
      setWebhooks(updatedWebhooks)

      // Store in localStorage (in production, this would be in the database)
      localStorage.setItem(`webhooks_${user.id}`, JSON.stringify(updatedWebhooks))

      setNewWebhook({ name: '', url: '', events: [] })
    } catch (error) {
      console.error('Error creating webhook:', error)
      alert('Failed to create webhook')
    } finally {
      setCreating(false)
    }
  }

  const toggleWebhook = async (webhookId: string, isActive: boolean) => {
    const updatedWebhooks = webhooks.map(wh =>
      wh.id === webhookId ? { ...wh, is_active: !isActive } : wh
    )
    setWebhooks(updatedWebhooks)

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      localStorage.setItem(`webhooks_${user.id}`, JSON.stringify(updatedWebhooks))
    }
  }

  const deleteWebhook = async (webhookId: string) => {
    if (!confirm('Are you sure you want to delete this webhook?')) {
      return
    }

    const updatedWebhooks = webhooks.filter(wh => wh.id !== webhookId)
    setWebhooks(updatedWebhooks)

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      localStorage.setItem(`webhooks_${user.id}`, JSON.stringify(updatedWebhooks))
    }
  }

  const testWebhook = async (webhook: Webhook) => {
    try {
      const testPayload = {
        event: 'test',
        timestamp: new Date().toISOString(),
        data: {
          message: 'This is a test webhook from FileGenie',
          webhook_id: webhook.id,
          webhook_name: webhook.name
        }
      }

      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'FileGenie-Webhook/1.0'
        },
        body: JSON.stringify(testPayload)
      })

      if (response.ok) {
        alert('Webhook test successful!')
      } else {
        alert(`Webhook test failed: ${response.status} ${response.statusText}`)
      }
    } catch (error) {
      alert(`Webhook test failed: ${error}`)
    }
  }

  const handleEventToggle = (eventId: string) => {
    setNewWebhook(prev => ({
      ...prev,
      events: prev.events.includes(eventId)
        ? prev.events.filter(e => e !== eventId)
        : [...prev.events, eventId]
    }))
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading webhooks...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Webhooks</h1>
          <p className="mt-2 text-gray-600">
            Get real-time notifications when conversions complete or other events occur
          </p>
        </div>

        {/* Create New Webhook */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Create Webhook</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Webhook Name
              </label>
              <Input
                value={newWebhook.name}
                onChange={(e) => setNewWebhook(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Slack Notifications"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Webhook URL
              </label>
              <Input
                value={newWebhook.url}
                onChange={(e) => setNewWebhook(prev => ({ ...prev, url: e.target.value }))}
                placeholder="https://your-app.com/webhook"
                type="url"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Events to Monitor
              </label>
              <div className="grid grid-cols-2 gap-2">
                {availableEvents.map(event => (
                  <label key={event.id} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={newWebhook.events.includes(event.id)}
                      onChange={() => handleEventToggle(event.id)}
                      className="rounded"
                    />
                    <span className="text-sm">{event.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <Button
              onClick={createWebhook}
              disabled={creating || !newWebhook.name.trim() || !newWebhook.url.trim() || newWebhook.events.length === 0}
            >
              {creating ? 'Creating...' : 'Create Webhook'}
            </Button>
          </div>
        </div>

        {/* Webhooks List */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:px-6">
            <h2 className="text-xl font-semibold text-gray-900">Your Webhooks</h2>
            <p className="mt-1 text-sm text-gray-500">
              Manage your webhook endpoints and monitor their activity
            </p>
          </div>
          <div className="px-4 py-5 sm:px-6">
            {webhooks.length > 0 ? (
              <div className="space-y-4">
                {webhooks.map((webhook) => (
                  <div key={webhook.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-sm font-medium text-gray-900">{webhook.name}</h3>
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          webhook.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {webhook.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <div className="mt-1 text-sm text-gray-500">
                        <p className="truncate max-w-md">{webhook.url}</p>
                        <p>Events: {webhook.events.join(', ')}</p>
                        <p>Created: {new Date(webhook.created_at).toLocaleDateString()}</p>
                        {webhook.last_triggered_at && (
                          <p>Last triggered: {new Date(webhook.last_triggered_at).toLocaleDateString()}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => testWebhook(webhook)}
                      >
                        Test
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleWebhook(webhook.id, webhook.is_active)}
                      >
                        {webhook.is_active ? 'Disable' : 'Enable'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteWebhook(webhook.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No webhooks</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Create your first webhook to receive real-time notifications
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Integration Examples */}
        <div className="mt-8 bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Integration Examples</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">Slack</h3>
              <p className="text-sm text-gray-600 mb-2">
                Get notifications in your Slack channels
              </p>
              <code className="text-xs bg-gray-100 p-1 rounded">
                https://hooks.slack.com/services/...
              </code>
            </div>

            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">Discord</h3>
              <p className="text-sm text-gray-600 mb-2">
                Send updates to Discord channels
              </p>
              <code className="text-xs bg-gray-100 p-1 rounded">
                https://discord.com/api/webhooks/...
              </code>
            </div>

            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">Zapier</h3>
              <p className="text-sm text-gray-600 mb-2">
                Connect with 3000+ apps via Zapier
              </p>
              <code className="text-xs bg-gray-100 p-1 rounded">
                https://hooks.zapier.com/hooks/...
              </code>
            </div>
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