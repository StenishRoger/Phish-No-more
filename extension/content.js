// Log when content script loads
console.log('Fair UI Detector content script loaded');

// Store highlighted elements for cleanup
let highlightedElements = [];

// Dark pattern detection patterns
const darkPatterns = {
  fakeUrgency: {
    keywords: [
      /\bonly\s+\d+\s+left\b/i,
      /\blimited\s+time\b/i,
      /\bact\s+now\b/i,
      /\bdon't\s+miss\s+out\b/i,
      /\bending\s+soon\b/i,
      /\blast\s+chance\b/i,
      /\bexpires\s+in\b/i,
      /\bhurry\b/i,
      /\btoday\s+only\b/i,
      /\bwhile\s+supplies\s+last\b/i
    ],
    score: -15,
    name: 'Fake Urgency',
    description: 'Creates false sense of urgency to pressure quick decisions'
  },
  hiddenCosts: {
    keywords: [
      /\+\s*(tax|taxes|fees?|shipping|handling|service\s+charge)/i,
      /\badditional\s+(costs?|fees?|charges?)/i,
      /\bnot\s+included\b/i,
      /\bsee\s+checkout\s+for\s+final\s+price\b/i,
      /\bfinal\s+price\s+at\s+checkout\b/i
    ],
    score: -25,
    name: 'Hidden Costs',
    description: 'Additional fees or costs not clearly shown upfront'
  },
  forcedAction: {
    keywords: [
      /\bmust\s+(accept|agree|enable)/i,
      /\byou\s+must\s+/i,
      /\brequired\s+to\s+continue\b/i,
      /\bcannot\s+proceed\s+without\b/i,
      /\baccept\s+to\s+continue\b/i,
      /\brequired\s+cookies?\b/i
    ],
    score: -20,
    name: 'Forced Action',
    description: 'Forces users to take action they may not want'
  },
  confirmShaming: {
    keywords: [
      /\bno\s*,\s*i\s+(don't|do\s+not)\s+want\b/i,
      /\bno\s*,\s*i'm\s+not\s+interested\b/i,
      /\bdecline\s+and\s+continue\b/i,
      /\bskip\s+this\s+offer\b/i,
      /\bno\s+thanks\b/i
    ],
    score: -10,
    name: 'Confirm Shaming',
    description: 'Makes declining an offer feel negative or shameful'
  },
  countdownTimer: {
    selectors: [
      '[class*="countdown"]',
      '[class*="timer"]',
      '[id*="countdown"]',
      '[id*="timer"]',
      '[class*="urgency"]'
    ],
    score: -15,
    name: 'Countdown Timer',
    description: 'Timer creating artificial urgency (may be legitimate)'
  },
  phishingLike: {
    keywords: [
      /\bverify\s+(your\s+)?(account|identity|credentials)\b/i,
      /\benter\s+(your\s+)?(password|credentials)\b/i,
      /\bupdate\s+(your\s+)?(payment|billing)\s+info\b/i,
      /\burgent\s+(action|verification)\s+required\b/i
    ],
    score: -40,
    name: 'Phishing-like UI',
    description: 'Suspicious credential requests or verification prompts'
  }
};

// Backend API URL (configurable)
const API_URL = 'http://localhost:8000/analyze';

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Content script received message:', request);
  
  if (request.action === 'SCAN_PAGE') {
    // Use async function to handle API call
    handleScanPage().then(result => {
      sendResponse(result);
    }).catch(error => {
      console.error('Error in handleScanPage:', error);
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep the message channel open for async response
  } else if (request.action === 'CLEAR_HIGHLIGHTS') {
    clearHighlights();
    sendResponse({ success: true });
  }
  
  return true; // Keep the message channel open for async response
});

// Handle page scanning with AI/ML integration
async function handleScanPage() {
  try {
    // Clear previous highlights
    clearHighlights();
    
    // Extract text first
    const extractedText = extractVisibleText();
    const currentUrl = window.location.href;
    
    // Try AI/ML detection via backend API
    let aiResults = null;
    let aiError = null;
    
    try {
      console.log('Calling AI backend API...');
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: extractedText,
          url: currentUrl
        })
      });
      
      if (response.ok) {
        aiResults = await response.json();
        console.log('AI detection results:', aiResults);
      } else {
        aiError = `API returned status ${response.status}`;
      }
    } catch (error) {
      console.warn('Backend API not available, using local detection:', error.message);
      aiError = error.message;
    }
    
    // Always run local detection as fallback
    const localPatterns = detectDarkPatterns();
    
    // Merge AI and local results
    let finalPatterns = [];
    let trustScore = 100;
    let aiConfidence = 0;
    
    if (aiResults && aiResults.success) {
      // Use AI results as primary, enhance with local element detection
      aiConfidence = aiResults.ai_confidence || 0;
      
      // Convert AI patterns to format compatible with highlighting
      for (const aiPattern of aiResults.patterns || []) {
        // Find matching elements for this pattern type
        const matchingElements = findElementsForPatternType(aiPattern.type, localPatterns);
        
        finalPatterns.push({
          type: aiPattern.type,
          name: aiPattern.name,
          description: aiPattern.description,
          score: aiPattern.score,
          confidence: aiPattern.confidence,
          elements: matchingElements,
          count: matchingElements.length,
          examples: aiPattern.examples || [],
          source: 'ai'
        });
      }
      
      // Add any local-only patterns (like countdown timers)
      const aiTypes = new Set((aiResults.patterns || []).map(p => p.type));
      for (const localPattern of localPatterns) {
        if (!aiTypes.has(localPattern.type)) {
          finalPatterns.push({
            ...localPattern,
            confidence: 0.7, // Default confidence for local-only
            source: 'local'
          });
        }
      }
    } else {
      // Fallback to local detection only
      console.log('Using local detection only');
      finalPatterns = localPatterns.map(p => ({
        ...p,
        confidence: 0.7,
        source: 'local'
      }));
    }
    
    // FIX: Always calculate trust score from finalPatterns, not from AI results
    trustScore = calculateTrustScore(finalPatterns);
    
    // Highlight detected patterns
    highlightPatterns(finalPatterns);
    
    console.log('Final detected patterns:', finalPatterns);
    console.log('Trust score:', trustScore);
    
    return {
      success: true,
      patterns: finalPatterns,
      trustScore: trustScore,
      text: extractedText,
      aiEnabled: aiResults !== null,
      aiConfidence: aiConfidence,
      aiError: aiError
    };
  } catch (error) {
    console.error('Error scanning page:', error);
    throw error;
  }
}

