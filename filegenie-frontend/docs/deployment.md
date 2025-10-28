# FileGenie Deployment Guide

This guide covers deploying FileGenie to Vercel with proper configuration for production use.

## Prerequisites

- Vercel account
- Supabase project
- Domain name (optional)
- API keys for external services

## Vercel Deployment

### 1. Connect Repository

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "New Project"
3. Import your GitHub repository
4. Configure project settings:

```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "installCommand": "npm install",
  "outputDirectory": ".next"
}
```

### 2. Environment Variables

Set the following environment variables in Vercel:

#### Required Variables
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=https://your-app.vercel.app/api

# AI Service Keys
OPENAI_API_KEY=sk-...
STABILITY_API_KEY=sk-...
ELEVENLABS_API_KEY=...
RUNWAY_API_KEY=...
```

#### Production Variables
```env
NODE_ENV=production
VERCEL_ENV=production
VERCEL_URL=https://your-app.vercel.app

# Stripe (for billing)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Security
JWT_SECRET=your_secure_jwt_secret
ENCRYPTION_KEY=32_character_random_string

# Monitoring
SENTRY_DSN=https://...
```

### 3. Build Configuration

The `vercel.json` file is already configured with:

- Next.js build settings
- Security headers
- API function configuration
- Cache control headers

### 4. Domain Configuration

1. In Vercel dashboard, go to your project settings
2. Navigate to "Domains"
3. Add your custom domain
4. Configure DNS records as instructed

## Supabase Configuration

### 1. Database Setup

Run the SQL migrations from `database_schema.md`:

```sql
-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create tables (copy from database_schema.md)
-- ... (all table creation statements)

-- Set up Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
-- ... (all RLS policies)
```

### 2. Authentication Configuration

1. Go to Authentication > Settings in Supabase dashboard
2. Configure site URL: `https://your-app.vercel.app`
3. Configure redirect URLs:
   - `https://your-app.vercel.app/auth/callback`
   - `https://your-app.vercel.app/dashboard`

### 3. Storage Configuration

1. Create storage buckets:
   - `files` - for user file uploads
   - `generated` - for AI-generated content
   - `temp` - for temporary files

2. Configure bucket policies for secure access

## External Services Setup

### OpenAI
1. Get API key from [OpenAI Platform](https://platform.openai.com)
2. Add to Vercel environment variables

### Stability AI
1. Get API key from [Stability AI](https://platform.stability.ai)
2. Add to Vercel environment variables

### ElevenLabs
1. Get API key from [ElevenLabs](https://elevenlabs.io)
2. Add to Vercel environment variables

### Runway ML
1. Get API key from [Runway ML](https://runwayml.com)
2. Add to Vercel environment variables

### Stripe (Optional)
1. Create Stripe account
2. Get publishable and secret keys
3. Set up webhooks for subscription events
4. Configure webhook endpoint: `https://your-app.vercel.app/api/webhooks/stripe`

## Testing Deployment

### 1. Development Testing

```bash
# Test locally
npm run dev

# Test build
npm run build
npm run start
```

### 2. Staging Deployment

```bash
# Deploy to staging
npm run deploy:staging
```

### 3. Production Deployment

```bash
# Deploy to production
npm run deploy
```

Or push to main branch for automatic deployment.

## Monitoring and Maintenance

### Vercel Analytics
- Monitor performance metrics
- Track error rates
- Analyze user behavior

### Supabase Monitoring
- Database performance
- API usage
- Storage usage

### Error Tracking
Configure Sentry for error monitoring:

```env
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
```

## Scaling Considerations

### Vercel Limits
- Function execution time: 10 seconds (Hobby), 30 seconds (Pro)
- Memory: 1024MB (Hobby), 3008MB (Pro)
- Concurrent functions: 100 (Hobby), 1000 (Pro)

### Supabase Limits
- Database size: 500MB (Free), 8GB (Pro)
- Bandwidth: 50GB (Free), 250GB (Pro)
- API rate limits vary by plan

### Optimization Strategies

1. **Caching**: Implement Redis for session and data caching
2. **CDN**: Use Vercel's global CDN for static assets
3. **Database Indexing**: Optimize queries with proper indexes
4. **File Storage**: Use Supabase Storage for efficient file handling

## Troubleshooting

### Common Issues

1. **Build Failures**
   - Check Node.js version compatibility
   - Verify all environment variables are set
   - Check package.json for correct dependencies

2. **Authentication Issues**
   - Verify Supabase URL and keys
   - Check redirect URLs in Supabase settings
   - Ensure middleware is configured correctly

3. **API Timeouts**
   - Optimize database queries
   - Implement proper error handling
   - Consider upgrading Vercel plan for longer timeouts

4. **File Upload Issues**
   - Check Supabase storage policies
   - Verify file size limits
   - Ensure proper CORS configuration

### Logs and Debugging

```bash
# Vercel logs
vercel logs

# Supabase logs
# Check in Supabase dashboard under Logs

# Browser console
# Check for client-side errors
```

## Backup and Recovery

### Database Backups
- Supabase provides automatic daily backups
- Export important data regularly
- Test restore procedures

### File Backups
- Supabase Storage redundancy
- Implement backup strategy for critical files
- Regular integrity checks

## Security Checklist

- [ ] Environment variables properly configured
- [ ] HTTPS enabled (automatic on Vercel)
- [ ] CORS properly configured
- [ ] Rate limiting implemented
- [ ] Input validation active
- [ ] File upload security enabled
- [ ] Authentication working
- [ ] Authorization policies set
- [ ] Audit logging enabled

## Performance Optimization

### Frontend
- Enable Next.js optimizations
- Implement proper caching strategies
- Optimize bundle size
- Use CDN for static assets

### Backend
- Optimize database queries
- Implement caching layers
- Use connection pooling
- Monitor API performance

## Support and Maintenance

- Monitor error rates and performance
- Keep dependencies updated
- Regular security audits
- Plan for scaling as user base grows