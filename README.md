# ConversaAI — Intelligent Conversational AI Engine

A production-quality full-stack AI Chatbot application built with **HTML5, CSS3, Vanilla JavaScript, Python Flask, Modular NLP Processing, and Google Gemini API**.

---

## 1. Project Overview

**ConversaAI** is a developer-centric conversational intelligence assistant designed to handle technical questions, coding challenges, system architecture discussions, and NLP concepts. The system is architected with strict separation of concerns, keeping API secrets securely on the Flask backend while providing a responsive, state-of-the-art UI with real-time NLP pipeline visualizers and multi-turn conversational context memory.

---

## 2. Features

* **3-Panel SaaS Workspace**: Left conversation history with search & grouping, center chat stream with markdown & code syntax highlighting, collapsible right AI intelligence panel.
* **Modular NLP Engine**: Real-time text normalization, rule/keyword-based intent classification (`technical_question`, `coding_question`, `greeting`, `general_information`), and domain topic extraction (`NLP`, `Flask`, `Python`, `Spark`, `RAG`, `LLM`, `SQL`, etc.).
* **Live Processing Pipeline**: Visual 7-step interactive workflow diagram in the context panel that lights up sequentially during query processing.
* **Rich Markdown & Code Blocks**: Headers, bullet/numbered lists, tables, blockquotes, inline code tags, and syntax-highlighted code blocks with language tags and one-click copy buttons.
* **Multi-Turn Context Memory**: Conversation state maintained across multiple message exchanges.
* **Dark & Light Themes**: Curated color palettes with instant toggle and `localStorage` persistence.
* **Conversation Management**: Create new chats, search conversations, filter by date (Today, Yesterday, Previous), rename, and delete with persistent storage.
* **Robust Error & Security Architecture**: Flask API gateway pattern shielding the Gemini API key, input sanitization, max character limits, and graceful error handling.

---

## 3. Architecture

```text
┌────────────────────────────────────────────────────────┐
│                  ConversaAI Frontend                   │
│         HTML5 • CSS3 • Vanilla JavaScript (ES6)        │
└──────────────────────────┬─────────────────────────────┘
                           │ Fetch API / JSON
                           ▼
┌────────────────────────────────────────────────────────┐
│               Flask REST API Gateway                   │
│        Application Factory • Blueprints • CORS         │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│                   NLP Service                          │
│     Text Cleaning • Intent Detection • Topics          │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│             Conversation Memory Service                │
│            Multi-turn Context & History                │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│                   Gemini Service                       │
│        Contextual Prompting • Google GenAI SDK         │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│                  Google Gemini API                     │
└────────────────────────────────────────────────────────┘
```

---

## 4. Technology Stack

### Frontend
* **HTML5**: Semantic structure, accessibility attributes (ARIA labels, roles).
* **CSS3**: Vanilla CSS variables, glassmorphism, flexbox/grid layout, responsive drawers.
* **Vanilla JavaScript (ES6+)**: Pure JS DOM manipulation, Markdown parser, syntax highlighter, Fetch API, LocalStorage persistence.

### Backend
* **Python 3.11+**
* **Flask 3.0+**: REST API, application factory pattern, Blueprint routing.
* **Flask-CORS**: Cross-origin resource sharing support.
* **python-dotenv**: Environment configuration loader.
* **google-genai / google-generativeai**: Official Google Gemini AI SDK.
* **Gunicorn**: Production WSGI server ready.

---

## 5. Project Structure

```text
conversa-ai/
│
├── app/
│   ├── __init__.py                 # Flask Application Factory
│   ├── config.py                   # Environment & Configuration settings
│   │
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── chat.py                 # /api/chat & /api/conversations endpoints
│   │   └── health.py               # /api/health endpoint
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   ├── nlp_service.py          # Normalization, Intent & Topic extraction
│   │   ├── gemini_service.py       # Google Gemini API client
│   │   └── conversation_service.py # Multi-turn memory & session manager
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   └── chat_models.py          # Message models & request validation
│   │
│   └── utils/
│       ├── __init__.py
│       └── helpers.py              # IDs, timestamps, responses & sanitization
│
├── frontend/
│   ├── index.html                  # Single Page Application
│   ├── css/
│   │   └── style.css               # Design system & dark/light themes
│   └── js/
│       └── app.js                  # Client state, markdown parser, UI events
│
├── run.py                          # Server launcher
├── app.py                          # WSGI entry point
├── .env.example                    # Example environment template
├── .env                            # Active environment variables (git-ignored)
├── .gitignore                      # Git ignore rules
├── requirements.txt                # Python dependencies
└── README.md                       # Documentation
```

