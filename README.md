# Fair UI Detector

A Chrome Extension with AI/ML-powered detection of dark patterns and deceptive UI elements on websites.

## Features

- 🤖 **AI/ML-Powered Detection**: Uses machine learning to detect dark patterns with confidence scoring
- 🔍 **Real-time Scanning**: Scans web pages for deceptive UI elements
- ⚠️ **Visual Highlighting**: Highlights suspicious elements directly on the page
- 📊 **Trust Score**: Generates a fairness/trust score (0-100) for websites
- 🎯 **7 Pattern Types**: Detects fake urgency, hidden costs, forced actions, confirm shaming, phishing-like UI, artificial scarcity, and subscription traps
- 🔄 **Hybrid Detection**: Combines AI detection with local rule-based detection for best results
- 💡 **Fallback Mode**: Works even if backend API is unavailable (local detection only)

## Installation

### Prerequisites

- Python 3.8+ (for backend API)
- Google Chrome browser
- Internet connection (for initial setup)

### Step 1: Set Up Backend API

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Start the backend server:**
   ```bash
   python main.py
   ```
   
   Or using uvicorn directly:
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

   The API will be available at `http://localhost:8000`

4. **Verify the API is running:**
   - Visit `http://localhost:8000/docs` for interactive API documentation
   - Or visit `http://localhost:8000/health` to check status

### Step 2: Load the Chrome Extension

1. **Open Chrome Extensions Page**
   - Open Google Chrome
   - Navigate to `chrome://extensions/`
   - Or go to Menu (three dots) → Extensions → Manage extensions

2. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top-right corner

3. **Load the Extension**
   - Click "Load unpacked" button
   - Navigate to and select the `extension` folder in this project
   - The extension should now appear in your extensions list

4. **Pin the Extension (Optional)**
   - Click the puzzle piece icon in Chrome's toolbar
   - Find "Fair UI Detector" and click the pin icon to keep it visible

**Note:** The extension works in two modes:
- **AI Mode** (recommended): Requires backend API running for ML-powered detection
- **Local Mode**: Falls back to rule-based detection if API is unavailable

## Usage

1. **Start the Backend API** (if using AI mode)
   - Make sure the backend server is running on `http://localhost:8000`
   - The extension will automatically use AI detection if available

2. **Navigate to any webpage** you want to scan

3. **Open the Extension**
   - Click the Fair UI Detector icon in your Chrome toolbar
   - The popup window will appear

4. **Scan the Page**
   - Click the "Scan Page" button in the popup
   - The extension will:
     - Extract text from the page
     - Send it to the AI backend (if available)
     - Detect dark patterns using AI + local detection
     - Highlight suspicious elements on the page

5. **View Results**
   - **Trust Score**: See the website's fairness score (0-100) in the popup
   - **Detected Patterns**: View list of dark patterns found with descriptions
   - **Visual Highlights**: See colored borders around suspicious elements on the page
   - **AI Confidence**: Check the confidence level of AI detection (if AI mode is active)
   - **Clear Highlights**: Click "Clear Highlights" to remove visual overlays

6. **Understanding Results**
   - **Green (80-100)**: Excellent - Very few or no dark patterns
   - **Yellow (60-79)**: Good - Some patterns detected but manageable
   - **Orange (40-59)**: Fair - Multiple patterns detected
   - **Red (0-39)**: Poor - Many deceptive patterns found

## Project Structure

```
fair-ui-detector/
├── backend/
│   ├── main.py            # FastAPI server and API endpoints
│   ├── ml_model.py        # ML model for dark pattern detection
│   ├── requirements.txt   # Python dependencies
│   └── README.md          # Backend documentation
├── extension/
│   ├── manifest.json      # Extension configuration (Manifest V3)
│   ├── popup.html         # Popup UI
│   ├── popup.js           # Popup logic and messaging
│   ├── content.js         # Content script with AI integration
│   └── styles.css         # Stylesheet
└── README.md              # This file
```

## File Descriptions

