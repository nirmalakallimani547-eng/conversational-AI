"""
ConversaAI - NLP Service
=========================
Performs text normalization, intent classification, topic and entity extraction,
and conversational metadata extraction.
"""

import re
import unicodedata
from typing import Dict, List, Any, Tuple


class NLPService:
    """
    Modular Natural Language Processing Service.
    Designed with a clean pluggable interface for text cleaning,
    intent classification, and topic extraction.
    """

    # Intent Classification Rules & Keywords
    INTENT_PATTERNS = {
        "greeting": [
            r"\b(hi|hello|hey|greetings|howdy|good morning|good afternoon|good evening|sup|what's up|yo)\b"
        ],
        "farewell": [
            r"\b(bye|goodbye|see you|farewell|take care|later|cya|have a good day|good night)\b"
        ],
        "coding_question": [
            r"\b(code|function|debug|error|exception|syntax|traceback|fix this|write a script|algorithm|refactor|compile|regex|class|def |async |await|import |return )\b",
            r"```|\b(bug|snippet|stack trace|segfault|null pointer|undefined)\b"
        ],
        "technical_question": [
            r"\b(how to|how do i|architecture|framework|api|database|query|deploy|configure|optimize|scale|latency|docker|kubernetes|microservices|pipeline|endpoint|rest|graphql|protocol|tokenization|embeddings|rag|llm)\b",
            r"\b(what is|explain|difference between|pros and cons|best practice|compare)\b.*\b(framework|library|backend|frontend|model|service|database|system)\b"
        ],
        "question": [
            r"^(what|why|how|when|where|who|which|can you|could you|is it|are there|does)\b",
            r"\?$"
        ],
        "general_information": [
            r"\b(tell me about|history of|summary|overview|definition|who was|meaning of)\b"
        ]
    }

    # Predefined Topic Dictionary with Regex Synonyms
    TOPIC_DEFINITIONS = {
        "Python": [r"\bpython\b", r"\bpy\b", r"\bpip\b", r"\bpytest\b", r"\bpydantic\b"],
        "Flask": [r"\bflask\b", r"\bwerkzeug\b", r"\bjinja\b", r"\bflask-cors\b"],
        "NLP": [r"\bnlp\b", r"\bnatural language\b", r"\btokeniz(ation|e)\b", r"\blemmatiz\w*", r"\bspacy\b", r"\bnltk\b", r"\bembeddings?\b", r"\btransformers?\b", r"\bbert\b"],
        "Machine Learning": [r"\bmachine learning\b", r"\bml\b", r"\bscikit-learn\b", r"\bsupervised\b", r"\bunsupervised\b", r"\bregression\b", r"\bclassification\b"],
        "Deep Learning": [r"\bdeep learning\b", r"\bneural network\b", r"\bpytorch\b", r"\btensorflow\b", r"\bkeras\b", r"\bcnn\b", r"\brnn\b", r"\blstm\b"],
        "Data Engineering": [r"\bdata engineering\b", r"\bspark\b", r"\bpyspark\b", r"\bairflow\b", r"\bkafka\b", r"\betl\b", r"\bdata warehouse\b", r"\bdatabricks\b", r"\bparquet\b"],
        "LLM": [r"\bllm\b", r"\blarge language model\b", r"\bgpt\b", r"\bprompt engineering\b", r"\bcontext window\b", r"\bhallucination\b", r"\bfinetuning\b", r"\bfine-tuning\b"],
        "RAG": [r"\brag\b", r"\bretrieval augmented\b", r"\bvector database\b", r"\bchromadb\b", r"\bpinecone\b", r"\bfaiss\b", r"\blangchain\b", r"\bllama_index\b"],
        "Gemini": [r"\bgemini\b", r"\bgoogle ai\b", r"\bgoogle-genai\b", r"\bvertex ai\b", r"\bgemini api\b"],
        "SQL": [r"\bsql\b", r"\bpostgres\b", r"\bpostgresql\b", r"\bmysql\b", r"\bsqlite\b", r"\bdatabase query\b", r"\bjoin\b", r"\bindexing\b"],
        "AWS": [r"\baws\b", r"\bamazon web services\b", r"\bs3\b", r"\bec2\b", r"\blambda\b", r"\bdynamodb\b", r"\bcloudwatch\b"],
        "Docker": [r"\bdocker\b", r"\bcontainer\b", r"\bdockerfile\b", r"\bdocker-compose\b", r"\bkubernetes\b", r"\bk8s\b"],
        "JavaScript": [r"\bjavascript\b", r"\bjs\b", r"\btypescript\b", r"\bts\b", r"\bnode\b", r"\bnodejs\b", r"\bdom\b", r"\bes6\b"],
        "API & Web": [r"\brest api\b", r"\bhttp\b", r"\bendpoint\b", r"\bjson\b", r"\bcors\b", r"\bheaders\b", r"\bpost request\b", r"\bget request\b"]
    }

    def __init__(self):
        # Precompile regex patterns for high-performance execution
        self._compiled_intents = {
            intent: [re.compile(p, re.IGNORECASE) for p in patterns]
            for intent, patterns in self.INTENT_PATTERNS.items()
        }
        self._compiled_topics = {
            topic: [re.compile(p, re.IGNORECASE) for p in patterns]
            for topic, patterns in self.TOPIC_DEFINITIONS.items()
        }

    def normalize_text(self, text: str) -> str:
        """
        Normalize input text:
        - Unicode normalization (NFKD)
        - Collapse consecutive whitespaces and trailing spaces
        - Remove control characters
        """
        if not text:
            return ""
        # Normalise unicode
        normalized = unicodedata.normalize("NFKD", text)
        # Strip invisible control chars except newlines and tabs
        cleaned = "".join(ch for ch in normalized if ch in ("\n", "\t") or not unicodedata.category(ch).startswith("C"))
        # Collapse multiple spaces into single space
        cleaned = re.sub(r"[ \t]+", " ", cleaned)
        return cleaned.strip()

    def detect_intent(self, text: str) -> str:
        """
        Detect user intent based on linguistic patterns and heuristics.
        Returns one of:
        - greeting
        - farewell
        - coding_question
        - technical_question
        - question
        - general_information
        - unknown
        """
        cleaned = self.normalize_text(text)
        if not cleaned:
            return "unknown"

        # Check in order of specificity
        # 1. Coding Question (code fences or coding keywords)
        if "```" in cleaned or any(p.search(cleaned) for p in self._compiled_intents["coding_question"]):
            return "coding_question"

        # 2. Farewell
        if any(p.search(cleaned) for p in self._compiled_intents["farewell"]) and len(cleaned.split()) <= 6:
            return "farewell"

        # 3. Greeting
        if any(p.search(cleaned) for p in self._compiled_intents["greeting"]) and len(cleaned.split()) <= 6:
            return "greeting"

        # 4. Technical Question
        if any(p.search(cleaned) for p in self._compiled_intents["technical_question"]):
            return "technical_question"

        # 5. General Information
        if any(p.search(cleaned) for p in self._compiled_intents["general_information"]):
            return "general_information"

        # 6. Standard Question
        if any(p.search(cleaned) for p in self._compiled_intents["question"]):
            return "question"

        return "general_information" if len(cleaned.split()) > 3 else "unknown"

    def extract_topics(self, text: str) -> List[str]:
        """
        Extract key domain topics matched in the text.
        """
        cleaned = self.normalize_text(text)
        detected_topics: List[str] = []

        for topic, patterns in self._compiled_topics.items():
            for pat in patterns:
                if pat.search(cleaned):
                    detected_topics.append(topic)
                    break

        # Fallback keyword extraction for capitalized terms or unknown tech terms
        if not detected_topics:
            capitalized_words = re.findall(r"\b[A-Z][a-zA-Z0-9_+#.-]{2,}\b", text)
            for word in capitalized_words:
                if word not in ("What", "How", "Why", "When", "Where", "Who", "Explain", "Can", "Could", "Tell"):
                    if word not in detected_topics:
                        detected_topics.append(word)

        return detected_topics[:5]  # Top 5 relevant topics

    def process(self, text: str) -> Dict[str, Any]:
        """
        Execute full NLP analysis pipeline on input message.
        Returns:
            {
                "normalized_text": str,
                "intent": str,
                "topics": List[str],
                "char_count": int,
                "word_count": int,
                "has_code": bool
            }
        """
        normalized = self.normalize_text(text)
        intent = self.detect_intent(normalized)
        topics = self.extract_topics(normalized)
        
        return {
            "normalized_text": normalized,
            "intent": intent,
            "topics": topics,
            "char_count": len(normalized),
            "word_count": len(normalized.split()),
            "has_code": "```" in normalized or "def " in normalized or "function" in normalized
        }


# Global singleton instance
nlp_service = NLPService()
