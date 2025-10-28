'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FileUpload } from '@/components/ui/file-upload'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface PDFFile {
  id: string
  name: string
  url: string
  order: number
}

export default function PDFMakerPage() {
  const [files, setFiles] = useState<PDFFile[]>([])
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [subject, setSubject] = useState('')
  const [watermark, setWatermark] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<any>(null)
  const router = useRouter()

  const handleFilesSelected = (selectedFiles: File[]) => {
    const newFiles = selectedFiles.map((file, index) => ({
      id: `file-${Date.now()}-${index}`,
      name: file.name,
      url: URL.createObjectURL(file),
      order: files.length + index
    }))
    setFiles(prev => [...prev, ...newFiles])
    setError('')
    setResult(null)
  }

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(file => file.id !== id))
  }

  const moveFile = (id: string, direction: 'up' | 'down') => {
    setFiles(prev => {
      const index = prev.findIndex(file => file.id === id)
      if (index === -1) return prev

      const newFiles = [...prev]
      const targetIndex = direction === 'up' ? index - 1 : index + 1

      if (targetIndex < 0 || targetIndex >= newFiles.length) return prev

      // Swap files
      [newFiles[index], newFiles[targetIndex]] = [newFiles[targetIndex], newFiles[index]]

      // Update order
      newFiles.forEach((file, i) => file.order = i)

      return newFiles
    })
  }

  const handleCreatePDF = async () => {
    if (files.length === 0) {
      setError('Please add at least one file')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      // Upload all files first
      const uploadPromises = files.map(async (file) => {
        const response = await fetch(file.url)
        const blob = await response.blob()
        const uploadFile = new File([blob], file.name, { type: 'application/pdf' })
        return apiClient.uploadFile(uploadFile, 'pdf')
      })

      const uploadResults = await Promise.all(uploadPromises)
      const fileIds = uploadResults.map(result => result.id)

      // Create PDF with options
      const conversionResult = await apiClient.convertFile(
        fileIds[0], // Primary file
        'pdf_merge',
        'pdf',
        {
          files: fileIds,
          title: title || undefined,
          author: author || undefined,
          subject: subject || undefined,
          watermark: watermark || undefined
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
            setError(status.error || 'PDF creation failed')
          } else if (status.status === 'processing') {
            setTimeout(pollStatus, 2000)
          }
        } catch (err) {
          setError('Failed to check status')
        }
      }

      setTimeout(pollStatus, 2000)
    } catch (err: any) {
      setError(err.message || 'PDF creation failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create PDF</h1>
          <p className="mt-2 text-gray-600">
            Combine multiple files into a single PDF with custom options
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">
            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-4">
                Add Files to Combine
              </label>
              <FileUpload
                onFilesSelected={handleFilesSelected}
                accept=".pdf,application/pdf,image/*"
                multiple={true}
                maxSize={50}
              />
            </div>

            {/* File List */}
            {files.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-900">Files to Combine ({files.length})</h4>
                <div className="space-y-2">
                  {files.map((file, index) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-sm font-medium text-gray-500 w-6">
                          {index + 1}.
                        </span>
                        <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <div>
                          <p className="text-sm font-medium text-gray-900 truncate max-w-xs">
                            {file.name}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => moveFile(file.id, 'up')}
                          disabled={index === 0}
                        >
                          ↑
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => moveFile(file.id, 'down')}
                          disabled={index === files.length - 1}
                        >
                          ↓
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile(file.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          ✕
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PDF Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  PDF Title
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Document Title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Author
                </label>
                <Input
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Author Name"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject
                </label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Document Subject"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Watermark Text
                </label>
                <Input
                  value={watermark}
                  onChange={(e) => setWatermark(e.target.value)}
                  placeholder="Optional watermark"
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {/* Create Button */}
            <div className="flex justify-center">
              <Button
                onClick={handleCreatePDF}
                disabled={loading || files.length === 0}
                size="lg"
                className="px-8"
              >
                {loading ? 'Creating PDF...' : 'Create PDF'}
              </Button>
            </div>
          </div>
        </div>

        {/* Result Display */}
        {result && (
          <div className="mt-8 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">PDF Creation Result</h2>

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
                      PDF successfully created with {files.length} files
                    </p>
                  </div>
                  <div className="space-x-4">
                    <Button asChild>
                      <a href={result.result_url} download target="_blank" rel="noopener noreferrer">
                        Download PDF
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