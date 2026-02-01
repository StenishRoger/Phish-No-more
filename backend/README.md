# Fair UI Detector Backend API

AI/ML-powered backend for detecting dark patterns in web content.

## Features

- FastAPI-based REST API
- ML-powered dark pattern detection with confidence scoring
- Detects 12 types of dark patterns:
  - Fake Urgency (expanded with more variations)
  - Hidden Costs (expanded with more fee types)
  - Forced Action (expanded with more coercion patterns)
  - Confirm Shaming (expanded with more shaming phrases)
  - Phishing-like UI (expanded with more suspicious patterns)
  - Artificial Scarcity (expanded with social proof patterns)
  - Roach Motel (subscription traps, expanded with auto-renewal detection)
  - Bait and Switch (new)
  - Trick Questions (new - pre-selected options)
  - Privacy Zuckering (new - data sharing tricks)
  - Misdirection (new - visual deception)
  
- **Enhanced Detection**: Lower confidence threshold (0.4 instead of 0.5) to catch more subtle patterns
- **More Keywords**: Expanded keyword lists with synonyms and variations for each pattern type

## Installation

1. **Install Python dependencies:**
```bash
pip install -r requirements.txt
```

2. **Run the server:**
```bash
python main.py
```

Or using uvicorn directly:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

## API Endpoints

### GET `/`
Health check endpoint

### GET `/health`
Health status endpoint

### POST `/analyze`
Analyze text for dark patterns

**Request Body:**
```json
{
  "text": "Only 2 left! Hurry and buy now!",
  "url": "https://example.com"
}
```

**Response:**
```json
{
  "success": true,
  "patterns": [
    {
      "type": "fake_urgency",
      "name": "Fake Urgency",
      "description": "Creates false sense of urgency...",
      "confidence": 0.85,
      "score": -15,
      "examples": ["Only 2 left!", "Hurry and buy now!"]
    }
  ],
  "trust_score": 85,
  "ai_confidence": 0.85
}
```

## Testing

Test the API using curl:
```bash
curl -X POST "http://localhost:8000/analyze" \
  -H "Content-Type: application/json" \
  -d '{"text": "Only 2 left! Act now before it's too late!"}'
```

Or visit `http://localhost:8000/docs` for interactive API documentation.

## Integration with Extension

The Chrome extension will call this API when scanning pages. Make sure:
1. Backend is running on `http://localhost:8000`
2. CORS is enabled (already configured)
3. Extension has permission to access localhost
