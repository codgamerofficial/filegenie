'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FileUpload } from '@/components/ui/file-upload'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Slide {
  id: string
  title: string
  content: string
  image?: File
  layout: 'title' | 'content' | 'image' | 'mixed'
}

const templates = [
  {
    id: 'professional',
    name: 'Professional',
    description: 'Clean and corporate design',
    preview: '🎯'
  },
  {
    id: 'creative',
    name: 'Creative',
    description: 'Modern and artistic layout',
    preview: '🎨'
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Simple and elegant design',
    preview: '⚪'
  },
  {
    id: 'educational',
    name: 'Educational',
    description: 'Perfect for presentations',
    preview: '📚'
  }
]

export default function PowerPointMakerPage() {
  const [presentationTitle, setPresentationTitle] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState('professional')
  const [slides, setSlides] = useState<Slide[]>([
    {
      id: 'slide-1',
      title: 'Title Slide',
      content: 'Welcome to your presentation',
      layout: 'title'
    }
  ])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<any>(null)
  const router = useRouter()

  const addSlide = () => {
    const newSlide: Slide = {
      id: `slide-${Date.now()}`,
      title: 'New Slide',
      content: 'Add your content here',
      layout: 'content'
    }
    setSlides(prev => [...prev, newSlide])
  }

  const updateSlide = (id: string, updates: Partial<Slide>) => {
    setSlides(prev => prev.map(slide =>
      slide.id === id ? { ...slide, ...updates } : slide
    ))
  }

  const removeSlide = (id: string) => {
    if (slides.length > 1) {
      setSlides(prev => prev.filter(slide => slide.id !== id))
    }
  }

  const moveSlide = (id: string, direction: 'up' | 'down') => {
    setSlides(prev => {
      const index = prev.findIndex(slide => slide.id === id)
      if (index === -1) return prev

      const newSlides = [...prev]
      const targetIndex = direction === 'up' ? index - 1 : index + 1

      if (targetIndex < 0 || targetIndex >= newSlides.length) return prev

      // Swap slides
      [newSlides[index], newSlides[targetIndex]] = [newSlides[targetIndex], newSlides[index]]

      return newSlides
    })
  }

  const handleGenerate = async () => {
    if (!presentationTitle.trim()) {
      setError('Please enter a presentation title')
      return
    }

    if (slides.length === 0) {
      setError('Please add at least one slide')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      // Prepare slide data
      const slideData = slides.map(slide => ({
        title: slide.title,
        content: slide.content,
        layout: slide.layout,
        image_url: slide.image ? URL.createObjectURL(slide.image) : null
      }))

      const response = await apiClient.generateSpreadsheet(slideData, 'pptx')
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
            setTimeout(pollStatus, 3000) // PowerPoint generation takes longer
          }
        } catch (err) {
          setError('Failed to check status')
        }
      }

      setTimeout(pollStatus, 3000)
    } catch (err: any) {
      setError(err.message || 'Generation failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create PowerPoint Presentation</h1>
          <p className="mt-2 text-gray-600">
            Build professional presentations with customizable templates and layouts
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Presentation Settings */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Presentation Settings</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Presentation Title
                  </label>
                  <Input
                    value={presentationTitle}
                    onChange={(e) => setPresentationTitle(e.target.value)}
                    placeholder="Enter presentation title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Template
                  </label>
                  <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {templates.map(template => (
                        <SelectItem key={template.id} value={template.id}>
                          <div className="flex items-center space-x-2">
                            <span>{template.preview}</span>
                            <div>
                              <div className="font-medium">{template.name}</div>
                              <div className="text-xs text-gray-500">{template.description}</div>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Slides */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Slides ({slides.length})</h2>
                <Button onClick={addSlide} variant="outline">
                  Add Slide
                </Button>
              </div>

              <div className="space-y-4">
                {slides.map((slide, index) => (
                  <div key={slide.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-gray-500">
                        Slide {index + 1}
                      </span>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => moveSlide(slide.id, 'up')}
                          disabled={index === 0}
                        >
                          ↑
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => moveSlide(slide.id, 'down')}
                          disabled={index === slides.length - 1}
                        >
                          ↓
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeSlide(slide.id)}
                          disabled={slides.length === 1}
                          className="text-red-600 hover:text-red-800"
                        >
                          ✕
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Slide Title
                        </label>
                        <Input
                          value={slide.title}
                          onChange={(e) => updateSlide(slide.id, { title: e.target.value })}
                          placeholder="Slide title"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Layout
                        </label>
                        <Select
                          value={slide.layout}
                          onValueChange={(value: 'title' | 'content' | 'image' | 'mixed') =>
                            updateSlide(slide.id, { layout: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="title">Title Only</SelectItem>
                            <SelectItem value="content">Title + Content</SelectItem>
                            <SelectItem value="image">Title + Image</SelectItem>
                            <SelectItem value="mixed">Title + Content + Image</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="mt-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Content
                      </label>
                      <Textarea
                        value={slide.content}
                        onChange={(e) => updateSlide(slide.id, { content: e.target.value })}
                        placeholder="Slide content"
                        rows={3}
                      />
                    </div>

                    {(slide.layout === 'image' || slide.layout === 'mixed') && (
                      <div className="mt-3">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Slide Image
                        </label>
                        <FileUpload
                          onFilesSelected={(files) => updateSlide(slide.id, { image: files[0] })}
                          accept="image/*"
                          multiple={false}
                          maxSize={10}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Template Preview */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Template Preview</h3>
              <div className="text-center">
                <div className="text-6xl mb-2">
                  {templates.find(t => t.id === selectedTemplate)?.preview}
                </div>
                <p className="text-sm text-gray-600">
                  {templates.find(t => t.id === selectedTemplate)?.description}
                </p>
              </div>
            </div>

            {/* Generate Button */}
            <div className="bg-white rounded-lg shadow p-6">
              <Button
                onClick={handleGenerate}
                disabled={loading || !presentationTitle.trim() || slides.length === 0}
                size="lg"
                className="w-full"
              >
                {loading ? 'Creating Presentation...' : 'Create PowerPoint'}
              </Button>

              {error && (
                <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Result Display */}
        {result && (
          <div className="mt-8 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Presentation Result</h2>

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
                  <p className="text-xs text-gray-500 mt-2">
                    Creating presentation with {slides.length} slides. This may take a few minutes...
                  </p>
                </div>
              )}

              {result.status === 'completed' && result.result_url && (
                <div className="text-center">
                  <div className="bg-gray-50 rounded-lg p-8 mb-4">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="mt-2 text-sm text-gray-600">
                      Presentation created successfully with {slides.length} slides
                    </p>
                  </div>
                  <div className="space-x-4">
                    <Button asChild>
                      <a href={result.result_url} download target="_blank" rel="noopener noreferrer">
                        Download PowerPoint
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