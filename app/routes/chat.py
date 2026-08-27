"""
ConversaAI - Chat API Route Blueprint
======================================
Handles conversational AI interactions, NLP enrichment, conversation memory,
and session management.
"""

import logging
from flask import Blueprint, request, jsonify
from app.services.nlp_service import nlp_service
from app.services.gemini_service import gemini_service
from app.services.conversation_service import conversation_service
from app.models.chat_models import ChatRequestValidator
from app.utils.helpers import error_response, success_response, get_current_timestamp

logger = logging.getLogger(__name__)

chat_bp = Blueprint("chat", __name__, url_prefix="/api")


@chat_bp.route("/chat", methods=["POST"])
def handle_chat():
    """
    Primary conversational endpoint.
    Workflow:
      1. Validate request payload
      2. NLP Preprocessing (normalization, intent detection, topic extraction)
      3. Retrieve conversation history
      4. Append user message to memory
      5. Generate contextual Gemini response
      6. Append assistant message to memory
      7. Return structured JSON payload
    """
    try:
        data = request.get_json(force=True, silent=True)
        if not data:
            return error_response("Invalid or missing JSON payload in request.", 400)
        
        # 1. Validation
        try:
            validated = ChatRequestValidator.validate(data)
        except ValueError as val_err:
            return error_response(str(val_err), 400, error_type="ValidationError")
        
        user_raw_message = validated["message"]
        conversation_id = validated["conversation_id"]

        # 2. NLP Pipeline
        nlp_result = nlp_service.process(user_raw_message)
        normalized_text = nlp_result["normalized_text"]
        intent = nlp_result["intent"]
        topics = nlp_result["topics"]

        # 3. Session & Context Retrieval
        conv = conversation_service.get_or_create_conversation(conversation_id)
        active_conv_id = conv.id
        history = conversation_service.get_conversation_history(active_conv_id, max_turns=8)

        # 4. Save User Message
        conversation_service.add_user_message(
            conversation_id=active_conv_id,
            content=normalized_text,
            intent=intent,
            topics=topics
        )

        # 5. Gemini Generation
        ai_response_text = gemini_service.generate_response(
            user_message=normalized_text,
            history=history,
            intent=intent,
            topics=topics
        )

        # 6. Save Assistant Response
        conversation_service.add_assistant_message(
            conversation_id=active_conv_id,
            content=ai_response_text,
            intent=intent,
            topics=topics
        )

        # 7. Compute updated stats
        stats = conversation_service.get_conversation_stats(active_conv_id)

        # Response payload structured according to specifications
        response_payload = {
            "response": ai_response_text,
            "conversation_id": active_conv_id,
            "intent": intent,
            "topics": topics,
            "timestamp": get_current_timestamp(),
            "stats": stats,
            "nlp": {
                "char_count": nlp_result["char_count"],
                "word_count": nlp_result["word_count"],
                "has_code": nlp_result["has_code"]
            }
        }
        return jsonify(response_payload), 200

    except Exception as err:
        logger.error(f"Unexpected error in /api/chat: {err}", exc_info=True)
        return error_response(
            "Something went wrong while processing your message. Please try again.",
            status_code=500,
            error_type="ServerError"
        )


@chat_bp.route("/conversations", methods=["GET"])
def list_conversations():
    """Retrieve all conversations."""
    conversations = conversation_service.list_conversations()
    return jsonify({
        "conversations": conversations,
        "count": len(conversations),
        "timestamp": get_current_timestamp()
    }), 200


@chat_bp.route("/conversations", methods=["POST"])
def create_conversation():
    """Create a new empty conversation session."""
    conv = conversation_service.get_or_create_conversation()
    return jsonify({
        "conversation_id": conv.id,
        "title": conv.title,
        "created_at": conv.created_at
    }), 201


@chat_bp.route("/conversations/<conversation_id>", methods=["GET"])
def get_conversation(conversation_id: str):
    """Retrieve a specific conversation with full history."""
    conv = conversation_service.get_conversation(conversation_id)
    if not conv:
        return error_response("Conversation not found", 404, error_type="NotFound")
    return jsonify(conv.to_dict()), 200


@chat_bp.route("/conversations/<conversation_id>", methods=["DELETE"])
def delete_conversation(conversation_id: str):
    """Delete a specific conversation session."""
    deleted = conversation_service.delete_conversation(conversation_id)
    if not deleted:
        return error_response("Conversation not found", 404, error_type="NotFound")
    return jsonify({
        "success": True,
        "message": f"Conversation '{conversation_id}' deleted successfully.",
        "conversation_id": conversation_id
    }), 200
