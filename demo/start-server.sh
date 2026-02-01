#!/bin/bash
echo "Starting demo web server on http://localhost:8080"
echo ""
echo "Open these URLs in your browser:"
echo "  - http://localhost:8080/index.html"
echo "  - http://localhost:8080/phishing-demo.html"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""
python3 -m http.server 8080
