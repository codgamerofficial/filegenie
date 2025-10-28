# FileGenie UI/UX Design and Component Library

## Overview
FileGenie features a modern, intuitive interface built with React/Next.js and Material-UI/Tailwind CSS. The design emphasizes ease of use, visual feedback, and progressive disclosure for complex features.

## Design System

### Color Palette
```css
:root {
  --primary-50: #f0f9ff;
  --primary-100: #e0f2fe;
  --primary-500: #0ea5e9;
  --primary-600: #0284c7;
  --primary-900: #0c4a6e;

  --success-500: #10b981;
  --warning-500: #f59e0b;
  --error-500: #ef4444;

  --gray-50: #f9fafb;
  --gray-100: #f3f4f6;
  --gray-500: #6b7280;
  --gray-900: #111827;
}
```

### Typography Scale
```css
.text-xs { font-size: 0.75rem; line-height: 1rem; }
.text-sm { font-size: 0.875rem; line-height: 1.25rem; }
.text-base { font-size: 1rem; line-height: 1.5rem; }
.text-lg { font-size: 1.125rem; line-height: 1.75rem; }
.text-xl { font-size: 1.25rem; line-height: 1.75rem; }
.text-2xl { font-size: 1.5rem; line-height: 2rem; }
.text-3xl { font-size: 1.875rem; line-height: 2.25rem; }
```

## Main Application Layout

### Header Component
```jsx
const Header = ({ user, onSignOut }) => (
  <header className="bg-white shadow-sm border-b">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center h-16">
        <div className="flex items-center">
          <Logo />
          <nav className="hidden md:flex ml-8 space-x-8">
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/convert">Convert</NavLink>
            <NavLink to="/generate">Generate</NavLink>
          </nav>
        </div>
        <div className="flex items-center space-x-4">
          <SubscriptionBadge tier={user.tier} />
          <UserMenu user={user} onSignOut={onSignOut} />
        </div>
      </div>
    </div>
  </header>
);
```

### Sidebar Navigation
```jsx
const Sidebar = ({ activeSection, onSectionChange }) => (
  <aside className="w-64 bg-gray-50 min-h-screen">
    <nav className="mt-8">
      <SidebarItem
        icon={<HomeIcon />}
        label="Dashboard"
        active={activeSection === 'dashboard'}
        onClick={() => onSectionChange('dashboard')}
      />
      <SidebarItem
        icon={<ConvertIcon />}
        label="File Conversion"
        active={activeSection === 'convert'}
        onClick={() => onSectionChange('convert')}
      />
      <SidebarItem
        icon={<GenerateIcon />}
        label="AI Generation"
        active={activeSection === 'generate'}
        onClick={() => onSectionChange('generate')}
      />
      <SidebarItem
        icon={<BatchIcon />}
        label="Batch Processing"
        active={activeSection === 'batch'}
        onClick={() => onSectionChange('batch')}
      />
    </nav>
  </aside>
);
```

## Core Feature Components

