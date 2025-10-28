'use client'

import { useState } from 'react'
import { WorkflowManager, workflowTemplates, type WorkflowStep } from '@/components/ui/workflow-manager'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FileUpload } from '@/components/ui/file-upload'

type WorkflowType = 'fileGeneration' | 'batchProcessing' | 'custom'

export default function WorkflowPage() {
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowType>('fileGeneration')
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([])
  const [isWorkflowActive, setIsWorkflowActive] = useState(false)

  // File generation parameters
  const [generationType, setGenerationType] = useState<'image' | 'document' | 'spreadsheet' | 'presentation'>('image')
  const [generationInput, setGenerationInput] = useState('')

  // Batch processing parameters
  const [batchFiles, setBatchFiles] = useState<File[]>([])

  const handleWorkflowSelect = (workflowType: WorkflowType) => {
    setSelectedWorkflow(workflowType)
    setWorkflowSteps([])
    setIsWorkflowActive(false)
  }

  const createWorkflow = () => {
    let steps: WorkflowStep[] = []

    switch (selectedWorkflow) {
      case 'fileGeneration':
        if (!generationInput.trim()) {
          alert('Please enter content to generate')
          return
        }
        steps = workflowTemplates.fileGeneration({
          type: generationType,
          input: generationInput
        })
        break

      case 'batchProcessing':
        if (batchFiles.length === 0) {
          alert('Please select files for batch processing')
          return
        }
        steps = workflowTemplates.batchProcessing({
          files: batchFiles
        })
        break

      case 'custom':
        // Custom workflow would be built by user
        steps = [
          {
            id: 'custom-step-1',
            label: 'Custom Step 1',
            description: 'A custom workflow step',
            estimatedTime: 10,
            action: async () => {
              await new Promise(resolve => setTimeout(resolve, 2000))
              return { result: 'Custom step completed' }
            }
          }
        ]
        break
    }

    setWorkflowSteps(steps)
    setIsWorkflowActive(true)
  }

  const handleWorkflowComplete = (results: Record<string, any>) => {
    console.log('Workflow completed:', results)
    alert('Workflow completed successfully!')
  }

  const handleWorkflowError = (error: any) => {
    console.error('Workflow error:', error)
    alert('Workflow failed: ' + (error instanceof Error ? error.message : 'Unknown error'))
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Workflow Manager</h1>
          <p className="mt-2 text-gray-600">
            Create and execute automated workflows with real-time progress tracking
          </p>
        </div>

        {!isWorkflowActive ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Workflow Selection */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold mb-4">Select Workflow Type</h2>
                <Select value={selectedWorkflow} onValueChange={handleWorkflowSelect}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fileGeneration">File Generation</SelectItem>
                    <SelectItem value="batchProcessing">Batch Processing</SelectItem>
                    <SelectItem value="custom">Custom Workflow</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* File Generation Configuration */}
              {selectedWorkflow === 'fileGeneration' && (
                <div className="bg-white rounded-lg shadow p-6 space-y-4">
                  <h3 className="text-lg font-semibold">File Generation Settings</h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Generation Type
                    </label>
                    <Select value={generationType} onValueChange={(value: any) => setGenerationType(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="image">AI Image</SelectItem>
                        <SelectItem value="document">Document</SelectItem>
                        <SelectItem value="spreadsheet">Spreadsheet</SelectItem>
                        <SelectItem value="presentation">Presentation</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Content Input
                    </label>
                    <Textarea
                      value={generationInput}
                      onChange={(e) => setGenerationInput(e.target.value)}
                      placeholder={`Enter content to generate ${generationType}...`}
                      rows={6}
                    />
                  </div>
                </div>
              )}

              {/* Batch Processing Configuration */}
              {selectedWorkflow === 'batchProcessing' && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="text-lg font-semibold mb-4">Batch Processing Settings</h3>
                  <FileUpload
                    onFilesSelected={setBatchFiles}
                    accept="*/*"
                    multiple={true}
                    maxFiles={20}
                  />
                </div>
              )}

              {/* Create Workflow Button */}
              <div className="bg-white rounded-lg shadow p-6">
                <Button
                  onClick={createWorkflow}
                  className="w-full"
                  size="lg"
                >
                  Create Workflow
                </Button>
              </div>
            </div>

            {/* Preview Panel */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold mb-4">Workflow Preview</h2>

                {selectedWorkflow === 'fileGeneration' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h3 className="font-medium text-blue-900">File Generation Workflow</h3>
                      <p className="text-sm text-blue-700 mt-1">
                        This workflow will generate a {generationType} from your input text using AI services.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-600">1</span>
                        </div>
                        <div>
                          <p className="font-medium">Validate Input</p>
                          <p className="text-sm text-gray-600">Check parameters and permissions</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-600">2</span>
                        </div>
                        <div>
                          <p className="font-medium">Prepare Data</p>
                          <p className="text-sm text-gray-600">Format data for processing</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-600">3</span>
                        </div>
                        <div>
                          <p className="font-medium">Generate {generationType}</p>
                          <p className="text-sm text-gray-600">Create content using AI services</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-600">4</span>
                        </div>
                        <div>
                          <p className="font-medium">Process Result</p>
                          <p className="text-sm text-gray-600">Finalize and optimize output</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {selectedWorkflow === 'batchProcessing' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-green-50 rounded-lg">
                      <h3 className="font-medium text-green-900">Batch Processing Workflow</h3>
                      <p className="text-sm text-green-700 mt-1">
                        This workflow will process {batchFiles.length} files in batch with progress tracking.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-green-600">1</span>
                        </div>
                        <div>
                          <p className="font-medium">Validate Files</p>
                          <p className="text-sm text-gray-600">Security scan and compatibility check</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-green-600">2</span>
                        </div>
                        <div>
                          <p className="font-medium">Upload Files</p>
                          <p className="text-sm text-gray-600">Secure file upload to processing queue</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-green-600">3</span>
                        </div>
                        <div>
                          <p className="font-medium">Process Batch</p>
                          <p className="text-sm text-gray-600">Apply transformations to all files</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-green-600">4</span>
                        </div>
                        <div>
                          <p className="font-medium">Generate Report</p>
                          <p className="text-sm text-gray-600">Create processing summary</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {selectedWorkflow === 'custom' && (
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h3 className="font-medium text-purple-900">Custom Workflow</h3>
                    <p className="text-sm text-purple-700 mt-1">
                      Build your own workflow with custom steps and logic.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Active Workflow */
          <WorkflowManager
            steps={workflowSteps}
            title={`${selectedWorkflow.charAt(0).toUpperCase() + selectedWorkflow.slice(1).replace(/([A-Z])/g, ' $1')} Workflow`}
            description="Monitor the progress of your automated workflow in real-time"
            onComplete={handleWorkflowComplete}
            onError={handleWorkflowError}
            autoStart={true}
          />
        )}
      </div>
    </div>
  )
}