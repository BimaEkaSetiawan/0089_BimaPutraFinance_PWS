/**
 * Client Logic Web Chatbot Keuangan — UD. Bima Putra (Bonus PWS 5%-7%)
 * KEAMANAN ANTI-XSS: Seluruh teks pesan user/bot WAJIB dirender menggunakan `textContent`!
 */
(function () {
  'use strict';

  const STORAGE_KEYS = {
    ACCESS: 'bp_pws_access_token',
    REFRESH: 'bp_pws_refresh_token',
    USER: 'bp_pws_owner_user',
  };

  // Elemen DOM
  const loginView = document.getElementById('login-view');
  const chatView = document.getElementById('chat-view');
  const loginForm = document.getElementById('login-form');
  const loginEmail = document.getElementById('login-email');
  const loginPassword = document.getElementById('login-password');
  const loginSubmit = document.getElementById('login-submit');
  const loginAlert = document.getElementById('login-alert');

  const ownerNameEl = document.getElementById('owner-name');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const chatBanner = document.getElementById('chat-banner');
  const chatMessages = document.getElementById('chat-messages');
  const typingIndicator = document.getElementById('typing-indicator');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const charCount = document.getElementById('char-count');
  const sendBtn = document.getElementById('send-btn');
  const promptChips = document.querySelectorAll('.prompt-chip');

  let isSending = false;

  function getStoredAuth() {
    let user = null;
    try {
      const rawUser = localStorage.getItem(STORAGE_KEYS.USER);
      user = rawUser ? JSON.parse(rawUser) : null;
    } catch (_) {
      user = null;
    }
    return {
      accessToken: localStorage.getItem(STORAGE_KEYS.ACCESS) || '',
      refreshToken: localStorage.getItem(STORAGE_KEYS.REFRESH) || '',
      user,
    };
  }

  function saveStoredAuth(accessToken, refreshToken, user) {
    if (accessToken) localStorage.setItem(STORAGE_KEYS.ACCESS, accessToken);
    if (refreshToken) localStorage.setItem(STORAGE_KEYS.REFRESH, refreshToken);
    if (user) localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  }

  function clearStoredAuth() {
    localStorage.removeItem(STORAGE_KEYS.ACCESS);
    localStorage.removeItem(STORAGE_KEYS.REFRESH);
    localStorage.removeItem(STORAGE_KEYS.USER);
  }

  function showLoginAlert(msg) {
    if (!msg) {
      loginAlert.textContent = '';
      loginAlert.classList.add('hidden');
      return;
    }
    loginAlert.textContent = msg;
    loginAlert.classList.remove('hidden');
  }

  function showChatBanner(msg) {
    if (!msg) {
      chatBanner.textContent = '';
      chatBanner.classList.add('hidden');
      return;
    }
    chatBanner.textContent = msg;
    chatBanner.classList.remove('hidden');
  }

  function formatTimeWIB(isoString) {
    if (!isoString) return '';
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return '';
    try {
      return dt.toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (_) {
      return dt.toTimeString().slice(0, 5);
    }
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function clearMessagesContainer() {
    while (chatMessages.firstChild) {
      chatMessages.removeChild(chatMessages.firstChild);
    }
  }

  function renderEmptyState() {
    clearMessagesContainer();
    const box = document.createElement('div');
    box.className = 'empty-state';

    const title = document.createElement('p');
    title.className = 'empty-state-title';
    title.textContent = 'Belum ada riwayat percakapan';

    const desc = document.createElement('p');
    desc.className = 'empty-state-desc';
    desc.textContent =
      'Pilih salah satu tombol pertanyaan cepat di atas atau ketik pertanyaan keuangan UD. Bima Putra di bawah.';

    box.appendChild(title);
    box.appendChild(desc);
    chatMessages.appendChild(box);
  }

  /**
   * Render satu bubble pesan secara aman menggunakan textContent (Anti-XSS).
   */
  function appendMessageBubble({ sender, message, source, createdAt }) {
    const emptyEl = chatMessages.querySelector('.empty-state');
    if (emptyEl) {
      chatMessages.removeChild(emptyEl);
    }

    const isUser = sender === 'USER';
    const row = document.createElement('div');
    row.className = isUser ? 'msg-row msg-user' : 'msg-row msg-bot';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.textContent = String(message || '');
    row.appendChild(bubble);

    const meta = document.createElement('div');
    meta.className = 'msg-meta';

    if (!isUser) {
      const badge = document.createElement('span');
      if (source === 'LLM') {
        badge.className = 'source-badge source-llm';
        badge.textContent = 'AI Gemini · LLM';
      } else {
        badge.className = 'source-badge source-db';
        badge.textContent = 'Data DB · FALLBACK_DB';
      }
      meta.appendChild(badge);
    }

    const timeSpan = document.createElement('span');
    const timeLabel = formatTimeWIB(createdAt);
    timeSpan.textContent = timeLabel ? `${timeLabel} WIB` : 'Baru saja';
    meta.appendChild(timeSpan);

    row.appendChild(meta);
    chatMessages.appendChild(row);
    scrollToBottom();
  }

  /**
   * Coba perbarui accessToken menggunakan refreshToken saat menerima 401.
   */
  async function tryRefreshToken() {
    const { refreshToken } = getStoredAuth();
    if (!refreshToken) return false;

    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) return false;
      const data = await res.json();
      if (!data || !data.accessToken) return false;

      saveStoredAuth(data.accessToken, data.refreshToken || refreshToken, null);
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Wrapper fetch dengan header Bearer JWT + auto-refresh 1x saat 401.
   */
  async function apiRequest(url, options = {}, allowRetry = true) {
    const { accessToken } = getStoredAuth();
    const headers = Object.assign(
      { 'Content-Type': 'application/json' },
      options.headers || {}
    );
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    const res = await fetch(url, Object.assign({}, options, { headers }));

    if (res.status === 401 && allowRetry) {
      const refreshed = await tryRefreshToken();
      if (refreshed) {
        return apiRequest(url, options, false);
      }
      handleSessionExpired();
      throw new Error('SESSION_EXPIRED');
    }

    return res;
  }

  function handleSessionExpired() {
    clearStoredAuth();
    chatView.classList.add('hidden');
    loginView.classList.remove('hidden');
    showLoginAlert('Sesi Anda telah berakhir. Silakan login kembali sebagai Owner.');
  }

  async function loadChatHistory() {
    showChatBanner('');
    try {
      const res = await apiRequest('/api/chat/history', { method: 'GET' });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        showChatBanner(errBody.message || 'Gagal memuat riwayat percakapan.');
        return;
      }

      const items = await res.json();
      clearMessagesContainer();
      if (!Array.isArray(items) || items.length === 0) {
        renderEmptyState();
      } else {
        items.forEach((item) => appendMessageBubble(item));
      }
    } catch (err) {
      if (err && err.message === 'SESSION_EXPIRED') return;
      showChatBanner('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    }
  }

  async function openChatSession() {
    const { user } = getStoredAuth();
    ownerNameEl.textContent = (user && user.nama) || 'Owner';
    loginView.classList.add('hidden');
    chatView.classList.remove('hidden');
    await loadChatHistory();
    chatInput.focus();
  }

  // Event: Login Submit
  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    showLoginAlert('');

    const email = loginEmail.value.trim();
    const password = loginPassword.value;

    if (!email || !password) {
      showLoginAlert('Email dan password wajib diisi.');
      return;
    }

    loginSubmit.disabled = true;
    loginSubmit.textContent = 'Memverifikasi...';

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        showLoginAlert(body.message || 'Login gagal. Periksa email dan password Owner Anda.');
        return;
      }

      saveStoredAuth(body.accessToken, body.refreshToken, body.user);
      loginPassword.value = '';
      await openChatSession();
    } catch (_) {
      showLoginAlert('Gagal menghubungi server API. Pastikan server aktif.');
    } finally {
      loginSubmit.disabled = false;
      loginSubmit.textContent = 'Masuk ke Chatbot';
    }
  });

  // Event: Logout
  logoutBtn.addEventListener('click', function () {
    clearStoredAuth();
    clearMessagesContainer();
    showChatBanner('');
    showLoginAlert('');
    chatView.classList.add('hidden');
    loginView.classList.remove('hidden');
  });

  // Event: Hapus Riwayat
  clearHistoryBtn.addEventListener('click', async function () {
    if (!window.confirm('Hapus seluruh riwayat percakapan chatbot Anda?')) {
      return;
    }
    clearHistoryBtn.disabled = true;
    showChatBanner('');
    try {
      const res = await apiRequest('/api/chat/history', { method: 'DELETE' });
      if (res.ok) {
        renderEmptyState();
      } else {
        const body = await res.json().catch(() => ({}));
        showChatBanner(body.message || 'Gagal menghapus riwayat percakapan.');
      }
    } catch (err) {
      if (err && err.message !== 'SESSION_EXPIRED') {
        showChatBanner('Gagal menghubungi server saat menghapus riwayat.');
      }
    } finally {
      clearHistoryBtn.disabled = false;
    }
  });

  // Update karakter & auto-resize textarea
  function syncTextareaState() {
    const len = chatInput.value.length;
    charCount.textContent = `${len}/500`;
    chatInput.style.height = 'auto';
    chatInput.style.height = `${Math.min(chatInput.scrollHeight, 110)}px`;
  }

  chatInput.addEventListener('input', syncTextareaState);

  chatInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      chatForm.requestSubmit();
    }
  });

  async function sendChatMessage(rawText) {
    if (isSending) return;
    const message = String(rawText || '').trim();
    if (!message) return;

    if (message.length > 500) {
      showChatBanner('Pesan maksimal 500 karakter.');
      return;
    }

    isSending = true;
    sendBtn.disabled = true;
    showChatBanner('');

    appendMessageBubble({
      sender: 'USER',
      message,
      source: 'USER_INPUT',
      createdAt: new Date().toISOString(),
    });

    chatInput.value = '';
    syncTextareaState();
    typingIndicator.classList.remove('hidden');
    scrollToBottom();

    try {
      const res = await apiRequest('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ message }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        showChatBanner(body.message || 'Gagal memproses pertanyaan ke chatbot.');
        return;
      }

      appendMessageBubble({
        sender: 'BOT',
        message: body.reply,
        source: body.source,
        createdAt: body.createdAt,
      });
    } catch (err) {
      if (err && err.message !== 'SESSION_EXPIRED') {
        showChatBanner('Koneksi terputus saat mengirim pesan. Silakan coba lagi.');
      }
    } finally {
      typingIndicator.classList.add('hidden');
      isSending = false;
      sendBtn.disabled = false;
      chatInput.focus();
    }
  }

  // Event: Submit Pesan
  chatForm.addEventListener('submit', function (e) {
    e.preventDefault();
    sendChatMessage(chatInput.value);
  });

  // Event: Quick Prompt Chips
  promptChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      const promptText = chip.getAttribute('data-prompt') || chip.textContent;
      sendChatMessage(promptText);
    });
  });

  // Inisialisasi sesi saat halaman dimuat
  (async function init() {
    const { accessToken, refreshToken } = getStoredAuth();
    if (!accessToken && !refreshToken) {
      loginView.classList.remove('hidden');
      chatView.classList.add('hidden');
      return;
    }

    try {
      const res = await apiRequest('/api/auth/me', { method: 'GET' });
      if (res.ok) {
        const body = await res.json();
        if (body && body.user) {
          saveStoredAuth(null, null, body.user);
        }
        await openChatSession();
      } else {
        handleSessionExpired();
      }
    } catch (err) {
      if (err && err.message !== 'SESSION_EXPIRED') {
        // Bila jaringan lambat saat init, tetap coba buka tampilan chat jika token ada
        await openChatSession();
      }
    }
  })();
})();
