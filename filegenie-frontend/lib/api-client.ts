// External API client for third-party integrations
export interface ApiRequest {
  endpoint: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  headers?: Record<string, string>
  body?: any
  params?: Record<string, string>
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  statusCode?: number
}

class ExternalApiClient {
  private baseUrl: string

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl
  }

  private async makeRequest<T>(request: ApiRequest): Promise<ApiResponse<T>> {
    try {
      const url = new URL(request.endpoint, this.baseUrl)
      if (request.params) {
        Object.entries(request.params).forEach(([key, value]) => {
          url.searchParams.append(key, value)
        })
      }

      const response = await fetch(url.toString(), {
        method: request.method,
        headers: {
          'Content-Type': 'application/json',
          ...request.headers,
        },
        body: request.body ? JSON.stringify(request.body) : undefined,
      })

      const responseData = await response.json().catch(() => null)

      if (!response.ok) {
        return {
          success: false,
          error: responseData?.error || `HTTP ${response.status}`,
          statusCode: response.status,
        }
      }

      return {
        success: true,
        data: responseData,
        statusCode: response.status,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      }
    }
  }

  // OpenAI DALL·E Integration
  async generateImageWithDalle(prompt: string, options: {
    size?: '256x256' | '512x512' | '1024x1024'
    style?: 'natural' | 'vivid'
  } = {}): Promise<ApiResponse<{ url: string }>> {
    return this.makeRequest({
      endpoint: 'https://api.openai.com/v1/images/generations',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: {
        prompt,
        n: 1,
        size: options.size || '1024x1024',
        style: options.style || 'vivid',
      },
    })
  }

  // Stability AI Integration
  async generateImageWithStability(prompt: string, options: {
    width?: number
    height?: number
    style?: string
  } = {}): Promise<ApiResponse<{ artifacts: Array<{ base64: string }> }>> {
    return this.makeRequest({
      endpoint: 'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.STABILITY_API_KEY}`,
        'Accept': 'application/json',
      },
      body: {
        text_prompts: [{ text: prompt }],
        cfg_scale: 7,
        clip_guidance_preset: 'FAST_BLUE',
        width: options.width || 1024,
        height: options.height || 1024,
        samples: 1,
        steps: 30,
      },
    })
  }

  // ElevenLabs Text-to-Speech
  async generateSpeech(text: string, options: {
    voiceId?: string
    model?: string
  } = {}): Promise<ApiResponse<ArrayBuffer>> {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${options.voiceId || '21m00Tcm4TlvDq8ikWAM'}`, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': process.env.ELEVENLABS_API_KEY!,
      },
      body: JSON.stringify({
        text,
        model_id: options.model || 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.5,
        },
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      return {
        success: false,
        error,
        statusCode: response.status,
      }
    }

    const audioBuffer = await response.arrayBuffer()
    return {
      success: true,
      data: audioBuffer,
    }
  }

  // Runway ML Video Generation
  async generateVideo(prompt: string, imageUrl: string, options: {
    duration?: number
    ratio?: string
  } = {}): Promise<ApiResponse<{ id: string }>> {
    return this.makeRequest({
      endpoint: 'https://api.runwayml.com/v1/image_to_video',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RUNWAY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: {
        model: 'gen-3-alpha-turbo',
        prompt_image: imageUrl,
        prompt_text: prompt,
        duration: options.duration || 5,
        ratio: options.ratio || '16:9',
      },
    })
  }

  // Generic webhook for external integrations
  async sendWebhook(url: string, payload: any, headers: Record<string, string> = {}): Promise<ApiResponse> {
    return this.makeRequest({
      endpoint: url,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: payload,
    })
  }

  // Zapier integration
  async triggerZapierWebhook(webhookId: string, data: any): Promise<ApiResponse> {
    return this.sendWebhook(`https://hooks.zapier.com/hooks/catch/${webhookId}/`, data)
  }

  // Slack integration
  async sendSlackMessage(webhookUrl: string, message: {
    text: string
    attachments?: any[]
  }): Promise<ApiResponse> {
    return this.sendWebhook(webhookUrl, message)
  }

  // Discord webhook
  async sendDiscordMessage(webhookUrl: string, message: {
    content: string
    embeds?: any[]
  }): Promise<ApiResponse> {
    return this.sendWebhook(webhookUrl, message)
  }
}

export const externalApiClient = new ExternalApiClient()