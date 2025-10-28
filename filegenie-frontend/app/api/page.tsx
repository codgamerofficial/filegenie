'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

interface ApiKey {
  id: string
  name: string
  key_hash: string
  permissions: string[]
  last_used_at: string | null
  created_at: string
  is_active: boolean
}

export default function ApiPage() {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [newKeyName, setNewKeyName] = useState('')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const router = useRouter()

  useEffect(() => {
    fetchApiKeys()
  }, [])

  const fetchApiKeys = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }

      const { data } = await supabase
        .from('api_keys')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      setApiKeys(data || [])
    } catch (error) {
      console.error('Error fetching API keys:', error)
    } finally {
      setLoading(false)
    }
  }

  const createApiKey = async () => {
    if (!newKeyName.trim()) return

    setCreating(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Generate a new API key (in a real implementation, this would be done server-side)
      const newKey = `fg_${Math.random().toString(36).substring(2)}${Date.now().toString(36)}`

      const { data, error } = await supabase
        .from('api_keys')
        .insert({
          user_id: user.id,
          name: newKeyName.trim(),
          key_hash: await hashKey(newKey), // In production, hash server-side
          permissions: ['read', 'convert'],
          is_active: true
        })
        .select()
        .single()

      if (error) throw error

      // Show the actual key to the user (only once)
      alert(`Your new API key: ${newKey}\n\nPlease save this key securely. It will not be shown again.`)

      setNewKeyName('')
      fetchApiKeys()
    } catch (error) {
      console.error('Error creating API key:', error)
      alert('Failed to create API key')
    } finally {
      setCreating(false)
    }
  }

  const hashKey = async (key: string): Promise<string> => {
    const encoder = new TextEncoder()
    const data = encoder.encode(key)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  }

  const toggleApiKey = async (keyId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('api_keys')
        .update({ is_active: !isActive })
        .eq('id', keyId)

      if (error) throw error

      fetchApiKeys()
    } catch (error) {
      console.error('Error toggling API key:', error)
    }
  }

  const deleteApiKey = async (keyId: string) => {
    if (!confirm('Are you sure you want to delete this API key? This action cannot be undone.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('api_keys')
        .delete()
        .eq('id', keyId)

      if (error) throw error

      fetchApiKeys()
    } catch (error) {
      console.error('Error deleting API key:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading API settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">API Integration</h1>
          <p className="mt-2 text-gray-600">
            Manage API keys and automate your workflows
          </p>
        </div>

        {/* API Documentation */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">API Documentation</h2>
          <div className="prose max-w-none">
            <p className="text-gray-600 mb-4">
              Use our REST API to integrate FileGenie into your applications and automate file processing workflows.
            </p>

            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <h3 className="text-lg font-medium mb-2">Base URL</h3>
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                https://api.filegenie.com/v1
              </code>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <h3 className="text-lg font-medium mb-2">Authentication</h3>
              <p className="text-sm text-gray-600 mb-2">
                Include your API key in the Authorization header:
              </p>
              <code className="text-sm bg-gray-100 px-2 py-1 rounded block">
                Authorization: Bearer your_api_key_here
              </code>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Generate Image</h4>
                <code className="text-xs text-blue-800">
                  POST /generate/image
                </code>
                <p className="text-xs text-blue-700 mt-1">
                  Create AI-generated images from text prompts
                </p>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-medium text-green-900 mb-2">Convert File</h4>
                <code className="text-xs text-green-800">
                  POST /convert
                </code>
                <p className="text-xs text-green-700 mt-1">
                  Convert files between different formats
                </p>
              </div>

              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <h4 className="font-medium text-purple-900 mb-2">Batch Process</h4>
                <code className="text-xs text-purple-800">
                  POST /batch
                </code>
                <p className="text-xs text-purple-700 mt-1">
                  Process multiple files in a single request
                </p>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <h4 className="font-medium text-orange-900 mb-2">Get Status</h4>
                <code className="text-xs text-orange-800">
                  GET /conversions/:id
                </code>
                <p className="text-xs text-orange-700 mt-1">
                  Check the status of a conversion job
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Create New API Key */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Create API Key</h2>
          <div className="flex space-x-4">
            <Input
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Enter a name for your API key"
              className="flex-1"
            />
            <Button
              onClick={createApiKey}
              disabled={creating || !newKeyName.trim()}
            >
              {creating ? 'Creating...' : 'Create Key'}
            </Button>
          </div>
          <p className="text-sm text-gray-500 mt-2">
            API keys are used to authenticate your requests. Keep them secure and don't share them publicly.
          </p>
        </div>

        {/* API Keys List */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:px-6">
            <h2 className="text-xl font-semibold text-gray-900">Your API Keys</h2>
            <p className="mt-1 text-sm text-gray-500">
              Manage your API keys and their permissions
            </p>
          </div>
          <div className="px-4 py-5 sm:px-6">
            {apiKeys.length > 0 ? (
              <div className="space-y-4">
                {apiKeys.map((key) => (
                  <div key={key.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-sm font-medium text-gray-900">{key.name}</h3>
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          key.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {key.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <div className="mt-1 text-sm text-gray-500">
                        <p>Created: {new Date(key.created_at).toLocaleDateString()}</p>
                        {key.last_used_at && (
                          <p>Last used: {new Date(key.last_used_at).toLocaleDateString()}</p>
                        )}
                      </div>
                      <div className="mt-2">
                        <p className="text-xs text-gray-600">
                          Permissions: {key.permissions.join(', ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleApiKey(key.id, key.is_active)}
                      >
                        {key.is_active ? 'Disable' : 'Enable'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteApiKey(key.id)}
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No API keys</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Create your first API key to start integrating with FileGenie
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