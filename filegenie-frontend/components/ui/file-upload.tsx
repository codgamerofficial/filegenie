'use client'

import { useState, useRef, useCallback } from 'react'
import { Upload, X, File, Image, Video, FileText } from 'lucide-react'
import { Button } from './button'
import { SecurityManager } from '@/lib/security'
import { FileHandler } from '@/lib/file-handler'

interface FileUploadProps {
  onFilesSelected: (files: File[]) => void
  accept?: string
  multiple?: boolean
  maxSize?: number // in bytes
  maxFiles?: number
  disabled?: boolean
  className?: string
}

export function FileUpload({
  onFilesSelected,
  accept = '*/*',
  multiple = false,
  maxSize = 50 * 1024 * 1024, // 50MB default
  maxFiles = 10,
  disabled = false,
  className = ''
}: FileUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const allowedTypes = accept === '*/*' ? [] : accept.split(',').map(type => type.trim())

  const validateFiles = useCallback(async (files: File[]): Promise<File[]> => {
    const validFiles: File[] = []
    const newErrors: string[] = []

    for (const file of files) {
      const validation = SecurityManager.validateFile(file, allowedTypes, maxSize)

      if (!validation.isValid) {
        newErrors.push(`${file.name}: ${validation.error}`)
        continue
      }

      // Additional security checks
      const isMalicious = await FileHandler.scanForMalware(file)
      if (isMalicious) {
        newErrors.push(`${file.name}: File appears to be malicious`)
        continue
      }

      validFiles.push(file)
    }

    setErrors(newErrors)
    return validFiles
  }, [allowedTypes, maxSize])

  const handleFiles = useCallback(async (files: File[]) => {
    if (disabled) return

    const validFiles = await validateFiles(files)

    if (validFiles.length === 0) return

    // Check max files limit
    const totalFiles = selectedFiles.length + validFiles.length
    if (totalFiles > maxFiles) {
      setErrors([`Maximum ${maxFiles} files allowed`])
      return
    }

    const newFiles = multiple ? [...selectedFiles, ...validFiles] : validFiles
    setSelectedFiles(newFiles)
    onFilesSelected(newFiles)
  }, [disabled, validateFiles, selectedFiles, multiple, maxFiles, onFilesSelected])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)

    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }, [handleFiles])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : []
    handleFiles(files)
  }, [handleFiles])

  const removeFile = useCallback((index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index)
    setSelectedFiles(newFiles)
    onFilesSelected(newFiles)
  }, [selectedFiles, onFilesSelected])

  const clearAll = useCallback(() => {
    setSelectedFiles([])
    setErrors([])
    onFilesSelected([])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [onFilesSelected])

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return <Image className="h-8 w-8 text-blue-500" />
    if (file.type.startsWith('video/')) return <Video className="h-8 w-8 text-purple-500" />
    if (file.type.includes('pdf') || file.type.includes('document')) return <FileText className="h-8 w-8 text-red-500" />
    return <File className="h-8 w-8 text-gray-500" />
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Upload Zone */}
      <div
        className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          isDragOver
            ? 'border-blue-400 bg-blue-50'
            : disabled
            ? 'border-gray-300 bg-gray-50 cursor-not-allowed'
            : 'border-gray-300 hover:border-gray-400 cursor-pointer'
        }`}
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setIsDragOver(true)
        }}
        onDragLeave={() => setIsDragOver(false)}
        onClick={() => !disabled && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleFileInput}
          disabled={disabled}
          className="hidden"
        />

        <Upload className={`mx-auto h-12 w-12 ${disabled ? 'text-gray-400' : 'text-gray-400'}`} />

        <div className="mt-4">
          <p className={`text-sm ${disabled ? 'text-gray-400' : 'text-gray-600'}`}>
            {isDragOver ? 'Drop files here' : 'Drag & drop files here, or click to browse'}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {accept === '*/*' ? 'All file types supported' : `Supported: ${accept}`}
            {maxSize && ` • Max size: ${formatFileSize(maxSize)}`}
            {multiple && maxFiles && ` • Max files: ${maxFiles}`}
          </p>
        </div>

        {isUploading && (
          <div className="mt-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-600 mt-2">Uploading...</p>
          </div>
        )}
      </div>

      {/* Error Messages */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-red-800 mb-2">Upload Errors:</h4>
          <ul className="text-sm text-red-700 space-y-1">
            {errors.map((error, index) => (
              <li key={index}>• {error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Selected Files */}
      {selectedFiles.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-medium text-gray-900">
              Selected Files ({selectedFiles.length})
            </h4>
            <Button variant="outline" size="sm" onClick={clearAll}>
              Clear All
            </Button>
          </div>

          <div className="space-y-3">
            {selectedFiles.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  {getFileIcon(file)}
                  <div>
                    <p className="text-sm font-medium text-gray-900 truncate max-w-xs">
                      {file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile(index)}
                  className="text-red-600 hover:text-red-800"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Security Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">
              Secure File Upload
            </h3>
            <div className="mt-2 text-sm text-blue-700">
              <p>All files are scanned for malware and validated before upload. Your files are encrypted during transfer and storage.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}