'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function GenerateDocumentPage() {
  const [text, setText] = useState('')
  const [format, setFormat] = useState<'docx' | 'pdf'>('docx')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<any>(null)
  const router = useRouter()

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError('Please enter some text')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await apiClient.generateDocument(text, format)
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
            setTimeout(pollStatus, 2000)
          }
        } catch (err) {
          setError('Failed to check status')
        }
      }

      setTimeout(pollStatus, 2000)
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
          <h1 className="text-3xl font-bold text-gray-900">Generate Document from Text</h1>
          <p className="mt-2 text-gray-600">
            Convert your text into professional documents
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">
            {/* Text Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Document Content
              </label>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter your document content here..."
                className="min-h-[200px]"
                maxLength={50000}
              />
              <p className="text-xs text-gray-500 mt-1">
                {text.length}/50,000 characters
              </p>
            </div>

            {/* Format Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Output Format
              </label>
              <Select value={format} onValueChange={(value: 'docx' | 'pdf') => setFormat(value)}>
                <SelectTrigger className="w-full max-w-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="docx">Word Document (.docx)</SelectItem>
                  <SelectItem value="pdf">PDF Document (.pdf)</SelectItem>
                </SelectContent>
              </Select>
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
                disabled={loading || !text.trim()}
                size="lg"
                className="px-8"
              >
                {loading ? 'Generating...' : `Generate ${format.toUpperCase()} Document`}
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
                </div>
              )}

              {result.status === 'completed' && result.result_url && (
                <div className="text-center">
                  <div className="bg-gray-50 rounded-lg p-8 mb-4">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="mt-2 text-sm text-gray-600">
                      Document generated successfully
                    </p>
                  </div>
                  <div className="space-x-4">
                    <Button asChild>
                      <a href={result.result_url} download target="_blank" rel="noopener noreferrer">
                        Download {format.toUpperCase()}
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