document.addEventListener('DOMContentLoaded', () => {
  const scanButton = document.getElementById('scanButton');
  const clearButton = document.getElementById('clearButton');
  const statusDiv = document.getElementById('status');
  const resultsDiv = document.getElementById('results');
  const patternsList = document.getElementById('patternsList');
  const noPatterns = document.getElementById('noPatterns');
  const trustScoreDiv = document.getElementById('trustScore');
  const scoreValue = document.getElementById('scoreValue');
  const scoreLabel = document.getElementById('scoreLabel');
  
  scanButton.addEventListener('click', async () => {
    try {
      // Reset UI
      statusDiv.textContent = 'Scanning page...';
      resultsDiv.style.display = 'none';
      trustScoreDiv.style.display = 'none';
      clearButton.style.display = 'none';
      scanButton.disabled = true;
      scanButton.style.opacity = '0.6';
      scanButton.style.cursor = 'not-allowed';
      
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab) {
        statusDiv.textContent = 'Error: No active tab found';
        scanButton.disabled = false;
        scanButton.style.opacity = '1';
        scanButton.style.cursor = 'pointer';
        return;
      }
      
      // Check if content script can run on this page
      const url = tab.url || '';
      if (url.startsWith('chrome://') || url.startsWith('chrome-extension://') || 
          url.startsWith('edge://') || url.startsWith('about:') ||
          url.startsWith('moz-extension://')) {
        statusDiv.textContent = 'Error: Cannot scan Chrome/system pages';
        statusDiv.style.color = '#d32f2f';
        scanButton.disabled = false;
        scanButton.style.opacity = '1';
        scanButton.style.cursor = 'pointer';
        return;
      }
      
      // Try to inject content script if not already loaded
      // This helps with pages that haven't loaded the content script yet
      try {
        // Check if we can inject scripts on this page
        if (chrome.scripting && tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
          });
          // Wait for content script to initialize
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      } catch (injectError) {
        // Content script might already be loaded, or page might not allow injection
        // This is okay - we'll try to send the message anyway
        console.log('Content script injection:', injectError.message);
      }
      
      // Send message to content script
      chrome.tabs.sendMessage(tab.id, { action: 'SCAN_PAGE' }, (response) => {
        scanButton.disabled = false;
        scanButton.style.opacity = '1';
        scanButton.style.cursor = 'pointer';
        
        if (chrome.runtime.lastError) {
          console.error('Error sending message:', chrome.runtime.lastError.message);
          
          // Provide more helpful error messages
          let errorMsg = chrome.runtime.lastError.message;
          if (errorMsg.includes('Receiving end does not exist')) {
            errorMsg = 'Content script not loaded. Please refresh the page and try again.';
          } else if (errorMsg.includes('Could not establish connection')) {
            errorMsg = 'Cannot connect to page. Make sure you\'re on a regular webpage (not chrome:// or about: pages).';
          }
          
          statusDiv.textContent = 'Error: ' + errorMsg;
          statusDiv.style.color = '#d32f2f';
        } else if (response && response.success) {
          displayResults(response);
        } else {
          statusDiv.textContent = 'Error: No response from content script';
          statusDiv.style.color = '#d32f2f';
        }
      });
    } catch (error) {
      console.error('Error:', error);
      statusDiv.textContent = 'Error: ' + error.message;
      statusDiv.style.color = '#d32f2f';
      scanButton.disabled = false;
      scanButton.style.opacity = '1';
      scanButton.style.cursor = 'pointer';
    }
  });
  
  clearButton.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, { action: 'CLEAR_HIGHLIGHTS' }, () => {
        clearButton.style.display = 'none';
        statusDiv.textContent = 'Highlights cleared';
        statusDiv.style.color = '#666';
      });
    }
  });
  
  function displayResults(response) {
    const patterns = response.patterns || [];
    // FIX: Use explicit check to allow 0 as a valid trust score (not falsy)
    const trustScore = response.trustScore !== undefined && response.trustScore !== null ? response.trustScore : 100;
    const aiEnabled = response.aiEnabled;
    const aiConfidence = response.aiConfidence || 0;
    
    // Update status with AI info
    let statusText = `✓ Scan complete! Found ${patterns.length} pattern${patterns.length !== 1 ? 's' : ''}`;
    if (aiEnabled) {
      statusText += ` (AI: ${Math.round(aiConfidence * 100)}% confidence)`;
    } else {
      statusText += ' (Local detection)';
    }
    statusDiv.textContent = statusText;
    statusDiv.style.color = '#2e7d32';
    
    // Display trust score with animation
    trustScoreDiv.style.display = 'block';
    
    // Remove any existing classes
    trustScoreDiv.className = 'trust-score-' + getScoreClass(trustScore);
    scoreValue.className = '';
    
    // Animate score from 0 to actual score
    animateScore(scoreValue, 0, trustScore, 800); // 800ms animation
    
    // Update label
    scoreLabel.textContent = getScoreLabel(trustScore);
    
    // Add pulse animation after count-up completes
    setTimeout(() => {
      scoreValue.classList.add('score-value-pulse');
      setTimeout(() => {
        scoreValue.classList.remove('score-value-pulse');
      }, 500);
    }, 800);
    
    // Display patterns
    if (patterns.length === 0) {
      noPatterns.style.display = 'block';
      patternsList.innerHTML = '';
    } else {
      noPatterns.style.display = 'none';
      patternsList.innerHTML = patterns.map(pattern => {
        const confidence = pattern.confidence ? Math.round(pattern.confidence * 100) : 'N/A';
        const source = pattern.source === 'ai' ? '🤖 AI' : '🔍 Local';
        return `
        <div style="margin-bottom: 12px; padding: 12px; background-color: #fff3e0; border-left: 4px solid #ff9800; border-radius: 4px;">
          <div style="font-weight: 600; color: #333; margin-bottom: 4px; font-size: 13px;">
            ⚠️ ${pattern.name}
            ${pattern.source ? `<span style="font-size: 10px; font-weight: normal; color: #999; margin-left: 8px;">${source}</span>` : ''}
          </div>
          <div style="font-size: 11px; color: #666; margin-bottom: 6px;">
            ${pattern.description}
          </div>
          <div style="font-size: 10px; color: #999;">
            Found ${pattern.count} instance${pattern.count !== 1 ? 's' : ''} • Score impact: ${pattern.score}
            ${pattern.confidence ? ` • Confidence: ${confidence}%` : ''}
          </div>
          ${pattern.examples && pattern.examples.length > 0 ? `
          <div style="font-size: 10px; color: #888; margin-top: 6px; font-style: italic;">
            Examples: ${pattern.examples.slice(0, 2).join(', ')}
          </div>
          ` : ''}
        </div>
      `;
      }).join('');
    }
    
    resultsDiv.style.display = 'block';
    clearButton.style.display = 'block';
    
    console.log('Scan results:', response);
  }
  
  function getScoreLabel(score) {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    if (score >= 20) return 'Poor';
    return 'Very Poor';
  }
  
  function getScoreClass(score) {
    if (score >= 80) return 'excellent';
    if (score >= 60) return 'good';
    if (score >= 40) return 'fair';
    if (score >= 20) return 'poor';
    return 'very-poor';
  }
  
  function getScoreColor(score) {
    // Keep for backward compatibility, but we use CSS classes now
    if (score >= 80) return '#e8f5e9';
    if (score >= 60) return '#fff9c4';
    if (score >= 40) return '#ffe0b2';
    if (score >= 20) return '#ffccbc';
    return '#ffcdd2';
  }
  
  // Animate score from start to end value
  function animateScore(element, start, end, duration) {
    const startTime = performance.now();
    const range = end - start;
    
    // Add animation class
    element.classList.add('score-animating');
    
    function updateScore(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const current = Math.round(start + (range * easeOutQuart));
      
      element.textContent = current;
      
      if (progress < 1) {
        requestAnimationFrame(updateScore);
      } else {
        element.textContent = end; // Ensure final value is exact
        element.classList.remove('score-animating');
      }
    }
    
    requestAnimationFrame(updateScore);
  }
});
