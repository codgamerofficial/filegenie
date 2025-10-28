# FileGenie API Integrations Plan

## Overview
FileGenie requires integration with multiple AI services and external APIs to provide comprehensive file generation and conversion capabilities. This document outlines the integration strategy, fallback mechanisms, and implementation approach.

## Core AI Service Integrations

### 1. Text-to-Image Generation

#### Primary: OpenAI DALL·E API
```json
{
  "endpoint": "https://api.openai.com/v1/images/generations",
  "method": "POST",
  "headers": {
    "Authorization": "Bearer {API_KEY}",
    "Content-Type": "application/json"
  },
  "payload": {
    "prompt": "string (max 1000 chars)",
    "n": 1,
    "size": "1024x1024|512x512|256x256",
    "response_format": "url|b64_json"
  },
  "rate_limits": "50 images/minute, 500/month (free tier)",
  "cost": "$0.020/image (1024x1024)"
}
```

#### Fallback: Stability AI
```json
{
  "endpoint": "https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image",
  "method": "POST",
  "headers": {
    "Accept": "application/json",
    "Authorization": "Bearer {API_KEY}",
    "Content-Type": "application/json"
  },
  "payload": {
    "text_prompts": [{"text": "string", "weight": 1}],
    "cfg_scale": 7,
    "clip_guidance_preset": "FAST_BLUE",
    "height": 1024,
    "width": 1024,
    "samples": 1,
    "steps": 30
  },
  "rate_limits": "150 images/minute",
  "cost": "$0.04/image (1024x1024)"
}
```

### 2. Text-to-Video Generation

#### Primary: Runway ML
```json
{
  "endpoint": "https://api.runwayml.com/v1/image_to_video",
  "method": "POST",
  "headers": {
    "Authorization": "Bearer {API_KEY}",
    "Content-Type": "application/json"
  },
  "payload": {
    "model": "gen-3-alpha-turbo",
    "prompt_image": "data:image/jpeg;base64,{base64_image}",
    "prompt_text": "string",
    "duration": 5,
    "ratio": "16:9"
  },
  "rate_limits": "10 videos/minute",
  "cost": "$0.28/video (5 seconds)"
}
```

#### Fallback: Pika Labs
```json
{
  "endpoint": "https://api.pika.art/v1/text-to-video",
  "method": "POST",
  "headers": {
    "Authorization": "Bearer {API_KEY}",
    "Content-Type": "application/json"
  },
  "payload": {
    "text": "string",
    "aspect_ratio": "16:9",
    "duration": 4
  },
  "rate_limits": "50 videos/hour",
  "cost": "$0.50/video"
}
```

### 3. Voiceover Generation

#### Primary: ElevenLabs
```json
{
  "endpoint": "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}",
  "method": "POST",
  "headers": {
    "Accept": "audio/mpeg",
    "Content-Type": "application/json",
    "xi-api-key": "{API_KEY}"
  },
  "payload": {
    "text": "string",
    "model_id": "eleven_monolingual_v1",
    "voice_settings": {
      "stability": 0.5,
      "similarity_boost": 0.5
    }
  },
  "rate_limits": "10,000 characters/minute",
  "cost": "$0.30/1K characters"
}
```

#### Fallback: Google Text-to-Speech
```json
{
  "endpoint": "https://texttospeech.googleapis.com/v1/text:synthesize",
  "method": "POST",
  "headers": {
    "Authorization": "Bearer {API_KEY}",
    "Content-Type": "application/json"
  },
  "payload": {
    "input": {"text": "string"},
    "voice": {
      "languageCode": "en-US",
      "name": "en-US-Neural2-D"
    },
    "audioConfig": {
      "audioEncoding": "MP3"
    }
  },
  "rate_limits": "300 requests/minute",
  "cost": "$0.000016/character"
}
```

## Document Processing Libraries

### Python-docx (Word Document Generation)
```python
# Installation: pip install python-docx
from docx import Document

doc = Document()
doc.add_heading('Title', 0)
doc.add_paragraph('Content')
doc.save('output.docx')
```

### Pandas/OpenPyXL (Spreadsheet Operations)
```python
# Installation: pip install pandas openpyxl
import pandas as pd

# CSV to Excel
df = pd.read_csv('input.csv')
df.to_excel('output.xlsx', index=False)

# Text to Excel
data = [['Name', 'Age'], ['John', 30], ['Jane', 25]]
df = pd.DataFrame(data)
df.to_excel('output.xlsx', index=False, header=False)
```

### PDF Processing

#### PyPDF2/pdfkit (PDF Generation and Manipulation)
```python
# Installation: pip install PyPDF2 pdfkit
import pdfkit
from PyPDF2 import PdfReader, PdfWriter

# HTML to PDF
pdfkit.from_string('<h1>Hello World</h1>', 'output.pdf')

# PDF text extraction
reader = PdfReader('input.pdf')
text = ''
for page in reader.pages:
    text += page.extract_text()
```

