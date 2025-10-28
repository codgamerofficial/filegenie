// File handling utilities for secure file operations
export class FileHandler {
  // Secure file upload with validation
  static async uploadFile(
    file: File,
    allowedTypes: string[],
    maxSize: number = 50 * 1024 * 1024,
    options: {
      sanitize?: boolean
      encrypt?: boolean
      chunkSize?: number
    } = {}
  ): Promise<{
    success: boolean
    url?: string
    error?: string
    metadata?: Record<string, any>
  }> {
    try {
      // Validate file
      const validation = await this.validateFile(file, allowedTypes, maxSize)
      if (!validation.isValid) {
        return { success: false, error: validation.error }
      }

      // Sanitize if requested
      let processedFile = file
      if (options.sanitize) {
        processedFile = await this.sanitizeFile(file)
      }

      // Encrypt if requested
      if (options.encrypt) {
        processedFile = await this.encryptFile(processedFile)
      }

      // Generate secure filename
      const secureFilename = this.generateSecureFilename(file.name)

      // Upload in chunks if large file
      if (options.chunkSize && file.size > options.chunkSize) {
        return await this.uploadInChunks(processedFile, secureFilename, options.chunkSize)
      }

      // Regular upload
      const formData = new FormData()
      formData.append('file', processedFile)
      formData.append('filename', secureFilename)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
        }
      })

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`)
      }

      const result = await response.json()

      return {
        success: true,
        url: result.url,
        metadata: {
          originalName: file.name,
          size: file.size,
          type: file.type,
          uploadedAt: new Date().toISOString(),
          secureName: secureFilename
        }
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      }
    }
  }

  // File validation
  static async validateFile(
    file: File,
    allowedTypes: string[],
    maxSize: number
  ): Promise<{ isValid: boolean; error?: string }> {
    // Size check
    if (file.size > maxSize) {
      return {
        isValid: false,
        error: `File size exceeds maximum limit of ${Math.round(maxSize / 1024 / 1024)}MB`
      }
    }

    // Type check
    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `File type not allowed. Allowed: ${allowedTypes.join(', ')}`
      }
    }

    // Malware check (basic)
    const isMalicious = await this.scanForMalware(file)
    if (isMalicious) {
      return {
        isValid: false,
        error: 'File appears to be malicious and has been blocked'
      }
    }

    return { isValid: true }
  }

  // Generate secure filename
  static generateSecureFilename(originalName: string): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 15)
    const extension = originalName.split('.').pop()?.toLowerCase() || 'unknown'
    return `${timestamp}_${random}.${extension}`
  }

  // Sanitize file content
  static async sanitizeFile(file: File): Promise<File> {
    // For images, we could strip metadata
    if (file.type.startsWith('image/')) {
      return await this.sanitizeImage(file)
    }

    // For other files, return as-is (in production, more sanitization would be needed)
    return file
  }

  // Sanitize image by removing metadata
  static async sanitizeImage(file: File): Promise<File> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()

      img.onload = () => {
        canvas.width = img.width
        canvas.height = img.height
        ctx?.drawImage(img, 0, 0)

        canvas.toBlob((blob) => {
          if (blob) {
            const sanitizedFile = new File([blob], file.name, { type: file.type })
            resolve(sanitizedFile)
          } else {
            resolve(file) // Fallback to original
          }
        }, file.type)
      }

      img.onerror = () => resolve(file)
      img.src = URL.createObjectURL(file)
    })
  }

  // Encrypt file content
  static async encryptFile(file: File): Promise<File> {
    const arrayBuffer = await file.arrayBuffer()
    const key = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    )

    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      arrayBuffer
    )

    // Combine IV and encrypted data
    const combined = new Uint8Array(iv.length + encrypted.byteLength)
    combined.set(iv)
    combined.set(new Uint8Array(encrypted), iv.length)

    return new File([combined], file.name + '.encrypted', { type: 'application/octet-stream' })
  }

  // Upload large files in chunks
  static async uploadInChunks(
    file: File,
    filename: string,
    chunkSize: number
  ): Promise<{ success: boolean; url?: string; error?: string }> {
    const totalChunks = Math.ceil(file.size / chunkSize)
    const uploadId = Math.random().toString(36).substring(2, 15)

    try {
      // Upload chunks
      for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize
        const end = Math.min(start + chunkSize, file.size)
        const chunk = file.slice(start, end)

        const formData = new FormData()
        formData.append('chunk', chunk)
        formData.append('chunkIndex', i.toString())
        formData.append('totalChunks', totalChunks.toString())
        formData.append('uploadId', uploadId)
        formData.append('filename', filename)

        const response = await fetch('/api/upload-chunk', {
          method: 'POST',
          body: formData,
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
          }
        })

        if (!response.ok) {
          throw new Error(`Chunk ${i + 1} upload failed`)
        }
      }

      // Finalize upload
      const finalizeResponse = await fetch('/api/finalize-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
        },
        body: JSON.stringify({ uploadId, filename })
      })

      if (!finalizeResponse.ok) {
        throw new Error('Upload finalization failed')
      }

      const result = await finalizeResponse.json()
      return { success: true, url: result.url }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Chunked upload failed'
      }
    }
  }

  // Download file securely
  static async downloadFile(url: string, filename: string): Promise<void> {
    try {
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`
        }
      })

      if (!response.ok) {
        throw new Error('Download failed')
      }

      const blob = await response.blob()
      const downloadUrl = URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      URL.revokeObjectURL(downloadUrl)
    } catch (error) {
      throw new Error('Download failed: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  // Get file preview
  static async getFilePreview(file: File, maxSize: number = 300): Promise<string | null> {
    if (file.type.startsWith('image/')) {
      return await this.getImagePreview(file, maxSize)
    }

    if (file.type === 'application/pdf') {
      return await this.getPDFPreview(file)
    }

    return null
  }

  // Get image preview
  static async getImagePreview(file: File, maxSize: number): Promise<string> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()

      img.onload = () => {
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1)
        canvas.width = img.width * ratio
        canvas.height = img.height * ratio

        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL())
      }

      img.onerror = () => resolve('')
      img.src = URL.createObjectURL(file)
    })
  }

  // Get PDF preview (first page)
  static async getPDFPreview(file: File): Promise<string> {
    // In a real implementation, this would use PDF.js
    // For now, return a placeholder
    return '/pdf-preview-placeholder.png'
  }

  // Basic malware scanning
  static async scanForMalware(file: File): Promise<boolean> {
    // Read first few bytes to check for malicious signatures
    const buffer = await file.slice(0, 64).arrayBuffer()
    const bytes = new Uint8Array(buffer)
    const signatures = [
      [0x4D, 0x5A], // MZ (Windows executable)
      [0x7F, 0x45, 0x4C, 0x46], // ELF (Linux executable)
      [0x23, 0x21], // Shebang
    ]

    for (const signature of signatures) {
      if (signature.every((byte, index) => bytes[index] === byte)) {
        return true
      }
    }

    return false
  }

  // Clean up temporary files
  static cleanupTempFiles(): void {
    // Clean up any temporary object URLs
    const tempUrls = document.querySelectorAll('[data-temp-url]')
    tempUrls.forEach(el => {
      const url = el.getAttribute('data-temp-url')
      if (url) {
        URL.revokeObjectURL(url)
      }
    })
  }

  // Get file metadata
  static async getFileMetadata(file: File): Promise<Record<string, any>> {
    const metadata: Record<string, any> = {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified,
      lastModifiedDate: file.lastModifiedDate,
    }

    // Add image-specific metadata
    if (file.type.startsWith('image/')) {
      try {
        const dimensions = await this.getImageDimensions(file)
        metadata.width = dimensions.width
        metadata.height = dimensions.height
        metadata.aspectRatio = dimensions.width / dimensions.height
      } catch (error) {
        // Ignore dimension errors
      }
    }

    return metadata
  }

  // Get image dimensions
  static async getImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve({ width: img.width, height: img.height })
      img.onerror = reject
      img.src = URL.createObjectURL(file)
    })
  }

  // Compress file if it's compressible
  static async compressFile(file: File, quality: number = 0.8): Promise<File> {
    if (!file.type.startsWith('image/')) {
      return file // Only compress images for now
    }

    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()

      img.onload = () => {
        canvas.width = img.width
        canvas.height = img.height
        ctx?.drawImage(img, 0, 0)

        canvas.toBlob((blob) => {
          if (blob) {
            const compressedFile = new File([blob], file.name, { type: file.type })
            resolve(compressedFile)
          } else {
            resolve(file)
          }
        }, file.type, quality)
      }

      img.onerror = () => resolve(file)
      img.src = URL.createObjectURL(file)
    })
  }
}