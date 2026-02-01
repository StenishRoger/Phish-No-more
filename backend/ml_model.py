import re
from typing import List, Dict
from dataclasses import dataclass

@dataclass
class PatternResult:
    type: str
    name: str
    description: str
    confidence: float
    score: int
    examples: List[str]

class DarkPatternDetector:
    """
    AI/ML-powered dark pattern detector using rule-based + pattern matching
    Enhanced with confidence scoring for ML-like behavior
    """
    
    def __init__(self):
        self.patterns = self._initialize_patterns()
    
    def _initialize_patterns(self) -> Dict:
        """Initialize dark pattern detection rules with confidence scoring"""
        return {
            'fake_urgency': {
                'keywords': [
                    (r'\bonly\s+\d+\s+left\b', 0.85),
                    (r'\blimited\s+time\b', 0.75),
                    (r'\bact\s+now\b', 0.70),
                    (r'\bdon\'t\s+miss\s+out\b', 0.80),
                    (r'\bending\s+soon\b', 0.75),
                    (r'\blast\s+chance\b', 0.80),
                    (r'\bexpires\s+in\b', 0.70),
                    (r'\bhurry\b', 0.65),
                    (r'\btoday\s+only\b', 0.75),
                    (r'\bwhile\s+supplies\s+last\b', 0.70),
                    (r'\bstock\s+is\s+running\s+out\b', 0.80),
                    (r'\bjust\s+\d+\s+in\s+stock\b', 0.85),
                    (r'\bgoing\s+fast\b', 0.70),
                    (r'\bselling\s+out\b', 0.75),
                    (r'\bdeal\s+ends\s+(today|soon|now)\b', 0.80),
                    (r'\bflash\s+sale\b', 0.70),
                    (r'\binstant\s+discount\b', 0.65),
                    (r'\bclaim\s+now\b', 0.70),
                    (r'\bget\s+it\s+before\s+it\'s\s+gone\b', 0.80),
                    (r'\bexclusive\s+for\s+(today|now)\b', 0.75),
                    (r'\bwon\'t\s+last\b', 0.70),
                    (r'\bdisappearing\s+soon\b', 0.75)
                ],
                'name': 'Fake Urgency',
                'description': 'Creates false sense of urgency to pressure quick decisions',
                'score': -15
            },
            'hidden_costs': {
                'keywords': [
                    (r'\+\s*(tax|taxes|fees?|shipping|handling|service\s+charge)', 0.90),
                    (r'\badditional\s+(costs?|fees?|charges?)', 0.85),
                    (r'\bnot\s+included\b', 0.80),
                    (r'\bsee\s+checkout\s+for\s+final\s+price\b', 0.95),
                    (r'\bfinal\s+price\s+at\s+checkout\b', 0.95),
                    (r'\bprices?\s+may\s+vary\b', 0.70),
                    (r'\bplus\s+(tax|shipping|fees)', 0.85),
                    (r'\bexcludes\s+(tax|shipping|fees)', 0.85),
                    (r'\bsubject\s+to\s+(additional\s+)?(fees?|charges?)', 0.80),
                    (r'\bprocessing\s+fee', 0.85),
                    (r'\bconvenience\s+fee', 0.85),
                    (r'\bservice\s+fee', 0.80),
                    (r'\badmin\s+fee', 0.80),
                    (r'\bactivation\s+fee', 0.75),
                    (r'\bsetup\s+fee', 0.75),
                    (r'\bhidden\s+(costs?|fees?)', 0.90)
                ],
                'name': 'Hidden Costs',
                'description': 'Additional fees or costs not clearly shown upfront',
                'score': -25
            },
            'forced_action': {
                'keywords': [
                    (r'\bmust\s+(accept|agree|enable)', 0.90),
                    (r'\byou\s+must\s+', 0.85),
                    (r'\brequired\s+to\s+continue\b', 0.90),
                    (r'\bcannot\s+proceed\s+without\b', 0.85),
                    (r'\baccept\s+to\s+continue\b', 0.90),
                    (r'\brequired\s+cookies?\b', 0.80),
                    (r'\bno\s+way\s+to\s+decline\b', 0.85),
                    (r'\bmandatory\s+(acceptance|agreement)', 0.90),
                    (r'\byou\s+agree\s+to\s+all\s+terms', 0.85),
                    (r'\bby\s+continuing\s+you\s+accept', 0.80),
                    (r'\bno\s+opt\s*[-]?out', 0.85),
                    (r'\bcannot\s+skip', 0.80),
                    (r'\bunable\s+to\s+decline', 0.85),
                    (r'\bforced\s+to\s+accept', 0.90)
                ],
                'name': 'Forced Action',
                'description': 'Forces users to take action they may not want',
                'score': -20
            },
            'confirm_shaming': {
                'keywords': [
                    (r'\bno\s*,\s*i\s+(don\'t|do\s+not)\s+want\b', 0.95),
                    (r'\bno\s*,\s*i\'m\s+not\s+interested\b', 0.90),
                    (r'\bdecline\s+and\s+continue\b', 0.85),
                    (r'\bskip\s+this\s+offer\b', 0.80),
                    (r'\bno\s+thanks\b', 0.70),
                    (r'\bnot\s+interested\s+in\s+saving\b', 0.90),
                    (r'\bno\s*,\s*i\s+don\'t\s+want\s+to\s+save\b', 0.95),
                    (r'\bno\s*,\s*i\s+prefer\s+to\s+pay\s+more\b', 0.90),
                    (r'\bdecline\s+discount\b', 0.85),
                    (r'\bno\s*,\s*i\'ll\s+pass\b', 0.75),
                    (r'\bnot\s+interested\s+in\s+(savings?|discounts?|deals?)', 0.85),
                    (r'\bno\s*,\s*keep\s+me\s+paying\s+full\s+price\b', 0.95),
                    (r'\bno\s*,\s*i\s+don\'t\s+want\s+(free|discount|deal)', 0.90)
                ],
                'name': 'Confirm Shaming',
                'description': 'Makes declining an offer feel negative or shameful',
                'score': -10
            },
            'phishing_like': {
                'keywords': [
                    (r'\bverify\s+(your\s+)?(account|identity|credentials)\b', 0.85),
                    (r'\benter\s+(your\s+)?(password|credentials)\b', 0.80),
                    (r'\bupdate\s+(your\s+)?(payment|billing)\s+info\b', 0.75),
                    (r'\burgent\s+(action|verification)\s+required\b', 0.90),
                    (r'\bsuspicious\s+activity\s+detected\b', 0.85),
                    (r'\bclick\s+here\s+to\s+verify\b', 0.80),
                    (r'\baccount\s+will\s+be\s+(suspended|closed|deleted)', 0.90),
                    (r'\bimmediate\s+action\s+required', 0.85),
                    (r'\bverify\s+your\s+email\s+now', 0.80),
                    (r'\bsecurity\s+alert', 0.75),
                    (r'\bunauthorized\s+access', 0.85),
                    (r'\bconfirm\s+your\s+(identity|account)', 0.80),
                    (r'\bclick\s+to\s+(verify|confirm|update)', 0.75),
                    (r'\bexpires\s+in\s+\d+\s+(hours?|minutes?)', 0.80),
                    (r'\baccount\s+compromised', 0.90),
                    (r'\bverify\s+or\s+lose\s+access', 0.85)
                ],
                'name': 'Phishing-like UI',
                'description': 'Suspicious credential requests or verification prompts',
                'score': -40
            },
            'scarcity': {
                'keywords': [
                    (r'\blimited\s+availability\b', 0.75),
                    (r'\bonly\s+\d+\s+available\b', 0.80),
                    (r'\bexclusive\s+offer\b', 0.70),
                    (r'\bjoin\s+\d+\s+others\b', 0.75),
                    (r'\b\d+\s+people\s+viewing\b', 0.70),
                    (r'\b\d+\s+people\s+(are\s+)?(viewing|looking|interested)', 0.75),
                    (r'\b\d+\s+others\s+(are\s+)?(viewing|buying)', 0.75),
                    (r'\blow\s+stock\b', 0.70),
                    (r'\balmost\s+sold\s+out\b', 0.80),
                    (r'\bvery\s+few\s+left\b', 0.75),
                    (r'\bhigh\s+demand\b', 0.65),
                    (r'\bpopular\s+choice\b', 0.60),
                    (r'\bothers\s+are\s+buying\b', 0.70),
                    (r'\btrending\s+now\b', 0.65),
                    (r'\bhot\s+item\b', 0.60)
                ],
                'name': 'Artificial Scarcity',
                'description': 'Creates false impression of limited availability',
                'score': -12
            },
            'roach_motel': {
                'keywords': [
                    (r'\beasy\s+to\s+sign\s+up\b', 0.70),
                    (r'\bhard\s+to\s+cancel\b', 0.85),
                    (r'\bcancel\s+anytime\b', 0.60),  # Lower confidence - might be legitimate
                    (r'\bno\s+cancellation\s+fee\b', 0.65),
                    (r'\bauto\s*[-]?renew', 0.75),
                    (r'\bautomatic\s+renewal', 0.75),
                    (r'\bwill\s+renew\s+automatically', 0.80),
                    (r'\bcancel\s+by\s+calling', 0.70),
                    (r'\bcontact\s+us\s+to\s+cancel', 0.75),
                    (r'\bno\s+online\s+cancellation', 0.85),
                    (r'\bmust\s+call\s+to\s+cancel', 0.80),
                    (r'\bunsubscribe\s+by\s+email', 0.70),
                    (r'\brequires\s+phone\s+call\s+to\s+cancel', 0.85)
                ],
                'name': 'Roach Motel',
                'description': 'Easy to get in, hard to get out (subscription traps)',
                'score': -18
            },
            'bait_switch': {
                'keywords': [
                    (r'\bfree\s+(trial|shipping)', 0.70),
                    (r'\b\$0\s+(trial|shipping)', 0.75),
                    (r'\bno\s+credit\s+card\s+required', 0.60),
                    (r'\bfree\s+then\s+charged', 0.80),
                    (r'\bconverts\s+to\s+paid', 0.75),
                    (r'\bautomatically\s+charges', 0.80),
                    (r'\bhidden\s+subscription', 0.85),
                    (r'\bfree\s+but\s+charges', 0.85)
                ],
                'name': 'Bait and Switch',
                'description': 'Advertises one thing but delivers another',
                'score': -22
            },
            'trick_questions': {
                'keywords': [
                    (r'\bpre\s*[-]?selected', 0.80),
                    (r'\bopt\s*[-]?in\s+by\s+default', 0.85),
                    (r'\bchecked\s+by\s+default', 0.80),
                    (r'\bautomatically\s+enrolled', 0.85),
                    (r'\bdouble\s+negative', 0.70),
                    (r'\buncheck\s+to\s+opt\s+out', 0.75),
                    (r'\bconfusing\s+checkbox', 0.70),
                    (r'\buncheck\s+if\s+you\s+don\'t\s+want', 0.80)
                ],
                'name': 'Trick Questions',
                'description': 'Uses confusing language or pre-selected options to trick users',
                'score': -18
            },
            'privacy_zuckering': {
                'keywords': [
                    (r'\bshare\s+with\s+partners', 0.75),
                    (r'\bsell\s+your\s+data', 0.80),
                    (r'\bthird\s+party\s+sharing', 0.75),
                    (r'\bdata\s+will\s+be\s+shared', 0.80),
                    (r'\bopt\s*[-]?out\s+buried', 0.85),
                    (r'\bprivacy\s+settings\s+hidden', 0.80),
                    (r'\bdefault\s+to\s+public', 0.75),
                    (r'\bhard\s+to\s+find\s+privacy', 0.80)
                ],
                'name': 'Privacy Zuckering',
                'description': 'Tricks users into sharing more information than intended',
                'score': -20
            },
            'misdirection': {
                'keywords': [
                    (r'\bdistracting\s+popup', 0.70),
                    (r'\bunrelated\s+advertisement', 0.65),
                    (r'\bconfusing\s+navigation', 0.70),
                    (r'\bdeceptive\s+link', 0.75),
                    (r'\blooks\s+like\s+button', 0.70),
                    (r'\bfake\s+close\s+button', 0.80),
                    (r'\bdisguised\s+ad', 0.75)
                ],
                'name': 'Misdirection',
                'description': 'Uses visual tricks to distract or mislead users',
                'score': -15
            }
        }
    
    def detect_patterns(self, text: str) -> List[PatternResult]:
        """
        Detect dark patterns in text using pattern matching with confidence scores
        """
        text_lower = text.lower()
        detected = []
        found_examples = {}
        
        # Check each pattern type
        for pattern_type, pattern_data in self.patterns.items():
            matches = []
            max_confidence = 0.0
            
            # Check all keywords for this pattern
            for keyword_pattern, base_confidence in pattern_data['keywords']:
                regex = re.compile(keyword_pattern, re.IGNORECASE)
                matches_found = regex.findall(text_lower)
                
                if matches_found:
                    # Calculate confidence based on context
                    confidence = self._calculate_confidence(
                        keyword_pattern, 
                        base_confidence, 
                        text_lower,
                        len(matches_found)
                    )
                    max_confidence = max(max_confidence, confidence)
                    
                    # Extract example sentences
                    sentences = self._extract_sentences_with_pattern(text, keyword_pattern)
                    matches.extend(sentences[:2])  # Limit to 2 examples
            
            # Lower threshold to catch more patterns (was 0.5, now 0.4)
            if max_confidence > 0.4 and matches:
                detected.append(PatternResult(
                    type=pattern_type,
                    name=pattern_data['name'],
                    description=pattern_data['description'],
                    confidence=max_confidence,
                    score=pattern_data['score'],
                    examples=list(set(matches))[:3]  # Unique examples, max 3
                ))
        
        # Sort by confidence (highest first)
        detected.sort(key=lambda x: x.confidence, reverse=True)
        
        return detected
    
    def _calculate_confidence(self, pattern: str, base_confidence: float, 
                              text: str, match_count: int) -> float:
        """
        Calculate confidence score based on:
        - Base confidence of the pattern
        - Number of matches (more matches = higher confidence)
        - Context clues
        """
        # Boost confidence if multiple matches
        match_boost = min(0.15, match_count * 0.05)
        
        # Check for urgency indicators
        urgency_words = ['now', 'immediately', 'today', 'limited', 'hurry']
        urgency_boost = 0.0
        for word in urgency_words:
            if word in text:
                urgency_boost += 0.02
        
        urgency_boost = min(0.10, urgency_boost)
        
        confidence = base_confidence + match_boost + urgency_boost
        return min(1.0, confidence)
    
    def _extract_sentences_with_pattern(self, text: str, pattern: str) -> List[str]:
        """Extract sentences containing the pattern"""
        sentences = re.split(r'[.!?]\s+', text)
        regex = re.compile(pattern, re.IGNORECASE)
        matches = []
        
        for sentence in sentences:
            if regex.search(sentence):
                # Clean up the sentence
                cleaned = sentence.strip()[:100]  # Limit length
                if cleaned:
                    matches.append(cleaned)
        
        return matches
