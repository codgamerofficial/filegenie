'use client'

import { useState, useEffect } from 'react'
import { CheckCircle, Clock, AlertCircle, Loader } from 'lucide-react'

export type ProgressStep = {
  id: string
  label: string
  description?: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress?: number // 0-100
  estimatedTime?: number // in seconds
  startedAt?: Date
  completedAt?: Date
}

interface ProgressIndicatorProps {
  steps: ProgressStep[]
  currentStepId?: string
  className?: string
  showEstimatedTime?: boolean
  onStepClick?: (step: ProgressStep) => void
}

export function ProgressIndicator({
  steps,
  currentStepId,
  className = '',
  showEstimatedTime = true,
  onStepClick
}: ProgressIndicatorProps) {
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const getStepIcon = (step: ProgressStep) => {
    switch (step.status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'processing':
        return <Loader className="h-5 w-5 text-blue-500 animate-spin" />
      case 'failed':
        return <AlertCircle className="h-5 w-5 text-red-500" />
      default:
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStepColor = (step: ProgressStep) => {
    switch (step.status) {
      case 'completed':
        return 'border-green-500 bg-green-50'
      case 'processing':
        return 'border-blue-500 bg-blue-50'
      case 'failed':
        return 'border-red-500 bg-red-50'
      default:
        return 'border-gray-300 bg-gray-50'
    }
  }

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}m ${remainingSeconds}s`
  }

  const getElapsedTime = (startedAt?: Date) => {
    if (!startedAt) return 0
    return Math.floor((currentTime.getTime() - startedAt.getTime()) / 1000)
  }

  const getRemainingTime = (step: ProgressStep) => {
    if (step.status !== 'processing' || !step.estimatedTime || !step.startedAt) return null

    const elapsed = getElapsedTime(step.startedAt)
    const remaining = Math.max(0, step.estimatedTime - elapsed)
    return remaining
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {steps.map((step, index) => {
        const isActive = step.id === currentStepId
        const remainingTime = getRemainingTime(step)
        const elapsedTime = getElapsedTime(step.startedAt)

        return (
          <div
            key={step.id}
            className={`relative flex items-start space-x-4 p-4 rounded-lg border-2 transition-all cursor-pointer hover:shadow-md ${
              getStepColor(step)
            } ${isActive ? 'ring-2 ring-blue-500 ring-opacity-50' : ''}`}
            onClick={() => onStepClick?.(step)}
          >
            {/* Step Number/Icon */}
            <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-white border-2 border-current">
              {getStepIcon(step)}
            </div>

            {/* Step Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-medium ${
                  step.status === 'completed' ? 'text-green-800' :
                  step.status === 'processing' ? 'text-blue-800' :
                  step.status === 'failed' ? 'text-red-800' :
                  'text-gray-800'
                }`}>
                  {step.label}
                </h3>

                {/* Status Badge */}
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                  step.status === 'completed'
                    ? 'bg-green-100 text-green-800'
                    : step.status === 'processing'
                    ? 'bg-blue-100 text-blue-800'
                    : step.status === 'failed'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {step.status === 'processing' && step.progress !== undefined
                    ? `${step.progress}%`
                    : step.status.charAt(0).toUpperCase() + step.status.slice(1)
                  }
                </span>
              </div>

              {/* Description */}
              {step.description && (
                <p className="mt-1 text-sm text-gray-600">{step.description}</p>
              )}

              {/* Progress Bar */}
              {step.status === 'processing' && step.progress !== undefined && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Progress</span>
                    <span>{step.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${step.progress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Time Information */}
              <div className="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                {step.startedAt && (
                  <span>
                    Started {elapsedTime > 0 ? formatTime(elapsedTime) : 'just now'}
                  </span>
                )}

                {remainingTime !== null && remainingTime > 0 && showEstimatedTime && (
                  <span>
                    ~{formatTime(remainingTime)} remaining
                  </span>
                )}

                {step.estimatedTime && step.status === 'pending' && showEstimatedTime && (
                  <span>
                    Est. {formatTime(step.estimatedTime)}
                  </span>
                )}

                {step.completedAt && (
                  <span>
                    Completed at {step.completedAt.toLocaleTimeString()}
                  </span>
                )}
              </div>

              {/* Error Message */}
              {step.status === 'failed' && (
                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                  An error occurred during this step. Please try again.
                </div>
              )}
            </div>

            {/* Connection Line */}
            {index < steps.length - 1 && (
              <div className="absolute left-7 top-14 w-0.5 h-8 bg-gray-300 -ml-2" />
            )}
          </div>
        )
      })}
    </div>
  )
}

// Hook for managing progress steps
export function useProgressSteps(initialSteps: Omit<ProgressStep, 'status'>[]) {
  const [steps, setSteps] = useState<ProgressStep[]>(
    initialSteps.map(step => ({ ...step, status: 'pending' as const }))
  )

  const updateStep = (stepId: string, updates: Partial<ProgressStep>) => {
    setSteps(prev => prev.map(step =>
      step.id === stepId ? { ...step, ...updates } : step
    ))
  }

  const startStep = (stepId: string) => {
    updateStep(stepId, {
      status: 'processing',
      startedAt: new Date()
    })
  }

  const completeStep = (stepId: string) => {
    updateStep(stepId, {
      status: 'completed',
      progress: 100,
      completedAt: new Date()
    })
  }

  const failStep = (stepId: string, error?: string) => {
    updateStep(stepId, {
      status: 'failed',
      description: error || 'Step failed'
    })
  }

  const resetSteps = () => {
    setSteps(initialSteps.map(step => ({ ...step, status: 'pending' as const })))
  }

  return {
    steps,
    updateStep,
    startStep,
    completeStep,
    failStep,
    resetSteps
  }
}