#### PDF to Image Conversion
```python
# Installation: pip install pdf2image
from pdf2image import convert_from_path

pages = convert_from_path('input.pdf', 300)  # 300 DPI
for i, page in enumerate(pages):
    page.save(f'output_{i}.jpg', 'JPEG')
```

## Image Processing

### ImageMagick/Pillow (Image Manipulation)
```python
# Installation: pip install Pillow
from PIL import Image

# Resize image
img = Image.open('input.jpg')
img_resized = img.resize((800, 600), Image.Resampling.LANCZOS)
img_resized.save('output.jpg')

# Compress image
img.save('compressed.jpg', optimize=True, quality=85)
```

### imgproxy (High-Performance Image Processing)
```bash
# Docker deployment
docker run -p 8080:8080 -it darthsim/imgproxy

# API usage
GET /resize:fill:800:600:0/gravity:sm/plain/http://example.com/image.jpg
```

## Video Processing

### FFmpeg (Video Operations)
```bash
# Installation: apt-get install ffmpeg
# Combine video and audio
ffmpeg -i video.mp4 -i audio.mp3 -c:v copy -c:a aac output.mp4

# Add subtitles
ffmpeg -i video.mp4 -i subtitles.srt -c:v copy -c:a copy -c:s mov_text output.mp4
```

## Integration Architecture

### Service Layer Design
```php
// Laravel Service Classes
class AIServiceManager
{
    public function generateImage(string $prompt, array $options = []): string
    {
        return $this->tryProviders([
            new OpenAIService(),
            new StabilityAIService()
        ], 'generateImage', [$prompt, $options]);
    }

    private function tryProviders(array $providers, string $method, array $args): mixed
    {
        foreach ($providers as $provider) {
            try {
                return $provider->$method(...$args);
            } catch (Exception $e) {
                Log::warning("Provider failed: " . get_class($provider), ['error' => $e->getMessage()]);
                continue;
            }
        }
        throw new AllProvidersFailedException();
    }
}
```

### Queue System for Heavy Operations
```php
// Laravel Job for Video Generation
class GenerateVideoJob implements ShouldQueue
{
    public function handle()
    {
        $videoService = app(VideoService::class);
        $result = $videoService->generateFromText($this->text, $this->options);

        // Update conversion status
        $this->conversion->update([
            'status' => 'completed',
            'output_files' => $result,
            'completed_at' => now()
        ]);
    }
}
```

### Rate Limiting and Cost Management
```php
class APIRateLimiter
{
    public function checkLimit(string $service, string $userId): bool
    {
        $key = "rate_limit:{$service}:{$userId}";
        $current = Redis::get($key) ?? 0;

        if ($current >= $this->getLimit($service)) {
            return false;
        }

        Redis::incr($key);
        Redis::expire($key, 60); // 1 minute window

        return true;
    }

    private function getLimit(string $service): int
    {
        return match($service) {
            'openai' => 50,
            'stability' => 150,
            'runway' => 10,
            default => 100
        };
    }
}
```

## Error Handling and Fallbacks

### Circuit Breaker Pattern
```php
class CircuitBreaker
{
    const STATE_CLOSED = 'closed';
    const STATE_OPEN = 'open';
    const STATE_HALF_OPEN = 'half_open';

    public function call(callable $serviceCall)
    {
        if ($this->state === self::STATE_OPEN) {
            if ($this->shouldAttemptReset()) {
                $this->state = self::STATE_HALF_OPEN;
            } else {
                throw new ServiceUnavailableException();
            }
        }

        try {
            $result = $serviceCall();
            $this->recordSuccess();
            return $result;
        } catch (Exception $e) {
            $this->recordFailure();
            throw $e;
        }
    }
}
```

### Monitoring and Alerts
- Track API response times and success rates
- Monitor usage costs and set budget alerts
- Implement health checks for all external services
- Set up notifications for service outages

## Security Considerations

### API Key Management
- Store keys in Supabase secrets/vault
- Rotate keys regularly
- Use different keys for different environments
- Implement key usage logging

### Data Privacy
- Don't store sensitive user data in external services
- Use HTTPS for all API calls
- Implement proper error handling to avoid data leaks
- Comply with GDPR and data retention policies

## Testing Strategy

### Unit Tests
- Mock external API responses
- Test fallback mechanisms
- Validate error handling

### Integration Tests
- Test with real APIs (in staging environment)
- Verify rate limiting works correctly
- Test circuit breaker functionality

### Load Testing
- Simulate high concurrent usage
- Test queue processing capacity
- Monitor memory and CPU usage

## Cost Optimization

### Usage Tracking
```php
class CostTracker
{
    public function trackUsage(string $service, array $params): void
    {
        $cost = $this->calculateCost($service, $params);

        DB::table('api_usage')->insert([
            'service' => $service,
            'cost_cents' => $cost,
            'user_id' => auth()->id(),
            'created_at' => now()
        ]);
    }
}
```

### Budget Alerts
- Set monthly spending limits per user
- Implement usage quotas
- Provide cost estimation before operations
- Send alerts when approaching limits