### Extension Files
- **manifest.json**: Defines the extension's permissions, content scripts, and popup configuration
- **popup.html**: The UI that appears when you click the extension icon
- **popup.js**: Handles button clicks, displays results, and manages UI state
- **content.js**: Runs on web pages, integrates with AI backend, detects patterns, and highlights elements
- **styles.css**: Stylesheet for the popup

### Backend Files
- **main.py**: FastAPI server with `/analyze` endpoint for text analysis
- **ml_model.py**: ML-powered dark pattern detector with confidence scoring
- **requirements.txt**: Python dependencies (FastAPI, uvicorn, pydantic)

## Development

### Making Changes

1. Edit the files in the `extension` folder
2. Go to `chrome://extensions/`
3. Click the refresh icon on the Fair UI Detector card to reload the extension
4. Test your changes

### Testing

- After making changes, always reload the extension
- You may need to refresh the webpage you're testing on
- Check the browser console for any errors

## Troubleshooting

**Extension not working?**
- Make sure Developer Mode is enabled
- Reload the extension after making changes
- Check the browser console for errors
- Ensure you're on a webpage (not chrome:// pages)

**Backend API not connecting?**
- Verify the backend is running: visit `http://localhost:8000/health`
- Check that port 8000 is not in use by another application
- The extension will automatically fall back to local detection if API is unavailable
- Check browser console for CORS errors (should be handled automatically)

**No patterns detected?**
- Some websites may genuinely have no dark patterns
- Try scanning an e-commerce site or marketing page for better results
- Check that the page has loaded completely before scanning

**Permission errors?**
- The extension uses `activeTab` permission, which should work automatically
- If issues persist, check `chrome://extensions/` for any error messages
- Ensure `host_permissions` includes localhost URLs

**AI detection not working?**
- Verify backend is running on `http://localhost:8000`
- Check browser console for API connection errors
- Extension will use local detection as fallback - this is normal behavior

## API Endpoints

The backend provides the following endpoints:

- `GET /` - Health check
- `GET /health` - API status
- `POST /analyze` - Analyze text for dark patterns
  - Request: `{ "text": "...", "url": "..." }`
  - Response: `{ "success": true, "patterns": [...], "trust_score": 85, "ai_confidence": 0.85 }`

Visit `http://localhost:8000/docs` for interactive API documentation.

## Detected Dark Patterns

1. **Fake Urgency** - "Only 2 left!", "Limited time", "Hurry"
2. **Hidden Costs** - "+ taxes & fees", "See checkout for final price"
3. **Forced Action** - "Must accept", "Required to continue"
4. **Confirm Shaming** - "No, I don't want savings"
5. **Phishing-like UI** - Suspicious verification prompts
6. **Artificial Scarcity** - False limited availability
7. **Roach Motel** - Easy to sign up, hard to cancel

## Browser Compatibility

- Chrome (Manifest V3)
- Edge (Chromium-based, Manifest V3)
- Other Chromium-based browsers supporting Manifest V3

## Development

### Running Both Components

**Terminal 1 - Backend:**
```bash
cd backend
python main.py
```

**Terminal 2 - Extension:**
- Load extension in Chrome as described above
- Extension will automatically connect to backend when available

### Testing

### Test the API directly:
```bash
curl -X POST "http://localhost:8000/analyze" \
  -H "Content-Type: application/json" \
  -d '{"text": "Only 2 left! Hurry and buy now!"}'
```

### Test with Demo Pages

We've included demo pages with various dark patterns for testing:

1. **Start a local web server** (in the `demo` directory):
   ```bash
   cd demo
   python -m http.server 8080
   ```

2. **Open demo pages**:
   - `http://localhost:8080/index.html` - Comprehensive dark patterns showcase
   - `http://localhost:8080/phishing-demo.html` - Phishing patterns demo

3. **Test the extension**:
   - Open the demo page in Chrome
   - Click the Fair UI Detector extension icon
   - Click "Scan Page"
   - You should see **10-15+ patterns detected** on the main demo page

See `demo/README.md` for more details about the demo pages.

## License

This project is open source and available for use and modification.
