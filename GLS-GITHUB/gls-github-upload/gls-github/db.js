/* =============================================
   GLS PLATFORM — db.js
   Supabase database connection
   Phase 4.5 — Save & Fetch Content
   ============================================= */

// ⚠️ REPLACE WITH YOUR SUPABASE CREDENTIALS
// Found in: Supabase → Project Settings → API
const SUPABASE_URL     = 'YOUR_SUPABASE_URL_HERE';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY_HERE';

// Placeholder user ID until auth is built in Phase 12
// This represents the owner/admin account
const PLACEHOLDER_USER_ID = '00000000-0000-0000-0000-000000000001';

let db = null;

function initDB() {
  if (!SUPABASE_URL || SUPABASE_URL === 'YOUR_SUPABASE_URL_HERE') {
    console.warn('[DB] Supabase not configured — running in offline mode. Save/fetch features disabled.');
    return false;
  }
  try {
    const { createClient } = supabase;
    db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('[DB] Supabase connected successfully.');
    return true;
  } catch (e) {
    console.error('[DB] Failed to init Supabase:', e.message);
    return false;
  }
}

/* =============================================
   SAVED CONTENT — WRITE
   ============================================= */
async function saveContent(contentType, title, content) {
  if (!db) {
    showToast('Connect Supabase to enable saving.', 'warn');
    return null;
  }
  try {
    const { data, error } = await db
      .from('saved_content')
      .insert([{
        user_id:      PLACEHOLDER_USER_ID,
        content_type: contentType,
        title:        title || content.substring(0, 60) + '...',
        content:      content,
        created_at:   new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('[DB] saveContent error:', error.message);
      showToast('Save failed: ' + error.message, 'error');
      return null;
    }

    console.log('[DB] Content saved. ID:', data.id);
    showToast('Content saved!', 'success');
    return data;
  } catch (e) {
    console.error('[DB] saveContent exception:', e.message);
    showToast('Save failed. Check console.', 'error');
    return null;
  }
}

/* =============================================
   SAVED CONTENT — READ
   ============================================= */
async function fetchSavedContent() {
  if (!db) return [];
  try {
    const { data, error } = await db
      .from('saved_content')
      .select('*')
      .eq('user_id', PLACEHOLDER_USER_ID)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[DB] fetchSavedContent error:', error.message);
      return [];
    }
    console.log('[DB] Fetched', data.length, 'saved items.');
    return data;
  } catch (e) {
    console.error('[DB] fetchSavedContent exception:', e.message);
    return [];
  }
}

/* =============================================
   SAVED CONTENT — DELETE
   ============================================= */
async function deleteContent(id) {
  if (!db) return false;
  try {
    const { error } = await db
      .from('saved_content')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[DB] deleteContent error:', error.message);
      return false;
    }
    console.log('[DB] Deleted content:', id);
    return true;
  } catch (e) {
    console.error('[DB] deleteContent exception:', e.message);
    return false;
  }
}

/* =============================================
   SAVED CONTENT UI — Render list
   ============================================= */
async function loadSavedContentUI() {
  const container = document.getElementById('saved-content-list');
  const countBadge = document.getElementById('saved-count');
  if (!container) return;

  container.innerHTML = `<div class="sc-loading">
    <div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>
    <span>Loading saved content...</span>
  </div>`;

  if (!db) {
    container.innerHTML = `<div class="sc-empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="32" height="32"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
      <p>Supabase not connected. Add your credentials to <strong>db.js</strong> to enable saving.</p>
    </div>`;
    return;
  }

  const items = await fetchSavedContent();

  if (countBadge) countBadge.textContent = items.length;

  if (!items.length) {
    container.innerHTML = `<div class="sc-empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="32" height="32"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
      <p>No saved content yet. Generate content and click <strong>Save</strong> to store it here.</p>
    </div>`;
    return;
  }

  container.innerHTML = items.map(item => `
    <div class="sc-item" id="sc-${item.id}">
      <div class="sc-item-header">
        <span class="sc-type-badge">${escHtml(item.content_type)}</span>
        <span class="sc-date">${formatDate(item.created_at)}</span>
      </div>
      <div class="sc-title">${escHtml(item.title)}</div>
      <div class="sc-preview">${escHtml(item.content.substring(0, 140))}${item.content.length > 140 ? '...' : ''}</div>
      <div class="sc-actions">
        <button class="copy-btn" onclick="copyFromSaved(${JSON.stringify(item.content)})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          Copy
        </button>
        <button class="copy-btn sc-expand-btn" onclick="expandContent('sc-modal', ${JSON.stringify(item.content)}, ${JSON.stringify(item.title)})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
          View
        </button>
        <button class="copy-btn sc-delete-btn" onclick="deleteSavedItem('${item.id}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
          Delete
        </button>
      </div>
    </div>
  `).join('');
}

async function deleteSavedItem(id) {
  const el = document.getElementById('sc-' + id);
  if (el) { el.style.opacity = '0.4'; el.style.pointerEvents = 'none'; }
  const ok = await deleteContent(id);
  if (ok) {
    if (el) el.remove();
    showToast('Deleted.', 'success');
    const countBadge = document.getElementById('saved-count');
    if (countBadge) countBadge.textContent = Math.max(0, parseInt(countBadge.textContent || '0') - 1);
  } else {
    if (el) { el.style.opacity = '1'; el.style.pointerEvents = 'auto'; }
  }
}

function copyFromSaved(content) {
  navigator.clipboard.writeText(content).then(() => showToast('Copied!', 'success'));
}

function expandContent(modalId, content, title) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  document.getElementById('sc-modal-title').textContent = title;
  document.getElementById('sc-modal-body').textContent = content;
  modal.style.display = 'flex';
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.style.display = 'none';
}

/* =============================================
   TOAST NOTIFICATIONS
   ============================================= */
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:8px;';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  const colors = { success: '#22c55e', error: '#f87171', warn: '#f59e0b' };
  toast.style.cssText = `background:var(--bg-card);border:1px solid ${colors[type] || colors.success};border-left:3px solid ${colors[type] || colors.success};border-radius:8px;padding:10px 16px;font-size:13px;color:var(--text);font-family:var(--font-body);box-shadow:0 4px 16px rgba(0,0,0,0.25);animation:fadeUp .2s ease;max-width:280px;`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300); }, 2500);
}

/* =============================================
   HELPERS
   ============================================= */
function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/* =============================================
   INIT
   ============================================= */
const dbConnected = initDB();

// Expose globally for app.js
window.glsDB = {
  saveContent,
  fetchSavedContent,
  deleteContent,
  loadSavedContentUI,
  showToast,
  dbConnected
};
