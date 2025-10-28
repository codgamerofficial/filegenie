# FileGenie Subscription Tiers and Authentication Design

## Overview
FileGenie implements a tiered subscription model with Supabase authentication to provide scalable access control and monetization. The system supports free, pro, and enterprise tiers with progressive feature unlocks and usage limits.

## Authentication Architecture

### Supabase Auth Integration
```typescript
// Frontend authentication setup
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

// Authentication methods
const signUp = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: 'User Name'
      }
    }
  })
  return { data, error }
}

const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })
  return { data, error }
}
```

### Laravel Backend Auth
```php
// Laravel authentication middleware
class SupabaseAuthMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        $token = $request->bearerToken();

        if (!$token) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        try {
            $user = SupabaseAuth::verifyToken($token);
            Auth::login($user);
        } catch (Exception $e) {
            return response()->json(['error' => 'Invalid token'], 401);
        }

        return $next($request);
    }
}
```

## Subscription Tiers

### Free Tier
```json
{
  "name": "Free",
  "price": "$0/month",
  "features": {
    "monthly_conversions": 100,
    "storage_limit_gb": 1,
    "max_file_size_mb": 10,
    "supported_formats": [
      "text_to_image",
      "text_to_pdf",
      "csv_to_excel",
      "pdf_to_text"
    ],
    "batch_processing": false,
    "api_access": false,
    "priority_support": false,
    "custom_branding": false
  },
  "limitations": {
    "watermark": true,
    "rate_limit": "10 requests/minute",
    "resolution_limit": "512x512 for images"
  }
}
```

### Pro Tier
```json
{
  "name": "Pro",
  "price": "$19/month",
  "features": {
    "monthly_conversions": 2000,
    "storage_limit_gb": 10,
    "max_file_size_mb": 100,
    "supported_formats": [
      "text_to_image",
      "text_to_doc",
      "text_to_pdf",
      "text_to_video",
      "text_to_excel",
      "csv_to_excel",
      "pdf_to_text",
      "pdf_to_doc",
      "pdf_to_image",
      "image_resize",
      "pdf_merge"
    ],
    "batch_processing": true,
    "api_access": true,
    "priority_support": true,
    "custom_branding": false
  },
  "limitations": {
    "watermark": false,
    "rate_limit": "50 requests/minute",
    "resolution_limit": "1024x1024 for images"
  }
}
```

### Enterprise Tier
```json
{
  "name": "Enterprise",
  "price": "$99/month",
  "features": {
    "monthly_conversions": 10000,
    "storage_limit_gb": 100,
    "max_file_size_mb": 500,
    "supported_formats": "all",
    "batch_processing": true,
    "api_access": true,
    "priority_support": true,
    "custom_branding": true,
    "white_label": true,
    "sso_integration": true,
    "advanced_analytics": true
  },
  "limitations": {
    "watermark": false,
    "rate_limit": "200 requests/minute",
    "resolution_limit": "2048x2048 for images"
  }
}
```

## Billing Integration

### Stripe Integration
```php
// Laravel Cashier setup
use Laravel\Cashier\Billable;

class User extends Authenticatable implements Billable
{
    use Billable;

    protected $fillable = [
        'name',
        'email',
        'stripe_id',
        'subscription_tier'
    ];
}

// Subscription management
class SubscriptionService
{
    public function createSubscription(User $user, string $tier, string $paymentMethodId)
    {
        $prices = [
            'pro' => env('STRIPE_PRO_PRICE_ID'),
            'enterprise' => env('STRIPE_ENTERPRISE_PRICE_ID')
        ];

        $subscription = $user->newSubscription($tier, $prices[$tier])
            ->create($paymentMethodId, [
                'email' => $user->email,
                'name' => $user->name
            ]);

        $user->update(['subscription_tier' => $tier]);

        return $subscription;
    }

    public function cancelSubscription(User $user)
    {
        $user->subscription()->cancel();
        $user->update(['subscription_tier' => 'free']);
    }
}
```

### Usage Tracking and Limits
```php
class UsageService
{
    public function checkLimit(User $user, string $conversionType): bool
    {
        $limits = $this->getTierLimits($user->subscription_tier);
        $currentUsage = $this->getCurrentUsage($user->id, $conversionType);

        return $currentUsage < $limits[$conversionType];
    }

    public function incrementUsage(User $user, string $conversionType)
    {
        DB::table('usage_tracking')->insert([
            'user_id' => $user->id,
            'conversion_type' => $conversionType,
            'created_at' => now()
        ]);
    }

    private function getTierLimits(string $tier): array
    {
        return match($tier) {
            'free' => [
                'monthly_conversions' => 100,
                'storage_gb' => 1
            ],
            'pro' => [
                'monthly_conversions' => 2000,
                'storage_gb' => 10
            ],
            'enterprise' => [
                'monthly_conversions' => 10000,
                'storage_gb' => 100
            ]
        };
    }
}
```

## Access Control Implementation

