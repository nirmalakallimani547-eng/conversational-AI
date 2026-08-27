"""
ConversaAI - Conversation Memory Service
=========================================
Manages multi-turn conversation sessions, context history, message counts,
and metadata storage with a clean, extensible storage interface.
"""

from typing import Dict, List, Optional, Any
from app.models.chat_models import Conversation, ChatMessage
from app.utils.helpers import generate_id, get_current_timestamp


class ConversationService:
    """
    In-memory Conversation Session Manager.
    Designed with abstract storage methods to allow seamless transition
    to PostgreSQL, Redis, or MongoDB in production.
    """

    def __init__(self):
        self._conversations: Dict[str, Conversation] = {}

    def get_or_create_conversation(self, conversation_id: Optional[str] = None) -> Conversation:
        """Get an existing conversation or create a new one."""
        if conversation_id and conversation_id in self._conversations:
            return self._conversations[conversation_id]
        
        cid = conversation_id or generate_id("conv")
        new_conv = Conversation(id=cid)
        self._conversations[cid] = new_conv
        return new_conv

    def get_conversation(self, conversation_id: str) -> Optional[Conversation]:
        """Retrieve conversation by ID."""
        return self._conversations.get(conversation_id)

    def add_user_message(
        self,
        conversation_id: str,
        content: str,
        intent: Optional[str] = None,
        topics: Optional[List[str]] = None
    ) -> ChatMessage:
        """Append a user message to the conversation."""
        conv = self.get_or_create_conversation(conversation_id)
        msg = ChatMessage(
            role="user",
            content=content,
            intent=intent,
            topics=topics or [],
            tokens_estimate=len(content) // 4
        )
        conv.add_message(msg)
        return msg

    def add_assistant_message(
        self,
        conversation_id: str,
        content: str,
        intent: Optional[str] = None,
        topics: Optional[List[str]] = None
    ) -> ChatMessage:
        """Append an AI assistant response to the conversation."""
        conv = self.get_or_create_conversation(conversation_id)
        msg = ChatMessage(
            role="assistant",
            content=content,
            intent=intent,
            topics=topics or [],
            tokens_estimate=len(content) // 4
        )
        conv.add_message(msg)
        return msg

    def get_conversation_history(self, conversation_id: str, max_turns: int = 10) -> List[Dict[str, str]]:
        """Fetch message history formatted for Gemini context."""
        conv = self.get_conversation(conversation_id)
        if not conv:
            return []
        return conv.get_history_for_gemini(max_turns=max_turns)

    def list_conversations(self) -> List[Dict[str, Any]]:
        """List all conversation summaries sorted by most recent."""
        sorted_convs = sorted(
            self._conversations.values(),
            key=lambda c: c.updated_at,
            reverse=True
        )
        return [c.to_dict() for c in sorted_convs]

    def delete_conversation(self, conversation_id: str) -> bool:
        """Delete a conversation by ID."""
        if conversation_id in self._conversations:
            del self._conversations[conversation_id]
            return True
        return False

    def get_conversation_stats(self, conversation_id: str) -> Dict[str, int]:
        """Compute message statistics for the AI context panel."""
        conv = self.get_conversation(conversation_id)
        if not conv:
            return {"total": 0, "user": 0, "assistant": 0}
        
        user_msgs = sum(1 for m in conv.messages if m.role == "user")
        ai_msgs = sum(1 for m in conv.messages if m.role == "assistant")
        return {
            "total": len(conv.messages),
            "user": user_msgs,
            "assistant": ai_msgs
        }


# Global singleton instance
conversation_service = ConversationService()