---

## 6. Installation & Setup

### Prerequisites
* Python 3.11 or higher
* Google Gemini API Key ([Get one for free at Google AI Studio](https://aistudio.google.com/app/apikey))

### 1. Clone the repository
```bash
git clone <repository-url>
cd conversa-ai
```

### 2. Create and activate a virtual environment
**Windows (PowerShell/CMD):**
```powershell
python -m venv venv
venv\Scripts\activate
```

**macOS / Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

---

## 7. Gemini API & Environment Configuration

Copy `.env.example` to create your `.env` file:
```bash
cp .env.example .env
```

Edit `.env` and provide your Google Gemini API Key:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
FLASK_ENV=development
FLASK_DEBUG=True
PORT=5000
HOST=0.0.0.0
GEMINI_MODEL=gemini-2.5-flash
MAX_HISTORY_TURNS=10
```

---

## 8. Running the Application

### Development Mode (Flask Built-in Server)
```bash
python run.py
```
Open your browser and navigate to:
```text
http://localhost:5000
```

### Production Mode (Gunicorn - Linux/macOS)
```bash
gunicorn -w 4 -b 0.0.0.0:5000 run:app
```

---

## 9. API Reference

### 1. Health Check
* **Endpoint**: `GET /api/health`
* **Description**: Verifies server health and Gemini API connectivity.
* **Sample Response**:
```json
{
  "status": "healthy",
  "gemini": "connected",
  "version": "1.0.0",
  "service": "ConversaAI",
  "timestamp": "2026-08-25T09:50:00Z",
  "details": {
    "connected": true,
    "model": "gemini-2.5-flash",
    "status": "connected"
  }
}
```

### 2. Send Message
* **Endpoint**: `POST /api/chat`
* **Description**: Processes user input through NLP pipeline, retrieves conversation history, and queries Gemini.
* **Sample Request**:
```json
{
  "message": "Explain how RAG works with an architecture diagram and practical example.",
  "conversation_id": "conv_9f81a7b2"
}
```
* **Sample Response**:
```json
{
  "response": "### Retrieval-Augmented Generation (RAG)\n\nRAG combines information retrieval with large language models...",
  "conversation_id": "conv_9f81a7b2",
  "intent": "technical_question",
  "topics": ["RAG", "LLM", "AI"],
  "stats": {
    "total": 2,
    "user": 1,
    "assistant": 1
  },
  "nlp": {
    "char_count": 78,
    "word_count": 10,
    "has_code": false
  },
  "timestamp": "2026-08-25T09:50:05Z"
}
```

### 3. List Conversations
* **Endpoint**: `GET /api/conversations`

### 4. Delete Conversation
* **Endpoint**: `DELETE /api/conversations/<conversation_id>`

---

## 10. Security Notes

1. **API Key Isolation**: The `GEMINI_API_KEY` is exclusively accessed server-side in `app/services/gemini_service.py` and never sent to or exposed in the frontend client.
2. **Input Validation**: All incoming requests are strictly validated for length (max 10,000 chars), null bytes, and malicious payloads.
3. **CORS Hardening**: Flask-CORS is enabled for controlled origin access.

---

## 11. Troubleshooting

| Issue | Solution |
|---|---|
| **"Gemini API Key Required"** | Ensure `GEMINI_API_KEY` is configured in `.env` without quotes and valid from Google AI Studio. |
| **"google-genai SDK not found"** | Run `pip install google-genai` or `pip install google-generativeai`. |
| **Port 5000 in use** | Change `PORT=5001` in `.env` or run with `PORT=5001 python run.py`. |
| **CORS errors in development** | Flask-CORS is enabled by default in `app/__init__.py`. |

---

## 12. License

MIT License — Built for AI/ML Portfolios, NLP demonstrations, and high-performance developer workflows.
