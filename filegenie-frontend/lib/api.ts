// API client for FileGenie backend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'

export interface GenerationRequest {
  type: 'text_to_image' | 'text_to_doc' | 'text_to_pdf' | 'text_to_video' | 'text_to_excel' | 'text_to_csv'
  prompt: string
  options?: Record<string, any>
}

export interface ConversionResponse {
  id: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress: number
  result_url?: string
  error?: string
}

class ApiClient {
  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${API_BASE_URL}${endpoint}`
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    }

    // Add auth token if available
    const token = localStorage.getItem('supabase.auth.token')
    if (token) {
      config.headers = {
        ...config.headers,
        'Authorization': `Bearer ${token}`,
      }
    }

    const response = await fetch(url, config)

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Network error' }))
      throw new Error(error.message || `HTTP ${response.status}`)
    }

    return response.json()
  }

  // Text-to-Image Generation
  async generateImage(prompt: string, options: {
    style?: 'realistic' | 'artistic' | 'cartoon' | 'abstract'
    size?: '512x512' | '1024x1024' | '1024x1792'
  } = {}): Promise<ConversionResponse> {
    return this.request('/generate/image', {
      method: 'POST',
      body: JSON.stringify({
        prompt,
        style: options.style || 'realistic',
        size: options.size || '1024x1024',
      }),
    })
  }

  // Text-to-Document Generation
  async generateDocument(text: string, format: 'docx' | 'pdf' = 'docx'): Promise<ConversionResponse> {
    return this.request('/generate/document', {
      method: 'POST',
      body: JSON.stringify({
        text,
        format,
      }),
    })
  }

  // Text-to-Video Generation
  async generateVideo(script: string, options: {
    duration?: number
    style?: string
  } = {}): Promise<ConversionResponse> {
    return this.request('/generate/video', {
      method: 'POST',
      body: JSON.stringify({
        script,
        duration: options.duration || 30,
        style: options.style || 'professional',
      }),
    })
  }

  // Text-to-Excel/CSV Generation
  async generateSpreadsheet(data: any[], format: 'xlsx' | 'csv' = 'xlsx'): Promise<ConversionResponse> {
    return this.request('/generate/spreadsheet', {
      method: 'POST',
      body: JSON.stringify({
        data,
        format,
      }),
    })
  }

  // Get conversion status
  async getConversionStatus(id: string): Promise<ConversionResponse> {
    return this.request(`/conversions/${id}`)
  }

  // Get user conversions
  async getUserConversions(limit = 20, offset = 0): Promise<ConversionResponse[]> {
    const params = new URLSearchParams({ limit: limit.toString(), offset: offset.toString() })
    return this.request(`/conversions?${params}`)
  }

  // Upload file for conversion
  async uploadFile(file: File, type: string): Promise<{ id: string; url: string }> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', type)

    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      body: formData,
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('supabase.auth.token')}`,
      },
    })

    if (!response.ok) {
      throw new Error('Upload failed')
    }

    return response.json()
  }

  // Convert file
  async convertFile(fileId: string, fromType: string, toType: string, options: Record<string, any> = {}): Promise<ConversionResponse> {
    return this.request('/convert', {
      method: 'POST',
      body: JSON.stringify({
        file_id: fileId,
        from_type: fromType,
        to_type: toType,
        options,
      }),
    })
  }
}

export const apiClient = new ApiClient()