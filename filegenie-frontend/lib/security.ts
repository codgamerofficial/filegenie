// Security utilities for FileGenie
export class SecurityManager {
  // File validation and security
  static validateFile(file: File, allowedTypes: string[], maxSize: number = 50 * 1024 * 1024): {
    isValid: boolean;
    error?: string;
  } {
    // Check file size
    if (file.size > maxSize) {
      return {
        isValid: false,
        error: `File size exceeds maximum limit of ${Math.round(maxSize / 1024 / 1024)}MB`
      }
    }

    // Check file type
    if (!allowedTypes.includes(file.type) && !this.isAllowedByExtension(file.name, allowedTypes)) {
      return {
        isValid: false,
        error: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`
      }
    }

    // Check for malicious file signatures
    if (this.hasMaliciousSignature(file)) {
      return {
        isValid: false,
        error: 'File appears to be malicious and has been blocked'
      }
    }

    return { isValid: true }
  }

  private static isAllowedByExtension(filename: string, allowedTypes: string[]): boolean {
    const extension = filename.split('.').pop()?.toLowerCase()
    const mimeTypeMap: Record<string, string[]> = {
      'image/jpeg': ['jpg', 'jpeg'],
      'image/png': ['png'],
      'image/gif': ['gif'],
      'image/webp': ['webp'],
      'application/pdf': ['pdf'],
      'text/csv': ['csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx'],
      'application/vnd.ms-excel': ['xls'],
      'application/msword': ['doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
      'video/mp4': ['mp4'],
      'video/quicktime': ['mov'],
    }

    for (const [mimeType, extensions] of Object.entries(mimeTypeMap)) {
      if (allowedTypes.includes(mimeType) && extensions.includes(extension || '')) {
        return true
      }
    }

    return false
  }

  private static hasMaliciousSignature(file: File): boolean {
    // Basic malware signature check
    // In production, this would use a proper antivirus service
    const maliciousSignatures = [
      '4d5a', // MZ header (Windows executable)
      '7f454c46', // ELF header (Linux executable)
      '23212f62696e2f62617368', // Shebang bash
      '3c3f706870', // PHP opening tag
    ]

    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const buffer = e.target?.result as ArrayBuffer
        const uint8Array = new Uint8Array(buffer.slice(0, 4))
        const hex = Array.from(uint8Array, byte => byte.toString(16).padStart(2, '0')).join('')

        resolve(maliciousSignatures.some(sig => hex.startsWith(sig)))
      }
      reader.readAsArrayBuffer(file.slice(0, 4))
    })
  }

  // Input sanitization
  static sanitizeInput(input: string): string {
    // Remove potentially dangerous characters and scripts
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .trim()
  }

  // Rate limiting
  private static rateLimitStore = new Map<string, { count: number; resetTime: number }>()

  static checkRateLimit(identifier: string, maxRequests: number = 100, windowMs: number = 60000): boolean {
    const now = Date.now()
    const key = identifier
    const existing = this.rateLimitStore.get(key)

    if (!existing || now > existing.resetTime) {
      this.rateLimitStore.set(key, { count: 1, resetTime: now + windowMs })
      return true
    }

    if (existing.count >= maxRequests) {
      return false
    }

    existing.count++
    return true
  }

  // CSRF protection
  static generateCSRFToken(): string {
    const array = new Uint8Array(32)
    crypto.getRandomValues(array)
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
  }

  static validateCSRFToken(token: string, sessionToken: string): boolean {
    if (!token || !sessionToken) return false

    // Use constant-time comparison to prevent timing attacks
    return this.constantTimeEquals(token, sessionToken)
  }

  private static constantTimeEquals(a: string, b: string): boolean {
    if (a.length !== b.length) return false

    let result = 0
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i)
    }

    return result === 0
  }

  // Content Security Policy headers
  static getCSPHeaders(): Record<string, string> {
    return {
      'Content-Security-Policy':
        "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com; " +
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
        "font-src 'self' https://fonts.gstatic.com; " +
        "img-src 'self' data: https: blob:; " +
        "connect-src 'self' https://api.stripe.com https://*.supabase.co; " +
        "frame-src https://js.stripe.com https://hooks.stripe.com; " +
        "object-src 'none'; " +
        "base-uri 'self'; " +
        "form-action 'self';"
    }
  }

  // Secure headers
  static getSecurityHeaders(): Record<string, string> {
    return {
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
    }
  }

  // Password strength validation
  static validatePassword(password: string): {
    isValid: boolean;
    errors: string[];
    strength: 'weak' | 'medium' | 'strong';
  } {
    const errors: string[] = []

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long')
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter')
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter')
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number')
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character')
    }

    let strength: 'weak' | 'medium' | 'strong' = 'weak'
    if (password.length >= 12 && errors.length === 0) {
      strength = 'strong'
    } else if (password.length >= 10 && errors.length <= 1) {
      strength = 'medium'
    }

    return {
      isValid: errors.length === 0,
      errors,
      strength
    }
  }

  // API key validation
  static validateApiKey(apiKey: string): boolean {
    // Basic API key format validation
    const apiKeyRegex = /^fg_[a-zA-Z0-9]{32,}$/
    return apiKeyRegex.test(apiKey)
  }

  // Data encryption/decryption utilities
  static async encryptData(data: string, key: string): Promise<string> {
    const encoder = new TextEncoder()
    const dataBuffer = encoder.encode(data)
    const keyBuffer = await crypto.subtle.importKey(
      'raw',
      encoder.encode(key),
      'AES-GCM',
      false,
      ['encrypt']
    )

    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      keyBuffer,
      dataBuffer
    )

    const combined = new Uint8Array(iv.length + encrypted.byteLength)
    combined.set(iv)
    combined.set(new Uint8Array(encrypted), iv.length)

    return btoa(String.fromCharCode(...combined))
  }

  static async decryptData(encryptedData: string, key: string): Promise<string> {
    const decoder = new TextDecoder()
    const combined = new Uint8Array(atob(encryptedData).split('').map(c => c.charCodeAt(0)))

    const iv = combined.slice(0, 12)
    const encrypted = combined.slice(12)

    const keyBuffer = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(key),
      'AES-GCM',
      false,
      ['decrypt']
    )

    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      keyBuffer,
      encrypted
    )

    return decoder.decode(decrypted)
  }

  // Audit logging
  static logSecurityEvent(event: {
    type: 'auth_attempt' | 'file_upload' | 'api_call' | 'rate_limit_exceeded'
    userId?: string
    ipAddress?: string
    userAgent?: string
    details?: Record<string, any>
    severity: 'low' | 'medium' | 'high' | 'critical'
  }): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      ...event
    }

    // In production, this would send to a logging service
    console.log('[SECURITY]', logEntry)

    // Store in localStorage for demo (would be sent to server in production)
    const logs = JSON.parse(localStorage.getItem('security_logs') || '[]')
    logs.push(logEntry)

    // Keep only last 1000 entries
    if (logs.length > 1000) {
      logs.shift()
    }

    localStorage.setItem('security_logs', JSON.stringify(logs))
  }

  // Session management
  static validateSession(sessionToken: string): boolean {
    try {
      // In production, this would validate against server session
      const session = JSON.parse(atob(sessionToken.split('.')[1]))
      return session.exp > Date.now() / 1000
    } catch {
      return false
    }
  }

  // Input validation for API requests
  static validateApiRequest(data: any, schema: Record<string, any>): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = []

    for (const [field, rules] of Object.entries(schema)) {
      const value = data[field]

      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`)
        continue
      }

      if (value !== undefined && value !== null) {
        if (rules.type && typeof value !== rules.type) {
          errors.push(`${field} must be of type ${rules.type}`)
        }

        if (rules.minLength && typeof value === 'string' && value.length < rules.minLength) {
          errors.push(`${field} must be at least ${rules.minLength} characters long`)
        }

        if (rules.maxLength && typeof value === 'string' && value.length > rules.maxLength) {
          errors.push(`${field} must be at most ${rules.maxLength} characters long`)
        }

        if (rules.pattern && typeof value === 'string' && !rules.pattern.test(value)) {
          errors.push(`${field} format is invalid`)
        }

        if (rules.enum && !rules.enum.includes(value)) {
          errors.push(`${field} must be one of: ${rules.enum.join(', ')}`)
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }
}