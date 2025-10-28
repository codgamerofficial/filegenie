'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { FileUpload } from '@/components/ui/file-upload'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function PdfToImagePage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [imageFormat, setImageFormat] = useState<'jpg' | 'png'>('jpg')
  const [quality, setQuality] = useState<'high' | 'medium' | 'low'>('high')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<any>(null)
  const router = useRouter()

  const handleFileSelected = (files: File[]) => {
    setSelectedFile(files[0] || null)
    setError('')
    setResult(null)
  }

  const handleConvert = async () => {
    if (!selectedFile) {
      setError('Please select a PDF file')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      // Upload file first
      const uploadResult = await apiClient.uploadFile(selectedFile, 'pdf')

      // Then convert
      const conversionResult = await apiClient.convertFile(
        uploadResult.id,
        'pdf',
        'image',
        {
          format: imageFormat,
          quality: quality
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
            setError(status.error || 'Conversion failed')
          } else if (status.status === 'processing') {
            setTimeout(pollStatus, 2000)
          }
        } catch (err) {
          setError('Failed to check status')
        }
      }

      setTimeout(pollStatus, 2000)
    } catch (err: any) {
      setError(err.message || 'Conversion failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Convert PDF to Images</h1>
          <p className="mt-2 text-gray-600">
            Extract high-quality images from PDF pages
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">
            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-4">
                Select PDF File
              </label>
              <FileUpload
                onFilesSelected={handleFileSelected}
                accept=".pdf,application/pdf"
                multiple={false}
                maxSize={50}
              />
            </div>

            {/* Conversion Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Image Format
                </label>
                <Select value={imageFormat} onValueChange={(value: 'jpg' | 'png') => setImageFormat(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="jpg">JPEG (.jpg)</SelectItem>
                    <SelectItem value="png">PNG (.png)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quality
                </label>
                <Select value={quality} onValueChange={(value: 'high' | 'medium' | 'low') => setQuality(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High (300 DPI)</SelectItem>
                    <SelectItem value="medium">Medium (150 DPI)</SelectItem>
                    <SelectItem value="low">Low (72 DPI)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* File Info */}
            {selectedFile && (
              <div className="bg-blue-50 border border-blue-200 rounded p-4">
                <h4 className="text-sm font-medium text-blue-800 mb-2">File Selected</h4>
                <p className="text-sm text-blue-700">
                  <strong>{selectedFile.name}</strong> ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  Each page will be converted to a separate {imageFormat.toUpperCase()} image with {quality} quality.
                </p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {/* Convert Button */}
            <div className="flex justify-center">
              <Button
                onClick={handleConvert}
                disabled={loading || !selectedFile}
                size="lg"
                className="px-8"
              >
                {loading ? 'Converting...' : 'Convert to Images'}
              </Button>
            </div>
          </div>
        </div>

        {/* Result Display */}
        {result && (
          <div className="mt-8 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Conversion Result</h2>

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
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="mt-2 text-sm text-gray-600">
                      PDF successfully converted to images
                    </p>
                  </div>
                  <div className="space-x-4">
                    <Button asChild>
                      <a href={result.result_url} download target="_blank" rel="noopener noreferrer">
                        Download Images (ZIP)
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