### Feature Gates
```php
class FeatureGate
{
    public static function canAccess(User $user, string $feature): bool
    {
        $tierFeatures = [
            'free' => ['basic_conversions', 'pdf_export'],
            'pro' => ['basic_conversions', 'pdf_export', 'video_generation', 'batch_processing'],
            'enterprise' => ['basic_conversions', 'pdf_export', 'video_generation', 'batch_processing', 'api_access', 'white_label']
        ];

        return in_array($feature, $tierFeatures[$user->subscription_tier] ?? []);
    }

    public static function getMaxResolution(User $user): string
    {
        return match($user->subscription_tier) {
            'free' => '512x512',
            'pro' => '1024x1024',
            'enterprise' => '2048x2048'
        };
    }
}
```

### Middleware for Route Protection
```php
class SubscriptionMiddleware
{
    public function handle(Request $request, Closure $next, string $requiredTier)
    {
        $user = auth()->user();

        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $tierHierarchy = ['free' => 1, 'pro' => 2, 'enterprise' => 3];
        $userTierLevel = $tierHierarchy[$user->subscription_tier] ?? 0;
        $requiredTierLevel = $tierHierarchy[$requiredTier] ?? 999;

        if ($userTierLevel < $requiredTierLevel) {
            return response()->json([
                'error' => 'Upgrade required',
                'required_tier' => $requiredTier,
                'upgrade_url' => '/billing'
            ], 403);
        }

        return $next($request);
    }
}
```

## User Onboarding Flow

### Registration and Tier Selection
```mermaid
graph TD
    A[User Visits Site] --> B[Sign Up Form]
    B --> C[Email Verification]
    C --> D[Tier Selection Modal]
    D --> E{Free or Paid?}
    E -->|Free| F[Create Free Account]
    E -->|Paid| G[Payment Processing]
    G --> H[Create Paid Account]
    F --> I[Welcome Dashboard]
    H --> I
```

### Upgrade Flow
```mermaid
graph TD
    A[User on Free/Pro] --> B[Hit Usage Limit]
    B --> C[Upgrade Prompt]
    C --> D[Select New Tier]
    D --> E[Payment Processing]
    E --> F[Update Subscription]
    F --> G[Unlock Features]
    G --> H[Continue Usage]
```

## Security Measures

### API Key Management for Enterprise
```php
class ApiKeyService
{
    public function generateKey(User $user, array $permissions = []): string
    {
        $key = 'fg_' . Str::random(32);

        DB::table('api_keys')->insert([
            'user_id' => $user->id,
            'key_hash' => Hash::make($key),
            'permissions' => json_encode($permissions),
            'created_at' => now()
        ]);

        return $key;
    }

    public function validateKey(string $key): ?User
    {
        $hashedKey = DB::table('api_keys')
            ->where('is_active', true)
            ->where('expires_at', '>', now())
            ->get()
            ->first(function ($apiKey) use ($key) {
                return Hash::check($key, $apiKey->key_hash);
            });

        if ($hashedKey) {
            DB::table('api_keys')
                ->where('id', $hashedKey->id)
                ->update(['last_used_at' => now()]);

            return User::find($hashedKey->user_id);
        }

        return null;
    }
}
```

### Rate Limiting
```php
// Laravel rate limiting configuration
class RateLimitServiceProvider extends ServiceProvider
{
    public function boot()
    {
        RateLimiter::for('api', function (Request $request) {
            $user = $request->user();
            $tier = $user ? $user->subscription_tier : 'anonymous';

            $limits = [
                'free' => 10,
                'pro' => 50,
                'enterprise' => 200,
                'anonymous' => 5
            ];

            return Limit::perMinute($limits[$tier] ?? 5)->by($request->ip());
        });
    }
}
```

## Analytics and Reporting

### Usage Analytics
```php
class AnalyticsService
{
    public function trackConversion(User $user, string $type, array $metadata = [])
    {
        DB::table('analytics_events')->insert([
            'user_id' => $user->id,
            'event_type' => 'conversion_completed',
            'event_data' => json_encode([
                'conversion_type' => $type,
                'timestamp' => now(),
                'metadata' => $metadata
            ]),
            'created_at' => now()
        ]);
    }

    public function getUsageReport(User $user, string $period = 'month'): array
    {
        $startDate = match($period) {
            'month' => now()->startOfMonth(),
            'week' => now()->startOfWeek(),
            'day' => now()->startOfDay()
        };

        return DB::table('analytics_events')
            ->where('user_id', $user->id)
            ->where('created_at', '>=', $startDate)
            ->selectRaw('event_type, COUNT(*) as count')
            ->groupBy('event_type')
            ->get()
            ->toArray();
    }
}
```

## Migration and Upgrade Paths

### Free to Pro Migration
- Immediate access to all Pro features
- Prorated billing for remaining month
- Usage limits reset to Pro tier

### Pro to Enterprise Migration
- Gradual feature unlock
- Custom contract negotiation for large teams
- Dedicated account manager assignment

### Downgrade Handling
- Grace period before limiting features
- Data retention for 30 days after downgrade
- Clear communication about feature loss

## Testing Strategy

### Authentication Testing
- JWT token validation
- Session management
- Password reset flows
- Social login integration

### Subscription Testing
- Stripe webhook handling
- Tier upgrade/downgrade flows
- Usage limit enforcement
- Billing cycle management

### Security Testing
- API key rotation
- Rate limit bypass attempts
- Unauthorized access prevention
- Data leakage prevention