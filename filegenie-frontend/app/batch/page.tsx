'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { FileUpload } from '@/components/ui/file-upload'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface BatchJob {
  id: string
  file: File
  operation: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress: number
  result_url?: string
  error?: string
}

const operations = [
  { id: 'pdf_to_text', name: 'PDF to Text', from: 'PDF', to: 'TXT' },
  { id: 'pdf_to_image', name: 'PDF to Images', from: 'PDF', to: 'JPG/PNG' },
  { id: 'image_resize', name: 'Resize Images', from: 'Images', to: 'Resized' },
  { id: 'image_compress', name: 'Compress Images', from: 'Images', to: 'Compressed' },
  { id: 'csv_to_excel', name: 'CSV to Excel', from: 'CSV', to: 'XLSX' },
]

export default function BatchProcessingPage() {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [selectedOperation, setSelectedOperation] = useState('')
  const [batchJobs, setBatchJobs] = useState<BatchJob[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [overallProgress, setOverallProgress] = useState(0)
  const router = useRouter()

  const handleFilesSelected = (files: File[]) => {
    setSelectedFiles(files)
    // Initialize batch jobs
    const jobs = files.map((file, index) => ({
      id: `job-${Date.now()}-${index}`,
      file,
      operation: selectedOperation,
      status: 'pending' as const,
      progress: 0
    }))
    setBatchJobs(jobs)
  }

  const handleOperationChange = (operation: string) => {
    setSelectedOperation(operation)
    // Update existing jobs with new operation
    setBatchJobs(prev => prev.map(job => ({ ...job, operation })))
  }

  const startBatchProcessing = async () => {
    if (selectedFiles.length === 0 || !selectedOperation) {
      return
    }

    setIsProcessing(true)
    setOverallProgress(0)

    try {
      const totalJobs = batchJobs.length
      let completedJobs = 0

      // Process jobs sequentially to avoid overwhelming the API
      for (let i = 0; i < batchJobs.length; i++) {
        const job = batchJobs[i]

        // Update job status to processing
        setBatchJobs(prev => prev.map(j =>
          j.id === job.id ? { ...j, status: 'processing' as const } : j
        ))

        try {
          // Upload file first
          const uploadResult = await apiClient.uploadFile(job.file, getFileType(job.file))

          // Then process based on operation
          let conversionResult
          switch (selectedOperation) {
            case 'pdf_to_text':
              conversionResult = await apiClient.convertFile(uploadResult.id, 'pdf', 'text', {})
              break
            case 'pdf_to_image':
              conversionResult = await apiClient.convertFile(uploadResult.id, 'pdf', 'image', {})
              break
            case 'image_resize':
              conversionResult = await apiClient.convertFile(uploadResult.id, 'image', 'resize', {
                width: 800,
                height: 600,
                maintain_aspect_ratio: true
              })
              break
            case 'image_compress':
              conversionResult = await apiClient.convertFile(uploadResult.id, 'image', 'compress', {
                quality: 75
              })
              break
            case 'csv_to_excel':
              conversionResult = await apiClient.convertFile(uploadResult.id, 'csv', 'xlsx', {})
              break
            default:
              throw new Error('Unsupported operation')
          }

          // Poll for completion
          await pollJobStatus(job.id, conversionResult.id)

          completedJobs++
          setOverallProgress((completedJobs / totalJobs) * 100)

        } catch (error: any) {
          // Update job with error
          setBatchJobs(prev => prev.map(j =>
            j.id === job.id ? {
              ...j,
              status: 'failed' as const,
              error: error.message
            } : j
          ))
          completedJobs++
          setOverallProgress((completedJobs / totalJobs) * 100)
        }
      }

    } catch (error) {
      console.error('Batch processing error:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const pollJobStatus = async (jobId: string, conversionId: string) => {
    return new Promise<void>((resolve) => {
      const poll = async () => {
        try {
          const status = await apiClient.getConversionStatus(conversionId)

          setBatchJobs(prev => prev.map(job =>
            job.id === jobId ? {
              ...job,
              status: status.status as any,
              progress: status.progress || 0,
              result_url: status.result_url,
              error: status.error
            } : job
          ))

          if (status.status === 'completed') {
            resolve()
          } else if (status.status === 'failed') {
            resolve()
          } else {
            setTimeout(poll, 2000)
          }
        } catch (error) {
          setBatchJobs(prev => prev.map(job =>
            job.id === jobId ? {
              ...job,
              status: 'failed' as const,
              error: 'Status check failed'
            } : job
          ))
          resolve()
        }
      }

      setTimeout(poll, 1000)
    })
  }

  const getFileType = (file: File): string => {
    if (file.type.includes('pdf')) return 'pdf'
    if (file.type.includes('image')) return 'image'
    if (file.type.includes('csv') || file.name.endsWith('.csv')) return 'csv'
    return 'unknown'
  }

  const getOperationAcceptType = (operation: string): string => {
    switch (operation) {
      case 'pdf_to_text':
      case 'pdf_to_image':
        return '.pdf,application/pdf'
      case 'image_resize':
      case 'image_compress':
        return 'image/*'
      case 'csv_to_excel':
        return '.csv,text/csv'
      default:
        return '*/*'
    }
  }

  const completedJobs = batchJobs.filter(job => job.status === 'completed').length
  const failedJobs = batchJobs.filter(job => job.status === 'failed').length
  const totalJobs = batchJobs.length

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Batch Processing</h1>
          <p className="mt-2 text-gray-600">
            Process multiple files at once with automated workflows
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Configuration Panel */}
          <div className="lg:col-span-1 space-y-6">
            {/* Operation Selection */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Select Operation</h2>
              <Select value={selectedOperation} onValueChange={handleOperationChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose an operation" />
                </SelectTrigger>
                <SelectContent>
                  {operations.map(op => (
                    <SelectItem key={op.id} value={op.id}>
                      <div>
                        <div className="font-medium">{op.name}</div>
                        <div className="text-xs text-gray-500">{op.from} → {op.to}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* File Upload */}
            {selectedOperation && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold mb-4">Upload Files</h2>
                <FileUpload
                  onFilesSelected={handleFilesSelected}
                  accept={getOperationAcceptType(selectedOperation)}
                  multiple={true}
                  maxSize={50}
                />
                <p className="text-xs text-gray-500 mt-2">
                  Maximum 20 files, 50MB each
                </p>
              </div>
            )}

            {/* Start Processing */}
            <div className="bg-white rounded-lg shadow p-6">
              <Button
                onClick={startBatchProcessing}
                disabled={isProcessing || selectedFiles.length === 0 || !selectedOperation}
                size="lg"
                className="w-full"
              >
                {isProcessing ? 'Processing...' : `Process ${selectedFiles.length} Files`}
              </Button>

              {isProcessing && (
                <div className="mt-4">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>Overall Progress</span>
                    <span>{Math.round(overallProgress)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${overallProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold">Batch Results</h2>
                {totalJobs > 0 && (
                  <div className="flex items-center space-x-4 text-sm">
                    <span className="text-green-600">✓ {completedJobs}</span>
                    <span className="text-red-600">✗ {failedJobs}</span>
                    <span className="text-gray-500">Total: {totalJobs}</span>
                  </div>
                )}
              </div>

              {batchJobs.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No files uploaded</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Select an operation and upload files to start batch processing
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {batchJobs.map((job) => (
                    <div key={job.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full ${
                            job.status === 'completed' ? 'bg-green-500' :
                            job.status === 'processing' ? 'bg-blue-500' :
                            job.status === 'failed' ? 'bg-red-500' : 'bg-gray-300'
                          }`} />
                          <div>
                            <p className="text-sm font-medium text-gray-900 truncate max-w-xs">
                              {job.file.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {(job.file.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          job.status === 'completed'
                            ? 'bg-green-100 text-green-800'
                            : job.status === 'processing'
                            ? 'bg-blue-100 text-blue-800'
                            : job.status === 'failed'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {job.status}
                        </span>
                      </div>

                      {job.status === 'processing' && (
                        <div className="mb-3">
                          <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>Progress</span>
                            <span>{job.progress}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-1">
                            <div
                              className="bg-blue-600 h-1 rounded-full transition-all duration-300"
                              style={{ width: `${job.progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {job.status === 'completed' && job.result_url && (
                        <Button asChild size="sm">
                          <a href={job.result_url} download target="_blank" rel="noopener noreferrer">
                            Download Result
                          </a>
                        </Button>
                      )}

                      {job.status === 'failed' && job.error && (
                        <p className="text-xs text-red-600">{job.error}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {completedJobs > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">
                      {completedJobs} of {totalJobs} files processed successfully
                    </span>
                    <Button variant="outline" onClick={() => router.push('/dashboard')}>
                      Back to Dashboard
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}