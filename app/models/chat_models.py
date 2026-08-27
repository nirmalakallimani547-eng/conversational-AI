"""
ConversaAI - Chat Data Models & Validation
===========================================
Defines message schemas, conversation session models, and validation logic.
"""

from dataclasses import dataclass, field, asdict
from typing import List, Optional, Dict, Any
from app.utils.helpers import get_current_timestamp, generate_id


@dataclass
class ChatMessage:
    """Individual message model."""
    id: str = field(default_factory=lambda: generate_id("msg"))
    role: str = "user"  # "user" | "assistant" | "system"
    content: str = ""
    timestamp: str = field(default_factory=get_current_timestamp)
    intent: Optional[str] = None
    topics: List[str] = field(default_factory=list)
    tokens_estimate: int = 0

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class Conversation:
    """Conversation entity maintaining multi-turn context."""
    id: str = field(default_factory=lambda: generate_id("conv"))
    title: str = "New Conversation"
    created_at: str = field(default_factory=get_current_timestamp)
    updated_at: str = field(default_factory=get_current_timestamp)
    messages: List[ChatMessage] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)

    def add_message(self, message: ChatMessage) -> None:
        self.messages.append(message)
        self.updated_at = get_current_timestamp()
        if len(self.messages) == 1 and self.title == "New Conversation":
            # Auto-derive summary title from first user query
            cleaned = message.content.strip()
            self.title = cleaned[:35] + ("..." if len(cleaned) > 35 else "")

    def get_history_for_gemini(self, max_turns: int = 10) -> List[Dict[str, str]]:
        """Format recent message turns for the Gemini context pipeline."""
        recent = self.messages[-(max_turns * 2):]
        history = []
        for msg in recent:
            if msg.role in ("user", "assistant"):
                history.append({
                    "role": "user" if msg.role == "user" else "model",
                    "content": msg.content
                })
        return history

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
            "messages": [msg.to_dict() for msg in self.messages],
            "metadata": self.metadata,
            "message_count": len(self.messages),
        }


class ChatRequestValidator:
    """Validator for incoming /api/chat POST requests."""
    
    @staticmethod
    def validate(data: Any) -> Dict[str, Any]:
        if not isinstance(data, dict):
            raise ValueError("Request body must be a valid JSON object.")
        
        message = data.get("message")
        if not message or not isinstance(message, str) or not message.strip():
            raise ValueError("The 'message' field is required and cannot be empty.")
        
        cleaned_message = message.strip()
        if len(cleaned_message) > 10000:
            raise ValueError("Message exceeds the maximum limit of 10,000 characters.")
        
        conversation_id = data.get("conversation_id")
        if conversation_id and (not isinstance(conversation_id, str) or len(conversation_id) > 128):
            raise ValueError("Invalid 'conversation_id' parameter.")
        
        return {
            "message": cleaned_message,
            "conversation_id": conversation_id.strip() if conversation_id else None,
            "stream": bool(data.get("stream", False))
        }