// Find elements for a specific pattern type
function findElementsForPatternType(patternType, localPatterns) {
  // Map AI pattern types to local pattern types
  const typeMapping = {
    'fake_urgency': 'fakeUrgency',
    'hidden_costs': 'hiddenCosts',
    'forced_action': 'forcedAction',
    'confirm_shaming': 'confirmShaming',
    'phishing_like': 'phishingLike',
    'scarcity': 'fakeUrgency', // Similar to fake urgency
    'roach_motel': 'roach_motel',
    'bait_switch': 'bait_switch',
    'trick_questions': 'trick_questions',
    'privacy_zuckering': 'privacy_zuckering',
    'misdirection': 'misdirection'
  };
  
  const localType = typeMapping[patternType] || patternType;
  
  // Find matching local pattern
  const localPattern = localPatterns.find(p => p.type === localType);
  return localPattern ? localPattern.elements : [];
}

// Detect dark patterns on the page - ENHANCED VERSION
function detectDarkPatterns() {
  const detected = [];
  const allText = document.body.innerText || document.body.textContent || '';
  const allElements = document.querySelectorAll('*');
  
  // Check text-based patterns
  for (const [patternType, patternData] of Object.entries(darkPatterns)) {
    if (patternData.keywords) {
      for (const keyword of patternData.keywords) {
        // Create a new regex instance to avoid lastIndex issues
        const regex = new RegExp(keyword.source, keyword.flags);
        const regexTest = regex.test(allText);
        
        if (regexTest) {
          // Find elements containing this text
          const matchingElements = findElementsWithText(regex, allElements);
          
          // FIX: Always add pattern if text matched, regardless of element visibility
          detected.push({
            type: patternType,
            name: patternData.name,
            description: patternData.description,
            score: patternData.score,
            elements: matchingElements.length > 0 ? matchingElements : [document.body], // Use body as fallback element
            count: matchingElements.length > 0 ? matchingElements.length : 1
          });
          break; // Only count each pattern type once
        }
      }
    }
    
    // Check selector-based patterns (like countdown timers)
    if (patternData.selectors) {
      for (const selector of patternData.selectors) {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          detected.push({
            type: patternType,
            name: patternData.name,
            description: patternData.description,
            score: patternData.score,
            elements: Array.from(elements),
            count: elements.length
          });
          break;
        }
      }
    }
  }
  
  // ADDITIONAL: Visual pattern detection
  const visualPatterns = detectVisualPatterns();
  detected.push(...visualPatterns);
  
  // ADDITIONAL: Structural pattern detection
  const structuralPatterns = detectStructuralPatterns();
  detected.push(...structuralPatterns);
  
  // ADDITIONAL: Phishing URL detection
  const phishingPatterns = detectPhishingURLs();
  detected.push(...phishingPatterns);
  
  return detected;
}

