/**
 * ConversaAI — Frontend Application Logic
 * ========================================
 * Pure Vanilla JavaScript (ES6+) implementation.
 * Communicates strictly via Flask REST API endpoints.
 */

(function () {
  "use strict";

  // =========================================================================
  // State Management
  // =========================================================================
  const state = {
    currentConversationId: null,
    conversations: [],
    isGenerating: false,
    theme: localStorage.getItem("conversa_theme") || "dark",
    stats: { total: 0, user: 0, assistant: 0 },
    lastUserPrompt: "",
    selectedModel: "gemini-2.5-flash"
  };

  // DOM Elements Cache
  const DOM = {
    appLayout: document.getElementById("appLayout"),
    sidebarLeft: document.getElementById("sidebarLeft"),
    sidebarRight: document.getElementById("sidebarRight"),
    sidebarOverlay: document.getElementById("sidebarOverlay"),
    btnToggleLeftSidebar: document.getElementById("btnToggleLeftSidebar"),
    btnCloseContext: document.getElementById("btnCloseContext"),
    btnToggleContext: document.getElementById("btnToggleContext"),
    btnNewChat: document.getElementById("btnNewChat"),
    btnClearChat: document.getElementById("btnClearChat"),
    btnThemeToggle: document.getElementById("btnThemeToggle"),
    themeText: document.getElementById("themeText"),
    btnOpenSettings: document.getElementById("btnOpenSettings"),
    btnCloseSettings: document.getElementById("btnCloseSettings"),
    btnDismissSettings: document.getElementById("btnDismissSettings"),
    settingsModal: document.getElementById("settingsModal"),
    settingModelSelect: document.getElementById("settingModelSelect"),
    
    // Conversation Viewport
    chatViewport: document.getElementById("chatViewport"),
    welcomeScreen: document.getElementById("welcomeScreen"),
    messagesContainer: document.getElementById("messagesContainer"),
    thinkingIndicator: document.getElementById("thinkingIndicator"),
    
    // Composer
    chatForm: document.getElementById("chatForm"),
    messageInput: document.getElementById("messageInput"),
    btnSendMessage: document.getElementById("btnSendMessage"),
    charCounter: document.getElementById("charCounter"),
    btnAttachment: document.getElementById("btnAttachment"),
    btnMicrophone: document.getElementById("btnMicrophone"),
    
    // Search & Sidebar lists
    conversationSearchInput: document.getElementById("conversationSearchInput"),
    listToday: document.getElementById("listToday"),
    listYesterday: document.getElementById("listYesterday"),
    listPrevious: document.getElementById("listPrevious"),
    groupToday: document.getElementById("groupToday"),
    groupYesterday: document.getElementById("groupYesterday"),
    groupPrevious: document.getElementById("groupPrevious"),

    // Context & Intelligence Panel
    metaIntentBadge: document.getElementById("metaIntentBadge"),
    metaIntentDesc: document.getElementById("metaIntentDesc"),
    metaTopicsList: document.getElementById("metaTopicsList"),
    topicCountBadge: document.getElementById("topicCountBadge"),
    statTotalMessages: document.getElementById("statTotalMessages"),
    statUserMessages: document.getElementById("statUserMessages"),
    statAiMessages: document.getElementById("statAiMessages"),
    metaModelName: document.getElementById("metaModelName"),
    metaModelStatus: document.getElementById("metaModelStatus"),
    headerConnectionBadge: document.getElementById("headerConnectionBadge"),
    connectionStatusText: document.getElementById("connectionStatusText"),
    pipelineFlow: document.getElementById("pipelineFlow"),
    pipelineLiveTag: document.getElementById("pipelineLiveTag"),
    
    // Toast Container
    toastContainer: document.getElementById("toastContainer")
  };

  // =========================================================================
  // Initialisation
  // =========================================================================
  function init() {
    applyTheme(state.theme);
    loadSavedConversations();
    setupEventListeners();
    checkBackendHealth();
    startNewConversation(false);
  }

  // =========================================================================
  // Theme Management
  // =========================================================================
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("conversa_theme", theme);
    if (DOM.themeText) {
      DOM.themeText.textContent = theme === "dark" ? "Light" : "Dark";
    }
  }

  function toggleTheme() {
    const nextTheme = state.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    showToast(`Switched to ${nextTheme} theme`, "info");
  }

  // =========================================================================
  // Backend Diagnostics & Health Check
  // =========================================================================
  async function checkBackendHealth() {
    try {
      const response = await fetch("/api/health");
      if (response.ok) {
        const data = await response.json();
        const isConnected = data.gemini === "connected";
        updateConnectionStatus(isConnected, data.details?.model || "Gemini 2.5");
      } else {
        updateConnectionStatus(false, "Offline");
      }
    } catch (err) {
      console.warn("Backend health check warning:", err);
      updateConnectionStatus(false, "Offline");
    }
  }

  function updateConnectionStatus(connected, modelName) {
    if (DOM.connectionStatusText) {
      DOM.connectionStatusText.textContent = connected ? "Gemini Connected" : "Connecting...";
    }
    if (DOM.metaModelStatus) {
      DOM.metaModelStatus.textContent = connected ? "Connected" : "Standby";
    }
    if (DOM.metaModelName && modelName) {
      DOM.metaModelName.textContent = modelName;
    }
    const dot = DOM.headerConnectionBadge?.querySelector(".pulse-dot");
    if (dot) {
      dot.style.backgroundColor = connected ? "var(--success)" : "var(--warning)";
    }
  }

  // =========================================================================
  // Conversation & LocalStorage Management
  // =========================================================================
  function loadSavedConversations() {
    try {
      const saved = localStorage.getItem("conversa_conversations");
      if (saved) {
        state.conversations = JSON.parse(saved);
      }
    } catch (e) {
      console.error("Error reading localStorage:", e);
      state.conversations = [];
    }
    renderConversationsList();
  }

  function saveConversationsToStorage() {
    try {
      localStorage.setItem("conversa_conversations", JSON.stringify(state.conversations));
    } catch (e) {
      console.error("Error saving to localStorage:", e);
    }
    renderConversationsList();
  }

  function startNewConversation(focusInput = true) {
    const newId = "conv_" + Math.random().toString(36).substring(2, 11);
    state.currentConversationId = newId;
    state.stats = { total: 0, user: 0, assistant: 0 };
    
    // Reset UI
    DOM.messagesContainer.innerHTML = "";
    DOM.welcomeScreen.style.display = "flex";
    updateContextStats();
    resetIntelligencePanel();
    
    // Close mobile drawers
    closeMobileDrawers();

    if (focusInput && DOM.messageInput) {
      DOM.messageInput.focus();
    }
    renderConversationsList();
  }

  function renderConversationsList(filterQuery = "") {
    const q = filterQuery.toLowerCase().trim();
    const filtered = state.conversations.filter(c => 
      !q || (c.title && c.title.toLowerCase().includes(q))
    );

    DOM.listToday.innerHTML = "";
    DOM.listYesterday.innerHTML = "";
    DOM.listPrevious.innerHTML = "";

    const now = new Date();
    const todayStr = now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = yesterday.toDateString();

    let countToday = 0, countYesterday = 0, countPrevious = 0;

    filtered.forEach(conv => {
      const itemDate = new Date(conv.updatedAt || conv.createdAt || Date.now()).toDateString();
      const el = createConversationItemElement(conv);

      if (itemDate === todayStr) {
        DOM.listToday.appendChild(el);
        countToday++;
      } else if (itemDate === yesterdayStr) {
        DOM.listYesterday.appendChild(el);
        countYesterday++;
      } else {
        DOM.listPrevious.appendChild(el);
        countPrevious++;
      }
    });

    DOM.groupToday.style.display = countToday > 0 ? "flex" : "none";
    DOM.groupYesterday.style.display = countYesterday > 0 ? "flex" : "none";
    DOM.groupPrevious.style.display = countPrevious > 0 ? "flex" : "none";
  }

  function createConversationItemElement(conv) {
    const item = document.createElement("div");
    item.className = "conversation-item" + (conv.id === state.currentConversationId ? " active" : "");
    item.dataset.id = conv.id;

    item.innerHTML = `
      <div class="item-main">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <span class="item-title" title="${escapeHtml(conv.title)}">${escapeHtml(conv.title)}</span>
      </div>
      <div class="item-actions">
        <button class="item-action-btn btn-rename" title="Rename Conversation" aria-label="Rename">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 20h9"></path>
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
          </svg>
        </button>
        <button class="item-action-btn btn-delete" title="Delete Conversation" aria-label="Delete">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    `;

    // Click item to load
    item.querySelector(".item-main").addEventListener("click", () => {
      loadConversation(conv.id);
    });

    // Rename item
    item.querySelector(".btn-rename").addEventListener("click", (e) => {
      e.stopPropagation();
      renameConversation(conv.id);
    });

    // Delete item
    item.querySelector(".btn-delete").addEventListener("click", (e) => {
      e.stopPropagation();
      deleteConversation(conv.id);
    });

    return item;
  }

  function renameConversation(convId) {
    const conv = state.conversations.find(c => c.id === convId);
    if (!conv) return;

    const currentTitle = conv.title || "Conversation";
    const newTitle = window.prompt("Enter new title for conversation:", currentTitle);
    if (newTitle !== null && newTitle.trim() !== "") {
      conv.title = newTitle.trim();
      conv.updatedAt = new Date().toISOString();
      saveConversationsToStorage();
      showToast("Conversation renamed", "success");
    }
  }

  function loadConversation(convId) {
    const conv = state.conversations.find(c => c.id === convId);
    if (!conv) return;

    state.currentConversationId = conv.id;
    DOM.messagesContainer.innerHTML = "";
    DOM.welcomeScreen.style.display = (conv.messages && conv.messages.length > 0) ? "none" : "flex";

    if (conv.messages) {
      conv.messages.forEach(msg => {
        renderMessageBubble(msg.role, msg.content, msg.timestamp, false);
      });
      state.stats = {
        total: conv.messages.length,
        user: conv.messages.filter(m => m.role === "user").length,
        assistant: conv.messages.filter(m => m.role === "assistant").length
      };
    } else {
      state.stats = { total: 0, user: 0, assistant: 0 };
    }

    updateContextStats();
    if (conv.lastIntent) {
      updateIntelligencePanel(conv.lastIntent, conv.lastTopics || []);
    }

    renderConversationsList();
    closeMobileDrawers();
    scrollToBottom();
  }

  function deleteConversation(convId) {
    state.conversations = state.conversations.filter(c => c.id !== convId);
    saveConversationsToStorage();
    
    // Also notify backend
    fetch(`/api/conversations/${convId}`, { method: "DELETE" }).catch(() => {});

    if (state.currentConversationId === convId) {
      startNewConversation(false);
    }
    showToast("Conversation deleted", "info");
  }

  // =========================================================================
  // Chat & Messaging Logic
  // =========================================================================
  async function sendMessage(text) {
    const prompt = (text || DOM.messageInput.value).trim();
    if (!prompt || state.isGenerating) return;

    state.lastUserPrompt = prompt;
    DOM.messageInput.value = "";
    updateCharCounter();
    autoResizeTextarea();

    // Hide welcome screen
    DOM.welcomeScreen.style.display = "none";

    // Append User Message to UI
    const userTimestamp = formatHumanTime();
    renderMessageBubble("user", prompt, userTimestamp, true);

    // Save message locally
    recordMessageInConversation("user", prompt, userTimestamp);

    // Enter Generating / Thinking State
    setGeneratingState(true);
    triggerPipelineAnimation();

    try {
      const payload = {
        message: prompt,
        conversation_id: state.currentConversationId
      };

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok || !data.success && data.error) {
        const errorMsg = data.error?.message || "Failed to generate AI response. Please check server logs.";
        renderAiErrorMessage(errorMsg);
        showToast("Error communicating with AI service", "error");
      } else {
        const aiResponseText = data.response || "No response received.";
        const aiTimestamp = formatHumanTime();
        
        renderMessageBubble("assistant", aiResponseText, aiTimestamp, true);
        recordMessageInConversation("assistant", aiResponseText, aiTimestamp, data.intent, data.topics);
        
        // Update AI Intelligence Panel
        updateIntelligencePanel(data.intent, data.topics || []);
      }
    } catch (networkErr) {
      console.error("Fetch error:", networkErr);
      renderAiErrorMessage("Network error: Could not connect to ConversaAI backend.");
      showToast("Network connection error", "error");
    } finally {
      setGeneratingState(false);
      resetPipelineHighlight();
    }
  }

  function recordMessageInConversation(role, content, timestamp, intent, topics) {
    let conv = state.conversations.find(c => c.id === state.currentConversationId);
    if (!conv) {
      // Derive dynamic title from first user message
      const title = content.length > 32 ? content.substring(0, 32) + "..." : content;
      conv = {
        id: state.currentConversationId,
        title: title,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
        lastIntent: intent,
        lastTopics: topics
      };
      state.conversations.unshift(conv);
    }

    conv.updatedAt = new Date().toISOString();
    if (intent) conv.lastIntent = intent;
    if (topics) conv.lastTopics = topics;
    
    conv.messages.push({ role, content, timestamp });

    // Update Stats
    state.stats.total++;
    if (role === "user") state.stats.user++;
    if (role === "assistant") state.stats.assistant++;
    updateContextStats();

    saveConversationsToStorage();
  }

  function setGeneratingState(isGenerating) {
    state.isGenerating = isGenerating;
    DOM.btnSendMessage.disabled = isGenerating;
    DOM.thinkingIndicator.style.display = isGenerating ? "flex" : "none";
    if (isGenerating) {
      scrollToBottom();
    }
  }

  // =========================================================================
  // Rendering Message Bubbles & Markdown
  // =========================================================================
  function renderMessageBubble(role, rawContent, timestamp, shouldScroll = true) {
    const row = document.createElement("div");
    row.className = `message-row ${role === "user" ? "user-row" : "ai-row"}`;

    if (role === "user") {
      row.innerHTML = `
        <div class="message-bubble-wrapper">
          <div class="message-bubble">${escapeHtml(rawContent).replace(/\n/g, "<br>")}</div>
          <div class="message-meta">
            <span>${timestamp}</span>
            <span>• You</span>
          </div>
        </div>
        <div class="message-avatar user-avatar" title="You">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
        </div>
      `;
    } else {
      const renderedHtml = parseMarkdown(rawContent);
      row.innerHTML = `
        <div class="message-avatar ai-avatar" title="ConversaAI">✦</div>
        <div class="message-bubble-wrapper">
          <div class="message-bubble">${renderedHtml}</div>
          <div class="ai-actions-toolbar">
            <button class="action-pill-btn btn-copy-msg" title="Copy Response">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span>Copy</span>
            </button>
            <button class="action-pill-btn btn-regen-msg" title="Regenerate Response">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
              <span>Regenerate</span>
            </button>
            <button class="action-pill-btn btn-like-msg" title="Helpful">👍</button>
            <button class="action-pill-btn btn-dislike-msg" title="Not Helpful">👎</button>
          </div>
          <div class="message-meta">
            <span>✦ ConversaAI</span>
            <span>• ${timestamp}</span>
          </div>
        </div>
      `;

      // Attach event listeners to AI response buttons
      const btnCopy = row.querySelector(".btn-copy-msg");
      btnCopy.addEventListener("click", () => {
        navigator.clipboard.writeText(rawContent);
        showToast("Response copied to clipboard", "success");
      });

      const btnRegen = row.querySelector(".btn-regen-msg");
      btnRegen.addEventListener("click", () => {
        if (state.lastUserPrompt) {
          sendMessage(state.lastUserPrompt);
        }
      });

      const btnLike = row.querySelector(".btn-like-msg");
      const btnDislike = row.querySelector(".btn-dislike-msg");

      btnLike.addEventListener("click", () => {
        btnLike.classList.toggle("active-like");
        btnDislike.classList.remove("active-dislike");
        showToast("Thanks for your feedback!", "info");
      });

      btnDislike.addEventListener("click", () => {
        btnDislike.classList.toggle("active-dislike");
        btnLike.classList.remove("active-like");
        showToast("Feedback recorded", "info");
      });

      // Attach copy listeners to embedded code blocks
      row.querySelectorAll(".btn-copy-code").forEach(btn => {
        btn.addEventListener("click", () => {
          const codeEl = btn.closest(".code-block-container").querySelector("pre code");
          if (codeEl) {
            navigator.clipboard.writeText(codeEl.innerText);
            btn.classList.add("copied");
            btn.innerHTML = `✓ Copied`;
            setTimeout(() => {
              btn.classList.remove("copied");
              btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg> Copy`;
            }, 2000);
          }
        });
      });
    }

    DOM.messagesContainer.appendChild(row);
    if (shouldScroll) {
      scrollToBottom();
    }
  }

  function renderAiErrorMessage(errorText) {
    const row = document.createElement("div");
    row.className = "message-row ai-row";
    row.innerHTML = `
      <div class="message-avatar ai-avatar" style="background: var(--danger);">!</div>
      <div class="message-bubble-wrapper">
        <div class="message-bubble" style="border-color: rgba(239, 68, 68, 0.3);">
          <p style="color: var(--danger); font-weight: 600;">⚠️ Error</p>
          <p>${escapeHtml(errorText)}</p>
        </div>
        <div class="message-meta">
          <span>${formatHumanTime()}</span>
        </div>
      </div>
    `;
    DOM.messagesContainer.appendChild(row);
    scrollToBottom();
  }

  // =========================================================================
  // Custom Markdown & Code Syntax Highlighter Parser
  // =========================================================================
  function parseMarkdown(text) {
    if (!text) return "";

    // 1. Extract and format multi-line Code Blocks
    const codeBlocks = [];
    let formatted = text.replace(/```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g, (match, lang, code) => {
      const language = lang.trim() || "code";
      const highlightedCode = highlightCodeSyntax(code.trim(), language);
      const placeholder = `__CODE_BLOCK_${codeBlocks.length}__`;
      
      const blockHtml = `
        <div class="code-block-container">
          <div class="code-header">
            <span class="code-lang">${escapeHtml(language)}</span>
            <button class="btn-copy-code" title="Copy code">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              Copy
            </button>
          </div>
          <pre><code class="language-${escapeHtml(language)}">${highlightedCode}</code></pre>
        </div>
      `;
      codeBlocks.push(blockHtml);
      return placeholder;
    });

    // 2. Escape HTML
    formatted = escapeHtml(formatted);

    // 3. Parse Markdown Tables
    formatted = parseMarkdownTables(formatted);

    // 4. Links: [text](url)
    formatted = formatted.replace(/\[([^\]]+)\]\((https?:\/\/[^\s\)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="chat-link">$1</a>');

    // 5. Inline Code `code`
    formatted = formatted.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');

    // 6. Headers
    formatted = formatted.replace(/^#### (.*$)/gim, '<h4>$1</h4>');
    formatted = formatted.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    formatted = formatted.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    formatted = formatted.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    // 7. Horizontal Rules
    formatted = formatted.replace(/^(\*{3,}|-{3,}|_{3,})$/gim, '<hr class="chat-divider">');

    // 8. Bold, Italics, Strikethrough
    formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    formatted = formatted.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    formatted = formatted.replace(/_([^_]+)_/g, '<em>$1</em>');

    // 9. Blockquotes
    formatted = formatted.replace(/^\&gt;\s?(.*$)/gim, '<blockquote>$1</blockquote>');
    formatted = formatted.replace(/^\>\s?(.*$)/gim, '<blockquote>$1</blockquote>');

    // 10. Lists (Unordered and Ordered)
    formatted = parseLists(formatted);

    // 11. Paragraphs & Linebreaks
    const paragraphs = formatted.split(/\n\n+/);
    formatted = paragraphs.map(p => {
      p = p.trim();
      if (!p) return "";
      if (
        p.startsWith("<h") ||
        p.startsWith("<ul") ||
        p.startsWith("<ol") ||
        p.startsWith("<div class=\"table-container\"") ||
        p.startsWith("<table") ||
        p.startsWith("<blockquote") ||
        p.startsWith("<hr") ||
        p.startsWith("__CODE_BLOCK_")
      ) {
        return p;
      }
      return `<p>${p.replace(/\n/g, "<br>")}</p>`;
    }).join("");

    // 12. Restore code blocks
    codeBlocks.forEach((block, idx) => {
      formatted = formatted.replace(`__CODE_BLOCK_${idx}__`, block);
    });

    return formatted;
  }

  function parseMarkdownTables(text) {
    const tableRegex = /((?:\|[^\n]+\|\r?\n)+)/g;
    return text.replace(tableRegex, (tableText) => {
      const lines = tableText.trim().split(/\r?\n/).filter(l => l.trim().startsWith("|"));
      if (lines.length < 2) return tableText;

      const headerLine = lines[0];
      const separatorLine = lines[1];
      if (!separatorLine.includes("-")) return tableText;

      const headers = headerLine.split("|").map(s => s.trim()).filter((s, i, a) => i > 0 && i < a.length - 1);
      const rows = lines.slice(2).map(line => {
        return line.split("|").map(s => s.trim()).filter((s, i, a) => i > 0 && i < a.length - 1);
      });

      let html = '<div class="table-container"><table class="chat-table"><thead><tr>';
      headers.forEach(h => {
        html += `<th>${h}</th>`;
      });
      html += '</tr></thead><tbody>';

      rows.forEach(r => {
        html += '<tr>';
        r.forEach(cell => {
          html += `<td>${cell}</td>`;
        });
        html += '</tr>';
      });

      html += '</tbody></table></div>';
      return html;
    });
  }

  function parseLists(text) {
    // Unordered lists
    text = text.replace(/^[\*\-]\s+(.+)$/gim, '<li class="chat-li">$1</li>');
    text = text.replace(/((?:<li class="chat-li">.*?<\/li>\s*)+)/gim, '<ul class="chat-ul">$1</ul>');

    // Ordered lists
    text = text.replace(/^\d+\.\s+(.+)$/gim, '<li class="chat-oli">$1</li>');
    text = text.replace(/((?:<li class="chat-oli">.*?<\/li>\s*)+)/gim, '<ol class="chat-ol">$1</ol>');

    return text;
  }

  function highlightCodeSyntax(code, lang) {
    let escaped = escapeHtml(code);

    // Highlighting rules for Python, JS, SQL, HTML, etc.
    const keywords = /\b(def|class|import|from|return|if|else|elif|for|while|try|except|finally|async|await|const|let|var|function|new|export|default|SELECT|INSERT|UPDATE|DELETE|FROM|WHERE|JOIN|GROUP BY|ORDER BY|CREATE|TABLE|DATABASE|INDEX|null|undefined|True|False|None)\b/g;
    const strings = /(&quot;.*?&quot;|&#039;.*?&#039;|`.*?`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
    const comments = /(#.*?$|\/\/.*?$|\/\*[\s\S]*?\*\/)/gm;
    const numbers = /\b(\d+(\.\d+)?)\b/g;
    const functions = /\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\()/g;

    escaped = escaped.replace(comments, '<span class="syn-comment">$1</span>');
    escaped = escaped.replace(strings, '<span class="syn-string">$1</span>');
    escaped = escaped.replace(keywords, '<span class="syn-keyword">$1</span>');
    escaped = escaped.replace(functions, '<span class="syn-func">$1</span>');
    escaped = escaped.replace(numbers, '<span class="syn-number">$1</span>');

    return escaped;
  }

  // =========================================================================
  // NLP Intelligence Panel & Animated Pipeline
  // =========================================================================
  function updateIntelligencePanel(intent, topics) {
    if (DOM.metaIntentBadge) {
      DOM.metaIntentBadge.textContent = intent || "general_information";
      if (intent === "coding_question") {
        DOM.metaIntentBadge.style.color = "#fbbf24";
      } else if (intent === "technical_question") {
        DOM.metaIntentBadge.style.color = "var(--accent-primary)";
      } else {
        DOM.metaIntentBadge.style.color = "var(--text-secondary)";
      }
    }

    if (DOM.metaTopicsList) {
      DOM.metaTopicsList.innerHTML = "";
      const topicArray = (topics && topics.length > 0) ? topics : ["General AI"];
      topicArray.forEach(t => {
        const pill = document.createElement("span");
        pill.className = "topic-tag";
        pill.textContent = t;
        DOM.metaTopicsList.appendChild(pill);
      });
      if (DOM.topicCountBadge) {
        DOM.topicCountBadge.textContent = `${topicArray.length} detected`;
      }
    }
  }

  function resetIntelligencePanel() {
    updateIntelligencePanel("technical_question", ["NLP", "Flask", "Python", "AI"]);
  }

  function updateContextStats() {
    if (DOM.statTotalMessages) DOM.statTotalMessages.textContent = state.stats.total;
    if (DOM.statUserMessages) DOM.statUserMessages.textContent = state.stats.user;
    if (DOM.statAiMessages) DOM.statAiMessages.textContent = state.stats.assistant;
  }

  function triggerPipelineAnimation() {
    const steps = DOM.pipelineFlow?.querySelectorAll(".pipeline-step");
    if (!steps) return;

    if (DOM.pipelineLiveTag) {
      DOM.pipelineLiveTag.textContent = "Processing...";
      DOM.pipelineLiveTag.style.background = "rgba(99, 102, 241, 0.2)";
      DOM.pipelineLiveTag.style.color = "var(--accent-primary)";
    }

    steps.forEach((step, idx) => {
      setTimeout(() => {
        steps.forEach(s => s.classList.remove("active"));
        step.classList.add("active");
      }, idx * 180);
    });
  }

  function resetPipelineHighlight() {
    const steps = DOM.pipelineFlow?.querySelectorAll(".pipeline-step");
    if (!steps) return;

    setTimeout(() => {
      steps.forEach(s => {
        s.classList.remove("active");
        s.classList.add("completed");
      });
      if (DOM.pipelineLiveTag) {
        DOM.pipelineLiveTag.textContent = "Complete";
        DOM.pipelineLiveTag.style.background = "rgba(16, 185, 129, 0.15)";
        DOM.pipelineLiveTag.style.color = "var(--success)";
      }
    }, 400);
  }

  // =========================================================================
  // Event Listeners & Interactions
  // =========================================================================
  function setupEventListeners() {
    // Form Submit
    DOM.chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      sendMessage();
    });

    // Textarea Keydown (Enter -> Send, Shift+Enter -> Newline)
    DOM.messageInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    // Textarea Auto Resize & Char Counter
    DOM.messageInput.addEventListener("input", () => {
      autoResizeTextarea();
      updateCharCounter();
    });

    // New Chat Button
    DOM.btnNewChat.addEventListener("click", () => {
      startNewConversation(true);
      showToast("Started new conversation", "info");
    });

    // Clear Chat Button
    DOM.btnClearChat.addEventListener("click", () => {
      if (confirm("Are you sure you want to clear current messages?")) {
        startNewConversation(true);
      }
    });

    // Theme Toggle
    DOM.btnThemeToggle.addEventListener("click", toggleTheme);

    // Sidebar Left Mobile Toggle
    DOM.btnToggleLeftSidebar.addEventListener("click", () => {
      DOM.sidebarLeft.classList.toggle("open");
      DOM.sidebarOverlay.classList.toggle("active");
    });

    // Sidebar Right Context Toggle
    DOM.btnToggleContext.addEventListener("click", () => {
      if (window.innerWidth <= 1100) {
        DOM.sidebarRight.classList.toggle("open");
        DOM.sidebarOverlay.classList.toggle("active");
      } else {
        DOM.sidebarRight.classList.toggle("collapsed");
      }
    });

    DOM.btnCloseContext.addEventListener("click", () => {
      if (window.innerWidth <= 1100) {
        DOM.sidebarRight.classList.remove("open");
        DOM.sidebarOverlay.classList.remove("active");
      } else {
        DOM.sidebarRight.classList.add("collapsed");
      }
    });

    // Overlay Click closes all drawers
    DOM.sidebarOverlay.addEventListener("click", closeMobileDrawers);

    // Search input filtering
    DOM.conversationSearchInput.addEventListener("input", (e) => {
      renderConversationsList(e.target.value);
    });

    // Suggestion Cards Clicking
    document.querySelectorAll(".suggestion-card").forEach(card => {
      card.addEventListener("click", () => {
        const prompt = card.dataset.prompt;
        if (prompt) {
          DOM.messageInput.value = prompt;
          sendMessage(prompt);
        }
      });
    });

    // Simulated Mic & Attachment buttons
    DOM.btnAttachment.addEventListener("click", () => {
      showToast("Attachment support: Context upload enabled", "info");
    });

    DOM.btnMicrophone.addEventListener("click", () => {
      showToast("Voice input active (Simulated)", "info");
    });

    // Settings Modal
    DOM.btnOpenSettings.addEventListener("click", () => {
      DOM.settingsModal.style.display = "flex";
    });

    const closeSettings = () => { DOM.settingsModal.style.display = "none"; };
    DOM.btnCloseSettings.addEventListener("click", closeSettings);
    DOM.btnDismissSettings.addEventListener("click", closeSettings);
    DOM.settingsModal.addEventListener("click", (e) => {
      if (e.target === DOM.settingsModal) closeSettings();
    });

    DOM.settingModelSelect.addEventListener("change", (e) => {
      state.selectedModel = e.target.value;
      if (DOM.metaModelName) DOM.metaModelName.textContent = e.target.options[e.target.selectedIndex].text.split(" ")[0] + " " + e.target.options[e.target.selectedIndex].text.split(" ")[1];
      showToast(`AI Model set to ${e.target.value}`, "info");
    });
  }

  // =========================================================================
  // Helpers
  // =========================================================================
  function autoResizeTextarea() {
    DOM.messageInput.style.height = "auto";
    DOM.messageInput.style.height = Math.min(DOM.messageInput.scrollHeight, 160) + "px";
  }

  function updateCharCounter() {
    const len = DOM.messageInput.value.length;
    DOM.charCounter.textContent = `${len} / 4000`;
  }

  function closeMobileDrawers() {
    DOM.sidebarLeft.classList.remove("open");
    DOM.sidebarRight.classList.remove("open");
    DOM.sidebarOverlay.classList.remove("active");
  }

  function scrollToBottom() {
    setTimeout(() => {
      DOM.chatViewport.scrollTop = DOM.chatViewport.scrollHeight;
    }, 50);
  }

  function formatHumanTime() {
    const d = new Date();
    let hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
  }

  function escapeHtml(str) {
    if (!str) return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function showToast(message, type = "info") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let icon = "ℹ️";
    if (type === "success") icon = "✓";
    if (type === "error") icon = "✕";

    toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
    DOM.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }

  // Export App
  window.ConversaApp = { init };

  // Run on DOM Content Loaded
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