### File Upload Zone
```jsx
const FileUploadZone = ({ onFilesSelected, accept, multiple = false }) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    onFilesSelected(files);
  };

  return (
    <div
      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
        isDragOver ? 'border-primary-500 bg-primary-50' : 'border-gray-300'
      }`}
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      <UploadIcon className="mx-auto h-12 w-12 text-gray-400" />
      <p className="mt-2 text-sm text-gray-600">
        Drag and drop files here, or <button className="text-primary-600 hover:text-primary-500">browse</button>
      </p>
      <p className="text-xs text-gray-500 mt-1">
        Supports: {accept.join(', ')} (max {multiple ? '10 files' : '1 file'})
      </p>
    </div>
  );
};
```

### Conversion Progress Indicator
```jsx
const ConversionProgress = ({ conversion }) => (
  <div className="bg-white rounded-lg shadow p-6">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-lg font-medium">{conversion.type}</h3>
      <StatusBadge status={conversion.status} />
    </div>

    {conversion.status === 'processing' && (
      <div className="mb-4">
        <div className="flex justify-between text-sm text-gray-600 mb-1">
          <span>Processing...</span>
          <span>{conversion.progress}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${conversion.progress}%` }}
          />
        </div>
      </div>
    )}

    {conversion.error && (
      <div className="bg-red-50 border border-red-200 rounded p-3">
        <p className="text-red-800 text-sm">{conversion.error}</p>
      </div>
    )}

    {conversion.status === 'completed' && (
      <div className="flex space-x-2">
        <Button variant="primary" onClick={() => downloadFile(conversion.outputUrl)}>
          Download
        </Button>
        <Button variant="secondary" onClick={() => shareFile(conversion.outputUrl)}>
          Share
        </Button>
      </div>
    )}
  </div>
);
```

### AI Generation Form
```jsx
const TextToImageForm = ({ onSubmit, isLoading }) => {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('realistic');
  const [size, setSize] = useState('1024x1024');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ prompt, style, size });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Describe your image
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="A serene mountain landscape at sunset..."
          className="w-full h-32 p-3 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
          maxLength={1000}
        />
        <p className="text-xs text-gray-500 mt-1">{prompt.length}/1000 characters</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Style
          </label>
          <select
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md"
          >
            <option value="realistic">Realistic</option>
            <option value="artistic">Artistic</option>
            <option value="cartoon">Cartoon</option>
            <option value="abstract">Abstract</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Size
          </label>
          <select
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md"
          >
            <option value="512x512">512x512</option>
            <option value="1024x1024">1024x1024</option>
            <option value="1024x1792">1024x1792 (Portrait)</option>
          </select>
        </div>
      </div>

      <Button
        type="submit"
        disabled={!prompt.trim() || isLoading}
        className="w-full"
      >
        {isLoading ? 'Generating...' : 'Generate Image'}
      </Button>
    </form>
  );
};
```

## Dashboard Components

### Usage Analytics Cards
```jsx
const UsageCard = ({ title, value, limit, icon: Icon }) => (
  <div className="bg-white rounded-lg shadow p-6">
    <div className="flex items-center">
      <div className="p-2 bg-primary-100 rounded-lg">
        <Icon className="h-6 w-6 text-primary-600" />
      </div>
      <div className="ml-4">
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {limit && (
          <p className="text-xs text-gray-500">
            of {limit} used ({Math.round((value/limit)*100)}%)
          </p>
        )}
      </div>
    </div>
    {limit && (
      <div className="mt-4">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary-600 h-2 rounded-full"
            style={{ width: `${Math.min((value/limit)*100, 100)}%` }}
          />
        </div>
      </div>
    )}
  </div>
);
```

### Recent Activity Feed
```jsx
const ActivityFeed = ({ activities }) => (
  <div className="bg-white rounded-lg shadow">
    <div className="px-6 py-4 border-b border-gray-200">
      <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
    </div>
    <div className="divide-y divide-gray-200">
      {activities.map((activity) => (
        <div key={activity.id} className="px-6 py-4">
          <div className="flex items-center">
            <ActivityIcon type={activity.type} />
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium text-gray-900">
                {activity.description}
              </p>
              <p className="text-xs text-gray-500">
                {formatDistanceToNow(activity.createdAt)} ago
              </p>
            </div>
            <StatusBadge status={activity.status} />
          </div>
        </div>
      ))}
    </div>
  </div>
);
```

## User Flow Wireframes

### Landing Page
```
┌─────────────────────────────────────────────────────────────┐
│ [Logo] FileGenie              [Sign In] [Sign Up]           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│           Transform Text into Files with AI                 │
│                                                             │
│  [Text to Image] [Text to PDF] [Text to Video] [Text to Doc] │
│                                                             │
│  Features:                                                 │
│  ✓ AI-Powered Generation                                   │
│  ✓ Batch Processing                                        │
│  ✓ High-Quality Output                                     │
│  ✓ Secure & Fast                                           │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  How it works:                                             │
│  1. Enter your text                                        │
│  2. Choose format                                          │
│  3. Generate & download                                    │
└─────────────────────────────────────────────────────────────┘
```

### Conversion Interface
```
┌─────────────────────────────────────────────────────────────┐
│ [Dashboard] [Convert] [Generate] [Batch] [Settings]        │
├─────────────────────┬───────────────────────────────────────┤
│                     │                                       │
│  Conversion Tools   │  ┌─────────────────────────────────┐  │
│                     │  │ Select Conversion Type          │  │
│  ▶ Text to Image    │  │                                 │  │
│  ▶ PDF to Text      │  │ [Text to Image ▼] [PDF to Text] │  │
│  ▶ CSV to Excel     │  │                                 │  │
│  ▶ Image Resize     │  └─────────────────────────────────┘  │
│                     │                                       │
│                     │  ┌─────────────────────────────────┐  │
│                     │  │ Describe your image...          │  │
│                     │  │                                 │  │
│                     │  │ Style: [Realistic ▼] Size: [1024x1024 ▼] │
│                     │  │                                 │  │
│                     │  │            [Generate]           │  │
│                     │  └─────────────────────────────────┘  │
├─────────────────────┴───────────────────────────────────────┤
│ Progress: [████████████████████████░░░░] 75%               │
└─────────────────────────────────────────────────────────────┘
```

### Batch Processing Interface
```
┌─────────────────────────────────────────────────────────────┐
│ Batch Processing - Convert Multiple Files                  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Drop files here or click to browse                  │    │
│  │                                                     │    │
│  │ [Upload Files]                                      │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  Selected Files: 5 files (2.3 MB)                          │
│  ▶ document1.pdf → document1.docx                          │
│  ▶ image1.jpg → image1_800x600.jpg                        │
│  ▶ ...                                                     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Output Settings                                      │    │
│  │ Quality: [High ▼] Format: [Auto ▼]                   │    │
│  │ [Start Batch Conversion]                              │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│ Overall Progress: [██████████████░░░░░░░░] 45%             │
│ Completed: 2/5 files  •  Estimated time: 3 min remaining   │
└─────────────────────────────────────────────────────────────┘
```

## Responsive Design

### Mobile-First Approach
```css
/* Mobile styles */
.conversion-form {
  padding: 1rem;
}

.file-upload-zone {
  min-height: 120px;
  padding: 1rem;
}

/* Tablet styles */
@media (min-width: 768px) {
  .conversion-form {
    padding: 2rem;
  }

  .sidebar {
    display: block;
  }
}

/* Desktop styles */
@media (min-width: 1024px) {
  .main-content {
    margin-left: 256px; /* sidebar width */
  }

  .conversion-form {
    max-width: 800px;
    margin: 0 auto;
  }
}
```

## Accessibility Features

### Keyboard Navigation
```jsx
const AccessibleButton = ({ children, onClick, ...props }) => (
  <button
    onClick={onClick}
    onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick();
      }
    }}
    tabIndex={0}
    role="button"
    aria-pressed={props.pressed}
    {...props}
  >
    {children}
  </button>
);
```

### Screen Reader Support
```jsx
const FileUploadZone = ({ onFilesSelected }) => (
  <div
    role="button"
    tabIndex={0}
    aria-label="Upload files by dragging and dropping or clicking to browse"
    onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        // Trigger file picker
      }
    }}
    onClick={() => {/* Open file picker */}}
  >
    {/* Visual content */}
  </div>
);
```

## Error Handling UI

### Error States
```jsx
const ErrorMessage = ({ error, onRetry }) => (
  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
    <div className="flex">
      <AlertIcon className="h-5 w-5 text-red-400" />
      <div className="ml-3">
        <h3 className="text-sm font-medium text-red-800">
          {error.title || 'An error occurred'}
        </h3>
        <p className="text-sm text-red-700 mt-1">
          {error.message}
        </p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-2 text-sm text-red-600 hover:text-red-500"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  </div>
);
```

### Loading States
```jsx
const LoadingSpinner = ({ size = 'md', message }) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12'
  };

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className={`${sizeClasses[size]} animate-spin rounded-full border-2 border-primary-600 border-t-transparent`} />
      {message && <p className="mt-2 text-sm text-gray-600">{message}</p>}
    </div>
  );
};
```

## Component Library Structure

```
src/components/
├── common/
│   ├── Button/
│   │   ├── Button.jsx
│   │   ├── Button.stories.jsx
│   │   └── index.js
│   ├── Input/
│   ├── Modal/
│   └── ...
├── features/
│   ├── conversion/
│   │   ├── ConversionForm.jsx
│   │   ├── ConversionProgress.jsx
│   │   └── ...
│   ├── dashboard/
│   └── ...
└── layout/
    ├── Header.jsx
    ├── Sidebar.jsx
    └── ...
```

## Testing Strategy

### Component Testing
```jsx
// Button.test.jsx
import { render, screen, fireEvent } from '@testing-library/react';
import Button from './Button';

test('renders button with text', () => {
  render(<Button>Click me</Button>);
  expect(screen.getByText('Click me')).toBeInTheDocument();
});

test('calls onClick when clicked', () => {
  const handleClick = jest.fn();
  render(<Button onClick={handleClick}>Click me</Button>);
  fireEvent.click(screen.getByText('Click me'));
  expect(handleClick).toHaveBeenCalledTimes(1);
});
```

### Visual Regression Testing
```javascript
// storybook.test.js
import { test, expect } from '@playwright/test';

test('Button component visual regression', async ({ page }) => {
  await page.goto('http://localhost:6006/?path=/story/button--primary');
  await expect(page).toHaveScreenshot('button-primary.png');
});
```

## Performance Optimization

### Code Splitting
```jsx
const ConversionPage = lazy(() => import('./pages/ConversionPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));

// In App.jsx
<Suspense fallback={<LoadingSpinner />}>
  <Routes>
    <Route path="/convert" element={<ConversionPage />} />
    <Route path="/dashboard" element={<DashboardPage />} />
  </Routes>
</Suspense>
```

### Image Optimization
```jsx
import Image from 'next/image';

const OptimizedImage = ({ src, alt, width, height }) => (
  <Image
    src={src}
    alt={alt}
    width={width}
    height={height}
    loading="lazy"
    placeholder="blur"
    blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ..."
  />
);
```

This comprehensive UI/UX design provides a solid foundation for building an intuitive, accessible, and performant FileGenie platform.