// NEW: Detect visual dark patterns (CONSERVATIVE - only flag clear dark patterns)
function detectVisualPatterns() {
  const patterns = [];
  
  // Detect fake close buttons - ONLY in popups/modals and only if they don't seem functional
  const closeButtons = Array.from(document.querySelectorAll('[class*="close"], [class*="dismiss"], [id*="close"], [id*="dismiss"]')).filter(btn => {
    // Only check buttons in popups/modals
    const inPopup = btn.closest('[class*="modal"], [class*="popup"], [class*="overlay"]');
    if (!inPopup) return false;
    
    const style = window.getComputedStyle(btn);
    // Check if it's styled like a close button
    const looksLikeClose = (style.color === 'rgb(0, 0, 0)' || style.color === 'rgb(255, 255, 255)') && 
                           btn.offsetWidth < 30 && btn.offsetHeight < 30;
    
    // Check if it has click handler or is actually functional
    const hasClickHandler = btn.onclick !== null || 
                           btn.getAttribute('onclick') !== null ||
                           btn.getAttribute('role') === 'button' ||
                           btn.tagName === 'BUTTON';
    
    return looksLikeClose && !hasClickHandler;
  });
  
  if (closeButtons.length > 0) {
    patterns.push({
      type: 'misdirection',
      name: 'Fake Close Button',
      description: 'Close button that may not actually close the popup',
      score: -15,
      elements: closeButtons.slice(0, 3), // Limit to avoid spam
      count: closeButtons.length
    });
  }
  
  // Detect disguised ads - ONLY if ad is NOT clearly marked and styled to look like content
  const disguisedAds = Array.from(document.querySelectorAll('a[class*="ad"], a[class*="sponsor"], a[class*="promo"]')).filter(ad => {
    const text = (ad.innerText || '').toLowerCase();
    const parentText = (ad.parentElement?.innerText || '').toLowerCase();
    // Skip if clearly marked as advertisement
    if (text.includes('advertisement') || text.includes('ad') || text.includes('sponsored') || 
        parentText.includes('advertisement') || parentText.includes('sponsored') ||
        ad.getAttribute('aria-label')?.toLowerCase().includes('ad') ||
        ad.closest('[class*="ad-label"], [class*="ad-badge"], [class*="sponsored"]')) {
      return false;
    }
    // Only flag if styled like a button or prominent element (not just any link)
    const style = window.getComputedStyle(ad);
    return style.fontWeight >= '600' || style.fontSize > '16px' || 
           ad.classList.contains('button') || ad.classList.contains('btn');
  });
  
  if (disguisedAds.length > 0) {
    patterns.push({
      type: 'misdirection',
      name: 'Disguised Advertisement',
      description: 'Advertisement styled to look like content',
      score: -12,
      elements: disguisedAds.slice(0, 5),
      count: disguisedAds.length
    });
  }
  
  // Detect pre-selected checkboxes (trick questions) - ONLY in opt-in/subscribe contexts
  const checkboxes = document.querySelectorAll('input[type="checkbox"]');
  const preselected = Array.from(checkboxes).filter(cb => cb.checked && 
    (cb.closest('[class*="opt"], [class*="subscribe"], [class*="newsletter"]') ||
     cb.closest('[id*="opt"], [id*="subscribe"], [id*="newsletter"]')));
  
  if (preselected.length > 0) {
    patterns.push({
      type: 'trick_questions',
      name: 'Pre-selected Options',
      description: 'Checkboxes pre-selected to opt users into unwanted services',
      score: -18,
      elements: preselected.slice(0, 5),
      count: preselected.length
    });
  }
  
  // Detect color manipulation - ONLY if combined with STRONG urgency keywords (not just "sale" or "deal")
  const urgentElements = Array.from(document.querySelectorAll('*')).filter(el => {
    const style = window.getComputedStyle(el);
    const color = style.color;
    const bgColor = style.backgroundColor;
    const text = (el.innerText || '').toLowerCase();
    
    // Check for red/orange colors (urgency indicators)
    const hasUrgentColor = (color.includes('rgb(255') || color.includes('rgb(220') || 
                           bgColor.includes('rgb(255') || bgColor.includes('rgb(220'));
    
    // Require STRONG urgency keywords (not just generic "sale" or "deal")
    const hasStrongUrgency = /\b(only\s+\d+|limited\s+time|hurry|act\s+now|ending\s+soon|expires|last\s+chance|urgent|immediate)\b/i.test(text);
    
    // Skip if it's clearly a notification badge or system element
    const isSystemElement = el.classList.contains('badge') || 
                           el.classList.contains('notification') ||
                           el.getAttribute('role') === 'alert' ||
                           el.closest('[role="alert"]');
    
    return hasUrgentColor && hasStrongUrgency && isVisible(el) && !isSystemElement;
  });
  
  if (urgentElements.length > 0) {
    patterns.push({
      type: 'fakeUrgency',
      name: 'Color-based Urgency',
      description: 'Uses red/orange colors to create false urgency',
      score: -10,
      elements: urgentElements.slice(0, 5),
      count: urgentElements.length
    });
  }
  
  return patterns;
}

