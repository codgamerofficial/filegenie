# FileGenie Database Schema

## Overview
The database schema is designed using Supabase (PostgreSQL) to support user management, file operations, subscriptions, and analytics for the FileGenie SaaS platform.

## Core Tables

### users
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    avatar_url TEXT,
    subscription_tier VARCHAR(50) DEFAULT 'free',
    subscription_status VARCHAR(50) DEFAULT 'active',
    usage_limits JSONB DEFAULT '{"monthly_conversions": 100, "storage_gb": 1}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### files
```sql
CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    original_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    storage_bucket VARCHAR(100) DEFAULT 'files',
    is_temporary BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### conversions
```sql
CREATE TABLE conversions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    conversion_type VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    input_files JSONB,
    output_files JSONB,
    parameters JSONB,
    progress_percentage INTEGER DEFAULT 0,
    error_message TEXT,
    processing_time_seconds INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);
```

### subscriptions
```sql
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    stripe_subscription_id VARCHAR(255),
    tier VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'active',
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### billing_history
```sql
CREATE TABLE billing_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id),
    stripe_invoice_id VARCHAR(255),
    amount_cents INTEGER NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(50) DEFAULT 'paid',
    billing_period_start TIMESTAMP WITH TIME ZONE,
    billing_period_end TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### analytics_events
```sql
CREATE TABLE analytics_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL,
    event_data JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### api_keys
```sql
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    key_hash VARCHAR(255) UNIQUE NOT NULL,
    permissions JSONB DEFAULT '["read", "convert"]',
    last_used_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Indexes

```sql
-- Performance indexes
CREATE INDEX idx_files_user_id ON files(user_id);
CREATE INDEX idx_conversions_user_id ON conversions(user_id);
CREATE INDEX idx_conversions_status ON conversions(status);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_analytics_events_user_id ON analytics_events(user_id);
CREATE INDEX idx_analytics_events_type ON analytics_events(event_type);
CREATE INDEX idx_api_keys_user_id ON api_keys(user_id);

-- Composite indexes for common queries
CREATE INDEX idx_conversions_user_status ON conversions(user_id, status);
CREATE INDEX idx_analytics_user_date ON analytics_events(user_id, created_at);
```

## Row Level Security (RLS) Policies

```sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE files ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

-- Users can only access their own data
CREATE POLICY users_own_data ON users FOR ALL USING (auth.uid() = id);

-- Files policy
CREATE POLICY files_own_data ON files FOR ALL USING (auth.uid() = user_id);

-- Conversions policy
CREATE POLICY conversions_own_data ON conversions FOR ALL USING (auth.uid() = user_id);

-- Subscriptions policy
CREATE POLICY subscriptions_own_data ON subscriptions FOR ALL USING (auth.uid() = user_id);

-- Billing history policy
CREATE POLICY billing_own_data ON billing_history FOR ALL USING (auth.uid() = user_id);

-- Analytics policy
CREATE POLICY analytics_own_data ON analytics_events FOR ALL USING (auth.uid() = user_id);

-- API keys policy
CREATE POLICY api_keys_own_data ON api_keys FOR ALL USING (auth.uid() = user_id);
```

## Views

### user_usage_summary
```sql
CREATE VIEW user_usage_summary AS
SELECT
    u.id,
    u.email,
    u.subscription_tier,
    COUNT(c.id) as total_conversions,
    COUNT(CASE WHEN c.status = 'completed' THEN 1 END) as completed_conversions,
    COUNT(CASE WHEN c.status = 'failed' THEN 1 END) as failed_conversions,
    COALESCE(SUM(c.processing_time_seconds), 0) as total_processing_time,
    COALESCE(SUM(f.file_size), 0) as total_storage_used
FROM users u
LEFT JOIN conversions c ON u.id = c.user_id
LEFT JOIN files f ON u.id = f.user_id
GROUP BY u.id, u.email, u.subscription_tier;
```

### conversion_stats
```sql
CREATE VIEW conversion_stats AS
SELECT
    conversion_type,
    status,
    COUNT(*) as count,
    AVG(processing_time_seconds) as avg_processing_time,
    MIN(created_at) as first_conversion,
    MAX(created_at) as last_conversion
FROM conversions
GROUP BY conversion_type, status;
```

## Functions

### update_updated_at_column
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';
```

### Triggers

```sql
-- Auto-update updated_at columns
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## Data Types

### Conversion Types Enum
```sql
CREATE TYPE conversion_type AS ENUM (
    'text_to_image',
    'text_to_doc',
    'text_to_pdf',
    'text_to_video',
    'text_to_excel',
    'text_to_csv',
    'csv_to_excel',
    'pdf_to_text',
    'pdf_to_doc',
    'pdf_to_image',
    'image_resize',
    'image_compress',
    'pdf_merge',
    'ppt_create'
);
```

### Subscription Tiers Enum
```sql
CREATE TYPE subscription_tier AS ENUM (
    'free',
    'pro',
    'enterprise'
);
```

## Migration Strategy

1. **Initial Setup**: Create all tables, indexes, and policies
2. **Data Seeding**: Populate initial subscription tiers and conversion types
3. **Testing**: Validate RLS policies and performance
4. **Backup**: Implement automated backups and point-in-time recovery
5. **Monitoring**: Set up alerts for storage usage and performance metrics