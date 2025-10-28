'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { FileUpload } from '@/components/ui/file-upload'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function ImageCompressPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [compressionLevel, setCompressionLevel] = useState<'low' | 'medium' | 'high'>('medium')
  const [outputFormat, setOutputFormat] = useState<'jpg' | 'png' | 'webp'>('jpg')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<any>(null)
  const router = useRouter()

  const handleFileSelected = (files: File[]) => {
    setSelectedFile(files[0] || null)
    setError('')
    setResult(null)
  }

  const getCompressionSettings = (level: string) => {
    switch (level) {
      case 'low':
        return { quality: 90, description: 'High quality, minimal compression' }
      case 'medium':
        return { quality: 75, description: 'Balanced quality and file size' }
      case 'high':
        return { quality: 50, description: 'Maximum compression, lower quality' }
      default:
        return { quality: 75, description: 'Balanced quality and file size' }
    }
  }

  const handleCompress = async () => {
    if (!selectedFile) {
      setError('Please select an image file')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const settings = getCompressionSettings(compressionLevel)

      // Upload file first
      const uploadResult = await apiClient.uploadFile(selectedFile, 'image')

      // Then process
      const conversionResult = await apiClient.convertFile(
        uploadResult.id,
        'image',
        'compress',
        {
          quality: settings.quality,
          format: outputFormat
        }
      )

      setResult(conversionResult)

      // Poll for status updates
      const pollStatus = async () => {
        try {
          const status = await apiClient.getConversionStatus(conversionResult.id)
          setResult(status)

          if (status.status === 'completed') {
            // Success
          } else if (status.status === 'failed') {
            setError(status.error || 'Compression failed')
          } else if (status.status === 'processing') {
            setTimeout(pollStatus, 2000)
          }
        } catch (err) {
          setError('Failed to check status')
        }
      }

      setTimeout(pollStatus, 2000)
    } catch (err: any) {
      setError(err.message || 'Compression failed')
    } finally {
      setLoading(false)
    }
  }

  const originalSize = selectedFile ? selectedFile.size : 0
  const settings = getCompressionSettings(compressionLevel)
  const estimatedSavings = Math.round((1 - settings.quality / 100) * 60) // Rough estimate

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Compress Image</h1>
          <p className="mt-2 text-gray-600">
            Reduce file size while maintaining image quality
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">
            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-4">
                Select Image File
              </label>
              <FileUpload
                onFilesSelected={handleFileSelected}
                accept="image/*"
                multiple={false}
                maxSize={20}
              />
            </div>

            {/* Compression Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Compression Level
                </label>
                <Select value={compressionLevel} onValueChange={(value: 'low' | 'medium' | 'high') => setCompressionLevel(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low Compression (90% quality)</SelectItem>
                    <SelectItem value="medium">Medium Compression (75% quality)</SelectItem>
                    <SelectItem value="high">High Compression (50% quality)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Output Format
                </label>
                <Select value={outputFormat} onValueChange={(value: 'jpg' | 'png' | 'webp') => setOutputFormat(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="jpg">JPEG</SelectItem>
                    <SelectItem value="png">PNG</SelectItem>
                    <SelectItem value="webp">WebP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Compression Info */}
            <div className="bg-blue-50 border border-blue-200 rounded p-4">
              <h4 className="text-sm font-medium text-blue-800 mb-2">Compression Settings</h4>
              <p className="text-sm text-blue-700 mb-2">
                <strong>{settings.description}</strong>
              </p>
              <p className="text-xs text-blue-600">
                Quality: {settings.quality}% • Estimated size reduction: ~{estimatedSavings}%
              </p>
            </div>

            {/* File Info */}
            {selectedFile && (
              <div className="bg-green-50 border border-green-200 rounded p-4">
                <h4 className="text-sm font-medium text-green-800 mb-2">File Selected</h4>
                <p className="text-sm text-green-700">
                  <strong>{selectedFile.name}</strong>
                </p>
                <p className="text-xs text-green-600">
                  Original size: {(originalSize / 1024 / 1024).toFixed(2)} MB •
                  Estimated compressed size: {((originalSize * (100 - estimatedSavings)) / 100 / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {/* Compress Button */}
            <div className="flex justify-center">
              <Button
                onClick={handleCompress}
                disabled={loading || !selectedFile}
                size="lg"
                className="px-8"
              >
                {loading ? 'Compressing...' : 'Compress Image'}
              </Button>
            </div>
          </div>
        </div>

        {/* Result Display */}
        {result && (
          <div className="mt-8 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Compression Result</h2>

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
                    <img
                      src={result.result_url}
                      alt="Compressed image"
                      className="max-w-full h-auto rounded-lg shadow-lg mx-auto"
                      style={{ maxHeight: '400px' }}
                    />
                    <p className="mt-2 text-sm text-gray-600">
                      Image successfully compressed
                    </p>
                  </div>
                  <div className="space-x-4">
                    <Button asChild>
                      <a href={result.result_url} download target="_blank" rel="noopener noreferrer">
                        Download Compressed Image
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