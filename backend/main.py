from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict
import uvicorn

from ml_model import DarkPatternDetector

app = FastAPI(title="Fair UI Detector API")

# Enable CORS for Chrome extension
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your extension ID
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize ML model
detector = DarkPatternDetector()

class TextAnalysisRequest(BaseModel):
    text: str
    url: str = ""

class PatternResult(BaseModel):
    type: str
    name: str
    description: str
    confidence: float
    score: int
    examples: List[str]

class AnalysisResponse(BaseModel):
    success: bool
    patterns: List[PatternResult]
    trust_score: int
    ai_confidence: float

@app.get("/")
def root():
    return {"message": "Fair UI Detector API", "status": "running"}

@app.get("/health")
def health():
    return {"status": "healthy"}

@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_text(request: TextAnalysisRequest):
    """
    Analyze text for dark patterns using AI/ML
    """
    try:
        if not request.text or len(request.text.strip()) == 0:
            raise HTTPException(status_code=400, detail="Text cannot be empty")
        
        # Use ML model to detect patterns
        results = detector.detect_patterns(request.text)
        
        # Convert dataclass results to Pydantic models
        pattern_results = [
            PatternResult(
                type=pattern.type,
                name=pattern.name,
                description=pattern.description,
                confidence=pattern.confidence,
                score=pattern.score,
                examples=pattern.examples
            )
            for pattern in results
        ]
        
        # Calculate trust score
        trust_score = calculate_trust_score(pattern_results)
        
        # Calculate overall AI confidence
        ai_confidence = calculate_ai_confidence(pattern_results)
        
        return AnalysisResponse(
            success=True,
            patterns=pattern_results,
            trust_score=trust_score,
            ai_confidence=ai_confidence
        )
    except Exception as e:
        import traceback
        error_detail = f"{str(e)}\n{traceback.format_exc()}"
        raise HTTPException(status_code=500, detail=error_detail)

def calculate_trust_score(patterns: List[PatternResult]) -> int:
    """Calculate trust score based on detected patterns"""
    score = 100
    unique_types = set()
    
    for pattern in patterns:
        # Lower threshold to match ml_model.py (0.4 instead of 0.5)
        if pattern.type not in unique_types and pattern.confidence > 0.4:
            score += pattern.score
            unique_types.add(pattern.type)
    
    return max(0, min(100, score))

def calculate_ai_confidence(patterns: List[PatternResult]) -> float:
    """Calculate overall confidence of AI detection"""
    if not patterns:
        return 0.0
    
    # Lower threshold to match ml_model.py (0.4 instead of 0.5)
    confidences = [p.confidence for p in patterns if p.confidence > 0.4]
    if not confidences:
        return 0.0
    
    return sum(confidences) / len(confidences)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