// NEW: Detect structural dark patterns (CONSERVATIVE - only flag truly problematic patterns)
function detectStructuralPatterns() {
  const patterns = [];
  
  // Detect popups/modals that are hard to dismiss - ONLY if blocking and no easy close
  const modals = Array.from(document.querySelectorAll('[class*="modal"], [class*="popup"], [class*="overlay"], [id*="modal"], [id*="popup"]')).filter(modal => {
    if (!isVisible(modal)) return false;
    
    // Skip if it's a video player overlay or clearly a UI element (not a blocking popup)
    const isVideoOverlay = modal.closest('video') || modal.querySelector('video') ||
                          modal.classList.contains('player') || modal.classList.contains('video');
    const isCookieBanner = modal.querySelector('[class*="cookie"], [id*="cookie"]') ||
                          (modal.innerText || '').toLowerCase().includes('cookie');
    const isNotification = modal.getAttribute('role') === 'alert' || 
                          modal.classList.contains('notification') ||
                          modal.classList.contains('toast');
    
    if (isVideoOverlay || isNotification) return false;
    
    // Check if popup is actually blocking (covers significant portion of screen)
    const rect = modal.getBoundingClientRect();
    const screenArea = window.innerWidth * window.innerHeight;
    const modalArea = rect.width * rect.height;
    const isBlocking = modalArea > screenArea * 0.3; // Covers more than 30% of screen
    
    if (!isBlocking && !isCookieBanner) return false;
    
    // Check for close buttons
    const closeButtons = modal.querySelectorAll('[class*="close"], [aria-label*="close"], button, [role="button"]');
    const hasEasyClose = Array.from(closeButtons).some(btn => {
      const text = (btn.innerText || '').toLowerCase();
      const ariaLabel = btn.getAttribute('aria-label')?.toLowerCase() || '';
      return text.includes('close') || text.includes('×') || text.includes('x') || 
             text.includes('dismiss') || ariaLabel.includes('close') || 
             ariaLabel.includes('dismiss') || btn.getAttribute('aria-label') === 'Close';
    });
    
    // Also check for ESC key handler (indicates it can be closed)
    const hasEscapeHandler = modal.hasAttribute('data-close-on-escape') || 
                            modal.getAttribute('tabindex') !== null;
    
    return !hasEasyClose && closeButtons.length === 0 && !hasEscapeHandler;
  });
  
  if (modals.length > 0) {
    patterns.push({
      type: 'forcedAction',
      name: 'Hard-to-Close Popup',
      description: 'Popup or modal without clear close option',
      score: -15,
      elements: modals.slice(0, 3), // Limit to 3 to avoid spam
      count: modals.length
    });
  }
  
  // Detect subscription traps - ONLY if combined with difficulty canceling
  const subscriptionTexts = Array.from(document.querySelectorAll('*')).filter(el => {
    const text = (el.innerText || '').toLowerCase();
    const hasAutoRenewal = text.includes('auto-renew') || text.includes('automatic renewal') || 
                          text.includes('will renew') || text.includes('renews automatically');
    
    // Also check for cancellation difficulty indicators
    const hasCancellationDifficulty = text.includes('must call') || 
                                     text.includes('no online cancellation') ||
                                     text.includes('requires phone') ||
                                     text.includes('hard to cancel') ||
                                     text.includes('difficult to cancel');
    
    return hasAutoRenewal && hasCancellationDifficulty && isVisible(el);
  });
  
  if (subscriptionTexts.length > 0) {
    patterns.push({
      type: 'roach_motel',
      name: 'Auto-Renewal Trap',
      description: 'Subscription automatically renews without clear cancellation',
      score: -18,
      elements: subscriptionTexts.slice(0, 5),
      count: subscriptionTexts.length
    });
  }
  
  return patterns;
}

