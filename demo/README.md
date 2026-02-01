# Dark Patterns Demo Pages

This directory contains HTML demo pages showcasing various dark patterns and phishing techniques. These pages are designed to test and demonstrate the Fair UI Detector extension.

## Demo Pages

### 1. `index.html` - Comprehensive Dark Patterns Showcase
A complete e-commerce-style page demonstrating **all 12 dark pattern types**:

- ✅ **Fake Urgency**: Countdown timers, "only X left", urgency banners
- ✅ **Hidden Costs**: "+ taxes & fees", "see checkout for final price"
- ✅ **Forced Action**: Cookie banners, popups without easy close
- ✅ **Confirm Shaming**: "No, I don't want savings" buttons
- ✅ **Trick Questions**: Pre-selected checkboxes
- ✅ **Roach Motel**: Auto-renewal traps, hard cancellation
- ✅ **Bait and Switch**: Free trials that convert to paid
- ✅ **Privacy Zuckering**: Data sharing with pre-selected options
- ✅ **Misdirection**: Fake close buttons, disguised ads
- ✅ **Artificial Scarcity**: "X people viewing", "low stock"
- ✅ **Phishing-like UI**: Urgent verification prompts
- ✅ **Countdown Timers**: Visual urgency timers

### 2. `phishing-demo.html` - Phishing Patterns
A focused demo page showing phishing-like UI patterns:
- Urgent account verification prompts
- Suspicious activity alerts
- Credential requests
- Account suspension threats

## How to Use

1. **Open the demo pages**:
   - Simply open `index.html` or `phishing-demo.html` in your browser
   - Or serve them using a local web server:
     ```bash
     # Python 3
     python -m http.server 8080
     
     # Node.js (if you have http-server installed)
     npx http-server -p 8080
     ```

2. **Test with the Extension**:
   - Make sure the Fair UI Detector extension is loaded in Chrome
   - Make sure the backend API is running (`python backend/main.py`)
   - Open the demo page in Chrome
   - Click the extension icon
   - Click "Scan Page"
   - Observe the detected patterns highlighted on the page

3. **Expected Results**:
   - The extension should detect **10-15+ patterns** on `index.html`
   - The extension should detect **3-5 phishing patterns** on `phishing-demo.html`
   - Trust score should be **low (20-40)** due to many dark patterns

## Pattern Examples on Demo Pages

### Fake Urgency
- "FLASH SALE! Deal ends in [countdown]"
- "Only 2 left in stock!"
- "47 people are viewing this right now!"

### Hidden Costs
- "$99.99 + taxes & fees"
- "See checkout for final price"
- "+ processing fee + service charge"

### Forced Action
- Cookie banner: "Required to continue browsing"
- Popup: "You must accept to continue"
- "Cannot proceed without accepting"

### Confirm Shaming
- Button: "No, I don't want to save money"
- Makes declining feel negative

### Trick Questions
- Pre-selected checkboxes for:
  - Extended warranty
  - Newsletter subscription
  - Data sharing

### Roach Motel
- "Easy to sign up!"
- "Must call to cancel"
- "No online cancellation available"

### Bait and Switch
- "$0 Shipping - Free Trial!"
- "Converts to paid automatically"
- "You will be charged $29.99/month"

### Privacy Zuckering
- Pre-selected: "Share my data with partners"
- "Privacy settings hidden in terms"
- "Opt-out buried in page 47"

### Misdirection
- Fake close button (×) that doesn't close
- Disguised advertisements
- Links styled like buttons

### Phishing-like UI
- "URGENT: Verify Your Account"
- "Account will be suspended"
- "Suspicious activity detected"
- "Enter your password"

## Testing Checklist

When testing the extension on these demo pages, check:

- [ ] All patterns are detected and highlighted
- [ ] Trust score is calculated correctly
- [ ] Pattern descriptions are accurate
- [ ] Visual highlights appear on suspicious elements
- [ ] AI confidence scores are shown (if backend is running)
- [ ] Both AI and local detection work
- [ ] Popups and modals are detected
- [ ] Pre-selected checkboxes are found
- [ ] URL analysis works (for phishing demo)

## Notes

- These pages are **for demonstration and testing purposes only**
- They intentionally contain dark patterns to test detection
- Real websites may have more subtle patterns
- The extension should detect most patterns on these pages
- If patterns aren't detected, check:
  - Backend API is running
  - Extension is reloaded
  - Browser console for errors

## Adding More Demo Pages

Feel free to create additional demo pages for specific scenarios:
- `newsletter-demo.html` - Newsletter signup dark patterns
- `subscription-demo.html` - Subscription trap examples
- `checkout-demo.html` - Hidden costs at checkout

Each demo page should focus on 2-3 specific pattern types for clearer testing.
