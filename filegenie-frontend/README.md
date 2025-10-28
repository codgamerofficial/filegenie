# FileGenie Frontend

A modern, secure, and scalable SaaS web platform for creative and productivity file generation and conversion.

## 🚀 Features

- **AI-Powered Generation**: Text-to-image, document, video, and spreadsheet creation
- **File Conversion**: Convert between PDF, Word, Excel, CSV, and image formats
- **Batch Processing**: Handle multiple files simultaneously with progress tracking
- **Secure File Handling**: Malware scanning, encryption, and secure uploads
- **Real-time Progress**: Live workflow monitoring with detailed status updates
- **API Integration**: RESTful API for automated workflows
- **User Management**: Authentication, subscriptions, and billing
- **Analytics Dashboard**: Usage tracking and performance insights

## 🛠 Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + Custom Components
- **Authentication**: Supabase Auth
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Vercel
- **State Management**: React Hooks

## 📋 Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- Vercel account (for deployment)

## 🚀 Getting Started

### 1. Clone and Install

```bash
git clone <repository-url>
cd filegenie-frontend
npm install
```

### 2. Environment Setup

Copy the example environment file:

```bash
cp .env.example .env.local
```

Fill in your environment variables:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3000/api

# AI Service Keys
OPENAI_API_KEY=your_openai_api_key
STABILITY_API_KEY=your_stability_api_key
ELEVENLABS_API_KEY=your_elevenlabs_api_key
RUNWAY_API_KEY=your_runway_api_key
```

### 3. Supabase Setup

1. Create a new Supabase project
2. Run the SQL migrations from `database_schema.md`
3. Configure authentication providers
4. Set up storage buckets for file uploads

### 4. Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📜 Available Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run preview      # Preview production build

# Code Quality
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint issues
npm run type-check   # Run TypeScript checks

# Testing
npm run test         # Run tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage

# Deployment
npm run deploy       # Deploy to Vercel production
npm run deploy:staging # Deploy to Vercel staging
```

## 🏗 Project Structure

```
filegenie-frontend/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # Dashboard pages
│   ├── generate/          # Generation pages
│   ├── workflow/          # Workflow pages
│   └── globals.css        # Global styles
├── components/            # React components
│   ├── ui/               # Reusable UI components
│   └── ...               # Feature components
├── lib/                  # Utility libraries
│   ├── api.ts           # API client
│   ├── supabase.ts      # Supabase client
│   ├── security.ts      # Security utilities
│   └── utils.ts         # General utilities
├── public/              # Static assets
├── vercel.json         # Vercel configuration
├── tailwind.config.js  # Tailwind configuration
├── next.config.js      # Next.js configuration
└── package.json        # Dependencies
```

## 🔒 Security Features

- **File Validation**: Type, size, and malware scanning
- **Input Sanitization**: XSS prevention and SQL injection protection
- **Rate Limiting**: API abuse prevention
- **CSRF Protection**: Cross-site request forgery prevention
- **Secure Headers**: CSP, HSTS, XSS protection
- **Encryption**: Data encryption for sensitive operations

## 🚀 Deployment

### Vercel Deployment

1. Connect your repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Environment Variables for Production

Make sure to set these in your Vercel project settings:

```env
NODE_ENV=production
NEXT_PUBLIC_SUPABASE_URL=your_production_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_supabase_anon_key
OPENAI_API_KEY=your_openai_key
# ... other production keys
```

## 🧪 Testing

```bash
# Run all tests
npm run test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

## 📊 Monitoring

The application includes built-in monitoring features:

- **Error Tracking**: Sentry integration for error monitoring
- **Performance Monitoring**: Vercel Analytics for performance metrics
- **Security Logging**: Comprehensive audit trails
- **Usage Analytics**: User behavior and feature usage tracking

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, email support@filegenie.com or join our Discord community.

## 📚 Documentation

- [API Documentation](./docs/api.md)
- [Component Library](./docs/components.md)
- [Deployment Guide](./docs/deployment.md)
- [Security Guide](./docs/security.md)
