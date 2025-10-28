'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ProgressIndicator, useProgressSteps, type ProgressStep } from './progress-indicator'
import { Button } from './button'
import { AlertCircle, CheckCircle, Clock, RefreshCw } from 'lucide-react'

export type WorkflowStep = {
  id: string
  label: string
  description: string
  action: () => Promise<any>
  estimatedTime?: number
  dependencies?: string[] // Step IDs that must complete before this step
  retryable?: boolean
  onError?: (error: any) => void
  onSuccess?: (result: any) => void
}

interface WorkflowManagerProps {
  steps: WorkflowStep[]
  title: string
  description?: string
  onComplete?: (results: Record<string, any>) => void
  onError?: (error: any) => void
  autoStart?: boolean
  className?: string
}

export function WorkflowManager({
  steps,
  title,
  description,
  onComplete,
  onError,
  autoStart = false,
  className = ''
}: WorkflowManagerProps) {
  const [isRunning, setIsRunning] = useState(false)
  const [currentStepId, setCurrentStepId] = useState<string>()
  const [results, setResults] = useState<Record<string, any>>({})
  const [error, setError] = useState<any>()
  const router = useRouter()

  const initialSteps: Omit<ProgressStep, 'status'>[] = steps.map(step => ({
    id: step.id,
    label: step.label,
    description: step.description,
    estimatedTime: step.estimatedTime
  }))

  const {
    steps: progressSteps,
    updateStep,
    startStep,
    completeStep,
    failStep,
    resetSteps
  } = useProgressSteps(initialSteps)

  useEffect(() => {
    if (autoStart && !isRunning) {
      startWorkflow()
    }
  }, [autoStart])

  const canExecuteStep = (step: WorkflowStep): boolean => {
    if (!step.dependencies || step.dependencies.length === 0) return true

    return step.dependencies.every(depId => {
      const depStep = progressSteps.find(s => s.id === depId)
      return depStep?.status === 'completed'
    })
  }

  const executeStep = async (step: WorkflowStep): Promise<any> => {
    try {
      startStep(step.id)
      setCurrentStepId(step.id)

      const result = await step.action()

      completeStep(step.id)
      setResults(prev => ({ ...prev, [step.id]: result }))

      if (step.onSuccess) {
        step.onSuccess(result)
      }

      return result
    } catch (error) {
      failStep(step.id, error instanceof Error ? error.message : 'Step failed')

      if (step.onError) {
        step.onError(error)
      }

      throw error
    }
  }

  const startWorkflow = async () => {
    if (isRunning) return

    setIsRunning(true)
    setError(null)
    setResults({})

    try {
      // Execute steps in order, respecting dependencies
      const executedSteps = new Set<string>()

      for (const step of steps) {
        if (executedSteps.has(step.id)) continue

        // Wait for dependencies
        while (!canExecuteStep(step)) {
          await new Promise(resolve => setTimeout(resolve, 100))
        }

        await executeStep(step)
        executedSteps.add(step.id)
      }

      setIsRunning(false)
      onComplete?.(results)
    } catch (error) {
      setIsRunning(false)
      setError(error)
      onError?.(error)
    }
  }

  const retryWorkflow = () => {
    resetSteps()
    setError(null)
    setResults({})
    setCurrentStepId(undefined)
    startWorkflow()
  }

  const retryStep = async (stepId: string) => {
    const step = steps.find(s => s.id === stepId)
    if (!step || !step.retryable) return

    updateStep(stepId, { status: 'pending', progress: 0 })
    setError(null)

    try {
      await executeStep(step)
    } catch (error) {
      // Error already handled in executeStep
    }
  }

  const getWorkflowStatus = () => {
    const completed = progressSteps.filter(s => s.status === 'completed').length
    const failed = progressSteps.filter(s => s.status === 'failed').length
    const total = progressSteps.length

    if (failed > 0) return 'failed'
    if (completed === total) return 'completed'
    if (isRunning) return 'running'
    return 'idle'
  }

  const workflowStatus = getWorkflowStatus()

  return (
    <div className={`max-w-4xl mx-auto ${className}`}>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        {description && (
          <p className="mt-2 text-gray-600">{description}</p>
        )}

        {/* Status Badge */}
        <div className="mt-4 flex items-center space-x-4">
          <span className={`inline-flex px-3 py-1 text-sm font-medium rounded-full ${
            workflowStatus === 'completed'
              ? 'bg-green-100 text-green-800'
              : workflowStatus === 'failed'
              ? 'bg-red-100 text-red-800'
              : workflowStatus === 'running'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-gray-100 text-gray-800'
          }`}>
            {workflowStatus === 'completed' && <CheckCircle className="h-4 w-4 mr-1" />}
            {workflowStatus === 'failed' && <AlertCircle className="h-4 w-4 mr-1" />}
            {workflowStatus === 'running' && <Clock className="h-4 w-4 mr-1" />}
            {workflowStatus.charAt(0).toUpperCase() + workflowStatus.slice(1)}
          </span>

          {workflowStatus === 'failed' && (
            <Button onClick={retryWorkflow} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-1" />
              Retry All
            </Button>
          )}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Workflow Error
              </h3>
              <p className="mt-1 text-sm text-red-700">
                {error instanceof Error ? error.message : 'An unexpected error occurred'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Progress Indicator */}
      <ProgressIndicator
        steps={progressSteps}
        currentStepId={currentStepId}
        showEstimatedTime={true}
        onStepClick={(step) => {
          if (step.status === 'failed' && steps.find(s => s.id === step.id)?.retryable) {
            retryStep(step.id)
          }
        }}
      />

      {/* Action Buttons */}
      <div className="mt-8 flex justify-center space-x-4">
        {workflowStatus === 'idle' && (
          <Button onClick={startWorkflow} size="lg">
            Start Workflow
          </Button>
        )}

        {workflowStatus === 'completed' && (
          <div className="flex space-x-4">
            <Button onClick={() => router.push('/dashboard')}>
              Back to Dashboard
            </Button>
            <Button onClick={retryWorkflow} variant="outline">
              Run Again
            </Button>
          </div>
        )}

        {workflowStatus === 'failed' && (
          <Button onClick={retryWorkflow}>
            Retry Workflow
          </Button>
        )}
      </div>

      {/* Results Summary */}
      {workflowStatus === 'completed' && Object.keys(results).length > 0 && (
        <div className="mt-8 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-green-800 mb-4">
            Workflow Completed Successfully
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(results).map(([stepId, result]) => {
              const step = steps.find(s => s.id === stepId)
              return (
                <div key={stepId} className="bg-white rounded p-3">
                  <p className="text-sm font-medium text-gray-900">{step?.label}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {typeof result === 'string' ? result : 'Completed successfully'}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// Pre-built workflow templates
export const workflowTemplates = {
  // File generation workflow
  fileGeneration: (params: {
    type: 'image' | 'document' | 'spreadsheet' | 'presentation'
    input: any
  }): WorkflowStep[] => [
    {
      id: 'validate-input',
      label: 'Validate Input',
      description: 'Checking input parameters and permissions',
      estimatedTime: 5,
      action: async () => {
        // Validation logic
        await new Promise(resolve => setTimeout(resolve, 1000))
        return { valid: true }
      }
    },
    {
      id: 'prepare-data',
      label: 'Prepare Data',
      description: 'Formatting data for processing',
      estimatedTime: 10,
      dependencies: ['validate-input'],
      action: async () => {
        // Data preparation logic
        await new Promise(resolve => setTimeout(resolve, 2000))
        return { prepared: true }
      }
    },
    {
      id: 'generate-content',
      label: 'Generate Content',
      description: `Creating ${params.type} using AI services`,
      estimatedTime: 30,
      dependencies: ['prepare-data'],
      action: async () => {
        // AI generation logic
        await new Promise(resolve => setTimeout(resolve, 5000))
        return { url: 'generated-file-url', type: params.type }
      }
    },
    {
      id: 'process-result',
      label: 'Process Result',
      description: 'Finalizing and optimizing the generated file',
      estimatedTime: 15,
      dependencies: ['generate-content'],
      action: async () => {
        // Result processing logic
        await new Promise(resolve => setTimeout(resolve, 3000))
        return { processed: true }
      }
    }
  ],

  // Batch processing workflow
  batchProcessing: (params: { files: File[] }): WorkflowStep[] => [
    {
      id: 'validate-files',
      label: 'Validate Files',
      description: `Checking ${params.files.length} files for security and compatibility`,
      estimatedTime: 10,
      action: async () => {
        // File validation logic
        await new Promise(resolve => setTimeout(resolve, 2000))
        return { validCount: params.files.length }
      }
    },
    {
      id: 'upload-files',
      label: 'Upload Files',
      description: 'Securely uploading files to processing queue',
      estimatedTime: 20,
      dependencies: ['validate-files'],
      action: async () => {
        // File upload logic
        await new Promise(resolve => setTimeout(resolve, 4000))
        return { uploadedCount: params.files.length }
      }
    },
    {
      id: 'process-batch',
      label: 'Process Batch',
      description: 'Applying transformations to all files',
      estimatedTime: 60,
      dependencies: ['upload-files'],
      action: async () => {
        // Batch processing logic
        await new Promise(resolve => setTimeout(resolve, 10000))
        return { processedCount: params.files.length }
      }
    },
    {
      id: 'generate-report',
      label: 'Generate Report',
      description: 'Creating processing summary and results',
      estimatedTime: 10,
      dependencies: ['process-batch'],
      action: async () => {
        // Report generation logic
        await new Promise(resolve => setTimeout(resolve, 2000))
        return { reportUrl: 'batch-report-url' }
      }
    }
  ]
}