// NEW: Detect phishing URLs and suspicious domains
function detectPhishingURLs() {
  const patterns = [];
  const currentUrl = window.location.href.toLowerCase();
  const hostname = window.location.hostname.toLowerCase();
  
  // Check for suspicious URL patterns
  const suspiciousPatterns = [
    /https?:\/\/[^\/]+\.(tk|ml|ga|cf|gq|xyz|top|click|download|stream)/i, // Suspicious TLDs
    /https?:\/\/(www\.)?[^\/]+-[^\/]+\.(com|net|org)/i, // Hyphenated domains (common in phishing)
    /https?:\/\/[^\/]+\.(com|net|org)\/[^\/]*login/i, // Login pages on suspicious domains
  ];
  
  let isSuspicious = false;
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(currentUrl)) {
      isSuspicious = true;
      break;
    }
  }
  
  // Check for URL mismatches (common phishing technique)
  const links = document.querySelectorAll('a[href]');
  const mismatchedLinks = Array.from(links).filter(link => {
    const href = link.getAttribute('href') || '';
    const linkText = (link.innerText || '').toLowerCase();
    // Check if link text suggests one domain but href points to another
    if (href.startsWith('http') && linkText.includes('http')) {
      const hrefDomain = new URL(href).hostname.toLowerCase();
      return hrefDomain !== hostname && !hrefDomain.includes(hostname.replace('www.', ''));
    }
    return false;
  });
  
  if (isSuspicious || mismatchedLinks.length > 3) {
    patterns.push({
      type: 'phishingLike',
      name: 'Suspicious URL/Domain',
      description: 'URL or domain shows signs of potential phishing',
      score: -40,
      elements: mismatchedLinks.length > 0 ? mismatchedLinks.slice(0, 5) : [document.body],
      count: mismatchedLinks.length || 1
    });
  }
  
  // Check for SSL/HTTPS issues (if we can detect)
  if (window.location.protocol === 'http:' && currentUrl.includes('login') || currentUrl.includes('password')) {
    patterns.push({
      type: 'phishingLike',
      name: 'Insecure Login Page',
      description: 'Login or password page not using HTTPS',
      score: -35,
      elements: [document.body],
      count: 1
    });
  }
  
  return patterns;
}

// Find elements containing matching text - IMPROVED VERSION
function findElementsWithText(regex, elements) {
  const matches = [];
  const seenTexts = new Set(); // Avoid duplicates
  
  for (const el of elements) {
    const text = el.innerText || el.textContent || '';
    if (regex.test(text) && isVisible(el)) {
      // Create a unique key for this text
      const textKey = text.substring(0, 50).toLowerCase();
      if (seenTexts.has(textKey)) continue;
      seenTexts.add(textKey);
      
      // Prioritize interactive and prominent elements
      const isInteractive = el.tagName === 'BUTTON' || el.tagName === 'A' || 
                           el.tagName === 'INPUT' || el.tagName === 'SELECT';
      const hasProminentStyle = el.classList.contains('button') || 
                               el.classList.contains('btn') ||
                               el.classList.contains('cta') ||
                               el.classList.contains('promo') ||
                               el.classList.contains('offer') ||
                               el.classList.contains('alert') ||
                               el.classList.contains('warning') ||
                               el.classList.contains('urgent') ||
                               el.style.fontSize || 
                               el.style.fontWeight ||
                               window.getComputedStyle(el).fontSize > '16px' ||
                               window.getComputedStyle(el).fontWeight >= '600';
      
      // Check if element is in a prominent position (top half of viewport)
      const rect = el.getBoundingClientRect();
      const isProminent = rect.top < window.innerHeight * 0.5;
      
      // Score elements based on importance
      let priority = 0;
      if (isInteractive) priority += 3;
      if (hasProminentStyle) priority += 2;
      if (isProminent) priority += 1;
      
      matches.push({ element: el, priority: priority, text: text });
    }
  }
  
  // Sort by priority and return top matches
  matches.sort((a, b) => b.priority - a.priority);
  return matches.slice(0, 10).map(m => m.element); // Increased from 5 to 10
}

