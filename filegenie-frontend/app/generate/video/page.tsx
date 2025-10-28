'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function GenerateVideoPage() {
  const [script, setScript] = useState('')
  const [duration, setDuration] = useState(30)
  const [style, setStyle] = useState('professional')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<any>(null)
  const router = useRouter()

  const handleGenerate = async () => {
    if (!script.trim()) {
      setError('Please enter a video script')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await apiClient.generateVideo(script, {
        duration,
        style
      })
      setResult(response)

      // Poll for status updates
      const pollStatus = async () => {
        try {
          const status = await apiClient.getConversionStatus(response.id)
          setResult(status)

          if (status.status === 'completed') {
            // Success
          } else if (status.status === 'failed') {
            setError(status.error || 'Generation failed')
          } else if (status.status === 'processing') {
            setTimeout(pollStatus, 3000) // Poll every 3 seconds for video (slower)
          }
        } catch (err) {
          setError('Failed to check status')
        }
      }

      setTimeout(pollStatus, 3000)
    } catch (err: any) {
      setError(err.message || 'Generation failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Generate Video from Script</h1>
          <p className="mt-2 text-gray-600">
            Create AI-powered videos from your text scripts with voiceover and visuals
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">
            {/* Script Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Video Script
              </label>
              <Textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="Write your video script here. Describe scenes, actions, and dialogue..."
                className="min-h-[200px]"
                maxLength={10000}
              />
              <p className="text-xs text-gray-500 mt-1">
                {script.length}/10,000 characters
              </p>
            </div>

            {/* Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration (seconds)
                </label>
                <Input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value) || 30)}
                  min={10}
                  max={300}
                  className="w-full"
                />
                <p className="text-xs text-gray-500 mt-1">
                  10-300 seconds
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Style
                </label>
                <Select value={style} onValueChange={setStyle}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="educational">Educational</SelectItem>
                    <SelectItem value="entertainment">Entertainment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Help Text */}
            <div className="bg-amber-50 border border-amber-200 rounded p-4">
              <h4 className="text-sm font-medium text-amber-800 mb-2">Video Generation Tips</h4>
              <ul className="text-xs text-amber-700 space-y-1">
                <li>• Be descriptive about scenes, actions, and emotions</li>
                <li>• Include dialogue and narration in your script</li>
                <li>• Video generation may take several minutes</li>
                <li>• Higher quality videos require more processing time</li>
              </ul>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {/* Generate Button */}
            <div className="flex justify-center">
              <Button
                onClick={handleGenerate}
                disabled={loading || !script.trim()}
                size="lg"
                className="px-8"
              >
                {loading ? 'Generating Video...' : 'Generate Video'}
              </Button>
            </div>
          </div>
        </div>

        {/* Result Display */}
        {result && (
          <div className="mt-8 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Generation Result</h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Status:</span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  result.status === 'completed'
                    ? 'bg-green-100 text-green-800'
                    : result.status === 'processing'
                    ? 'bg-yellow-100 text-yellow-800'
                    : result.status === 'failed'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {result.status}
                </span>
              </div>

              {result.status === 'processing' && (
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>Progress</span>
                    <span>{result.progress || 0}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${result.progress || 0}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Video generation typically takes 2-5 minutes. Please wait...
                  </p>
                </div>
              )}

              {result.status === 'completed' && result.result_url && (
                <div className="text-center">
                  <div className="bg-gray-50 rounded-lg p-8 mb-4">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <p className="mt-2 text-sm text-gray-600">
                      Video generated successfully
                    </p>
                  </div>
                  <div className="space-x-4">
                    <Button asChild>
                      <a href={result.result_url} download target="_blank" rel="noopener noreferrer">
                        Download Video
                      </a>
                    </Button>
                    <Button variant="outline" onClick={() => router.push('/dashboard')}>
                      Back to Dashboard
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}