// Check if element is visible
function isVisible(element) {
  const style = window.getComputedStyle(element);
  return style.display !== 'none' && 
         style.visibility !== 'hidden' && 
         style.opacity !== '0' &&
         element.offsetWidth > 0 && 
         element.offsetHeight > 0;
}

// Calculate trust score (0-100)
function calculateTrustScore(detectedPatterns) {
  let score = 100;
  const uniquePatterns = new Set();
  
  for (const pattern of detectedPatterns) {
    if (!uniquePatterns.has(pattern.type)) {
      score += pattern.score; // pattern.score is negative, so this subtracts
      uniquePatterns.add(pattern.type);
    }
  }
  
  return Math.max(0, Math.min(100, score));
}

// Highlight detected patterns on the page
function highlightPatterns(detectedPatterns) {
  clearHighlights();
  
  const colors = {
    fakeUrgency: '#ff9800',      // Orange
    fake_urgency: '#ff9800',     // Orange (AI format)
    hiddenCosts: '#f44336',      // Red
    hidden_costs: '#f44336',      // Red (AI format)
    forcedAction: '#9c27b0',      // Purple
    forced_action: '#9c27b0',    // Purple (AI format)
    confirmShaming: '#ff5722',   // Deep Orange
    confirm_shaming: '#ff5722',  // Deep Orange (AI format)
    countdownTimer: '#ff9800',    // Orange
    phishingLike: '#d32f2f',      // Dark Red
    phishing_like: '#d32f2f',     // Dark Red (AI format)
    scarcity: '#ff9800',          // Orange
    roach_motel: '#9c27b0',       // Purple
    bait_switch: '#e91e63',       // Pink
    trick_questions: '#673ab7',   // Deep Purple
    privacy_zuckering: '#3f51b5', // Indigo
    misdirection: '#ff6f00'       // Amber
  };
  
  detectedPatterns.forEach((pattern, index) => {
    const color = colors[pattern.type] || '#ff9800';
    
    pattern.elements.forEach((element) => {
      // Create highlight overlay
      const rect = element.getBoundingClientRect();
      const highlight = document.createElement('div');
      highlight.className = 'fair-ui-highlight';
      highlight.style.cssText = `
        position: absolute;
        top: ${rect.top + window.scrollY}px;
        left: ${rect.left + window.scrollX}px;
        width: ${rect.width}px;
        height: ${rect.height}px;
        border: 3px solid ${color};
        background-color: ${color}22;
        pointer-events: none;
        z-index: 999999;
        box-shadow: 0 0 10px ${color}66;
        box-sizing: border-box;
      `;
      
      // Create tooltip
      const tooltip = document.createElement('div');
      tooltip.className = 'fair-ui-tooltip';
      tooltip.style.cssText = `
        position: absolute;
        top: ${rect.top + window.scrollY - 35}px;
        left: ${rect.left + window.scrollX}px;
        background-color: ${color};
        color: white;
        padding: 6px 10px;
        border-radius: 4px;
        font-size: 12px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        white-space: nowrap;
        z-index: 1000000;
        pointer-events: none;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      `;
      tooltip.textContent = `⚠️ ${pattern.name}`;
      
      document.body.appendChild(highlight);
      document.body.appendChild(tooltip);
      
      highlightedElements.push(highlight, tooltip);
      
      // Add hover effect
      highlight.addEventListener('mouseenter', () => {
        tooltip.style.display = 'block';
      });
    });
  });
}

// Clear all highlights
function clearHighlights() {
  highlightedElements.forEach(el => {
    if (el.parentNode) {
      el.parentNode.removeChild(el);
    }
  });
  highlightedElements = [];
}

// Extract visible text from the webpage
function extractVisibleText() {
  // Clone the body to avoid modifying the original DOM
  const bodyClone = document.body.cloneNode(true);
  
  // Remove script and style elements
  const scripts = bodyClone.querySelectorAll('script, style, noscript');
  scripts.forEach(el => el.remove());
  
  // Get all text content
  let text = bodyClone.innerText || bodyClone.textContent || '';
  
  // Clean up: remove extra whitespace and normalize
  text = text
    .replace(/\s+/g, ' ')  // Replace multiple whitespace with single space
    .replace(/\n\s*\n/g, '\n')  // Remove empty lines
    .trim();
  
  return text;
}
