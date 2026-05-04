/* GLS PLATFORM — app.js — Phase 4 */

let currentMode = "general";
let isGenerating = false;
let currentTheme = "dark";
let currentLang = "en";
let sidebarOpen = true;

const systemPrompts = {
  general: "You are GLS Platform AI — a smart, professional business assistant for insurance agents and small business owners. Help with social media content, emails, sales scripts, business writing, and general questions. Be clear, professional, and actionable. Use line breaks for readability. Include hashtags when writing social media content.",
  insurance: "You are GLS Platform AI — an expert life insurance assistant for licensed insurance agents. You know Term, Whole Life, IUL, Final Expense, Annuities, Medicare Supplements. Carriers: Mutual of Omaha, Transamerica, National Life Group, Americo, Corebridge, Liberty Bankers, American Amicable, Foresters, North American, Athene, UnitedHealthcare, Aetna, Cigna, Humana, Oscar Health. Write specific scripts, objection handlers, and recruiting content. Be professional and compliant.",
};

/* ===== THEME ===== */
function setTheme(theme) {
  currentTheme = theme;
  document.body.className = theme;
  document.getElementById("pill-dark").classList.toggle("active", theme === "dark");
  document.getElementById("pill-light").classList.toggle("active", theme === "light");
  localStorage.setItem("gls-theme", theme);
}

(function initTheme() {
  const saved = localStorage.getItem("gls-theme") || "dark";
  setTheme(saved);
})();

/* ===== LANGUAGE ===== */
function setLang(lang) {
  currentLang = lang;
  document.querySelectorAll(".lang-pill").forEach(p => p.classList.toggle("active", p.textContent.toLowerCase() === lang));
  localStorage.setItem("gls-lang", lang);
}

(function initLang() {
  const saved = localStorage.getItem("gls-lang") || "en";
  setLang(saved);
})();

/* ===== SIDEBAR ===== */
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const main = document.getElementById("main-content");
  const isMobile = window.innerWidth <= 768;
  if (isMobile) {
    sidebar.classList.toggle("mobile-open");
  } else {
    sidebarOpen = !sidebarOpen;
    sidebar.classList.toggle("collapsed", !sidebarOpen);
    main.classList.toggle("expanded", !sidebarOpen);
  }
}

/* ===== WORKSPACE DROPDOWN ===== */
function toggleWorkspace() {
  const dd = document.getElementById("workspace-dropdown");
  dd.classList.toggle("open");
}

document.addEventListener("click", function(e) {
  const menu = document.getElementById("workspace-menu");
  if (menu && !menu.contains(e.target)) {
    document.getElementById("workspace-dropdown").classList.remove("open");
  }
});

/* ===== NAVIGATION ===== */
function navTo(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const target = document.getElementById("page-" + page);
  if (target) { target.classList.add("active"); }

  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.toggle("active", item.dataset.page === page);
  });

  // Close workspace dropdown
  document.getElementById("workspace-dropdown").classList.remove("open");

  // Load saved content when navigating to that page
  if (page === "saved-content" && window.glsDB) {
    window.glsDB.loadSavedContentUI();
  }

  // Close mobile sidebar
  if (window.innerWidth <= 768) {
    document.getElementById("sidebar").classList.remove("mobile-open");
  }
}

// Init nav click listeners
document.querySelectorAll(".nav-item").forEach(item => {
  item.addEventListener("click", e => {
    e.preventDefault();
    const page = item.dataset.page || item.getAttribute("onclick")?.match(/'([^']+)'/)?.[1];
    if (page) navTo(page);
  });
});

/* ===== AI MODE ===== */
function setMode(mode) {
  currentMode = mode;
  document.getElementById("btn-general").classList.toggle("active", mode === "general");
  document.getElementById("btn-insurance").classList.toggle("active", mode === "insurance");
  const dot = document.getElementById("mdot");
  const label = document.getElementById("mode-label");
  const input = document.getElementById("user-input");
  if (mode === "general") {
    dot.className = "mdot general";
    label.textContent = "General Mode — Ask me anything";
    input.placeholder = "Ask anything... (General Mode)";
  } else {
    dot.className = "mdot insurance";
    label.textContent = "Insurance Mode — Life insurance focused AI";
    input.placeholder = "Ask about scripts, objections, products, recruiting...";
  }
  updateQuickPrompts(mode);
}

function updateQuickPrompts(mode) {
  const container = document.getElementById("quick-prompts");
  if (!container) return;
  const prompts = mode === "general"
    ? ["Write a Facebook post about final expense insurance", "Create an Instagram caption for life insurance", "Write a client follow-up email", "Generate a sales script opener"]
    : ["Write an IUL explanation script for clients", "Handle the price objection", "Write a final expense sales script", "Write a recruiting script for my downline"];
  container.innerHTML = prompts.map(p => `<button class="quick-btn" onclick="usePrompt(this)">${p}</button>`).join("");
}

function usePrompt(btn) {
  const input = document.getElementById("user-input");
  input.value = btn.textContent;
  autoResize(input);
  generate();
}

function handleKey(e) {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); generate(); }
}

function autoResize(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 120) + "px";
}

/* ===== REAL AI CALL ===== */
async function callAI(userMessage, modeOverride) {
  const mode = modeOverride || currentMode;
  console.log("[GLS] callAI() mode:", mode, "| message:", userMessage.substring(0, 80));
  let response;
  try {
    response = await fetch("/.netlify/functions/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userMessage, systemPrompt: systemPrompts[mode] }),
    });
  } catch (err) {
    throw new Error("Cannot reach Netlify function. Make sure site is deployed on Netlify.");
  }
  console.log("[GLS] Response status:", response.status);
  const text = await response.text();
  if (!response.ok) {
    let errMsg = "Server error " + response.status;
    try { errMsg = JSON.parse(text).error || errMsg; } catch (_) {}
    throw new Error(errMsg);
  }
  const data = JSON.parse(text);
  if (!data.reply) throw new Error("No reply from AI function.");
  console.log("[GLS] Reply received. Length:", data.reply.length);
  return data.reply;
}

/* ===== GENERATE ===== */
async function generate() {
  if (isGenerating) return;
  const input = document.getElementById("user-input");
  const text = input.value.trim();
  if (!text) return;

  isGenerating = true;
  const btn = document.getElementById("generate-btn");
  btn.disabled = true;
  btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> Thinking...`;

  const welcome = document.getElementById("welcome");
  if (welcome) welcome.style.display = "none";

  addMessage("user", text);
  input.value = ""; input.style.height = "auto";

  const typingId = showTyping();
  try {
    const reply = await callAI(text);
    removeTyping(typingId);
    addMessage("ai", reply);
  } catch (err) {
    removeTyping(typingId);
    let msg = "⚠️ " + err.message;
    if (err.message.includes("OPENAI_API_KEY")) msg = "⚠️ API key not set in Netlify environment variables.";
    addMessage("ai", msg);
  } finally {
    isGenerating = false;
    btn.disabled = false;
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> Generate`;
    input.focus();
  }
}

/* ===== MESSAGES ===== */
function addMessage(role, text) {
  const win = document.getElementById("chat-window");
  const msg = document.createElement("div");
  msg.className = "chat-message " + role;
  const av = document.createElement("div");
  av.className = "msg-avatar";
  av.textContent = role === "user" ? "YOU" : "GLS";
  const bub = document.createElement("div");
  bub.className = "msg-bubble";
  bub.innerHTML = formatText(text);
  const wrap = document.createElement("div");
  wrap.style.cssText = "display:flex;flex-direction:column;max-width:76%";
  if (role === "user") wrap.style.alignItems = "flex-end";
  wrap.appendChild(bub);
  if (role === "ai") {
    const actions = document.createElement("div");
    actions.className = "msg-actions";
    const copyBtn = document.createElement("button");
    copyBtn.className = "copy-btn";
    copyBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
    copyBtn.onclick = () => copyText(text, copyBtn);
    const saveBtn = document.createElement("button");
    saveBtn.className = "copy-btn";
    saveBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> Save`;
    saveBtn.onclick = async () => {
      if (window.glsDB) {
        saveBtn.textContent = "Saving...";
        const title = text.substring(0, 60) + (text.length > 60 ? "..." : "");
        const saved = await window.glsDB.saveContent("AI Chat", title, text);
        if (saved) {
          saveBtn.textContent = "✓ Saved!";
          saveBtn.classList.add("copied");
          const badge = document.getElementById("saved-count");
          if (badge) badge.textContent = parseInt(badge.textContent || 0) + 1;
          setTimeout(() => { saveBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> Save`; saveBtn.classList.remove("copied"); }, 2000);
        } else {
          saveBtn.textContent = "Failed";
          setTimeout(() => { saveBtn.textContent = "Save"; }, 2000);
        }
      } else {
        saveBtn.textContent = "DB not connected";
        setTimeout(() => { saveBtn.textContent = "Save"; }, 2000);
      }
    };
    actions.appendChild(copyBtn);
    actions.appendChild(saveBtn);
    wrap.appendChild(actions);
  }
  msg.appendChild(av); msg.appendChild(wrap);
  win.appendChild(msg);
  win.scrollTop = win.scrollHeight;
}

function formatText(t) {
  return t.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\*(.*?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
}

function showTyping() {
  const win = document.getElementById("chat-window");
  const id = "t" + Date.now();
  const msg = document.createElement("div");
  msg.className = "chat-message ai"; msg.id = id;
  const av = document.createElement("div"); av.className = "msg-avatar"; av.textContent = "GLS";
  const bub = document.createElement("div"); bub.className = "msg-bubble";
  bub.innerHTML = '<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>';
  msg.appendChild(av); msg.appendChild(bub); win.appendChild(msg);
  win.scrollTop = win.scrollHeight; return id;
}
function removeTyping(id) { const el = document.getElementById(id); if (el) el.remove(); }

function copyText(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11"><polyline points="20 6 9 17 4 12"/></svg> Copied!`;
    btn.classList.add("copied");
    setTimeout(() => { btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`; btn.classList.remove("copied"); }, 2000);
  });
}

/* ===== CONTENT ENGINE ===== */
function ceGenerate(type) {
  const tone = document.getElementById("tone-select").value;
  const prompts = {
    facebook: { professional: "Write a high-converting professional Facebook post about Final Expense life insurance for families. Include emojis, a strong call to action, and relevant hashtags.", friendly: "Write a friendly and relatable Facebook post about life insurance that feels personal and not salesy. Include emojis and hashtags.", urgent: "Write an urgent Facebook post about life insurance that creates urgency around rates going up with age. Include emojis and hashtags." },
    instagram: { professional: "Write a professional Instagram caption for a life insurance agent promoting family protection. Include a call to action and 10 relevant hashtags.", friendly: "Write a friendly and relatable Instagram caption about life insurance. Make it feel human and approachable. Include hashtags.", urgent: "Write an urgent Instagram caption about locking in life insurance rates before they go up. Include hashtags." },
    followup: { professional: "Write a professional follow-up email to a life insurance prospect I met with this week. Reference the quote we discussed and invite them to a 15-minute call.", friendly: "Write a friendly low-pressure follow-up text message to a life insurance prospect. Keep it casual and warm.", urgent: "Write an urgent follow-up message to a life insurance prospect letting them know their quoted rate is about to expire." },
    sales: { professional: "Write a professional phone sales script for calling life insurance leads. Include an opening, needs discovery questions, and a close.", friendly: "Write a friendly conversational sales script for talking to life insurance prospects. Make it feel natural not scripted.", urgent: "Write an urgent sales script focused on Final Expense life insurance for seniors aged 50-85. Include a guaranteed acceptance pitch." },
    reel: { professional: "Write a 30-second professional Instagram Reel script for a life insurance agent. Include hook, problem, solution, and call to action with timestamps.", friendly: "Write a 45-second friendly Instagram Reel script for a life insurance agent. Make it feel personal and genuine with timestamps.", urgent: "Write a 30-second urgent Instagram Reel script about why people need to lock in their life insurance rate today. Include timestamps." },
    objection: { professional: "Write professional objection handler scripts for the top 4 life insurance objections: price, timing, employer coverage, and age.", friendly: "Write friendly empathetic objection handler responses for life insurance. Handle: I can't afford it, I need to talk to my spouse, I already have coverage, and I'll do it later.", urgent: "Write direct urgent objection handler scripts for life insurance. Handle price, timing, and not interested objections with urgency." },
    recruiting: { professional: "Write a professional recruiting script and email template for inviting someone to join my life insurance agency team.", friendly: "Write a friendly recruiting message for reaching out to someone I know about joining my insurance team. Keep it casual with no pressure.", urgent: "Write a direct recruiting pitch for social media DMs and a phone script for getting someone to join my insurance team urgently." },
    carousel: { professional: "Give me 2 detailed professional Instagram carousel post ideas about life insurance with slide-by-slide content for each.", friendly: "Give me 2 friendly and engaging Instagram carousel post ideas about life insurance with slide-by-slide content.", urgent: "Give me 2 urgent Instagram carousel post ideas about life insurance with slide-by-slide content that creates urgency." },
  };
  const labels = { facebook:"Facebook Post", instagram:"Instagram Caption", followup:"Follow-up Message", sales:"Sales Script", reel:"Reel Script", objection:"Objection Handler", recruiting:"Recruiting Script", carousel:"Carousel Content" };
  const toneLabels = { professional:"Professional", friendly:"Friendly", urgent:"Urgent" };
  const output = document.getElementById("ce-output");
  const outputText = document.getElementById("ce-output-text");
  const outputLabel = document.getElementById("ce-output-label");
  outputLabel.textContent = labels[type] + " — " + toneLabels[tone] + " Tone";
  outputText.textContent = "Generating with real AI...";
  output.style.display = "block";
  output.scrollIntoView({ behavior: "smooth", block: "nearest" });
  callAI(prompts[type][tone], "insurance").then(reply => {
    outputText.textContent = "";
    let i = 0;
    function typeChar() {
      if (i < reply.length) { outputText.textContent += reply[i]; i++; setTimeout(typeChar, 6); }
      else { showCESaveBtn(labels[type], reply); }
    }
    typeChar();
  }).catch(err => { outputText.textContent = "⚠️ Error: " + err.message; });
}

function ceCopy() {
  const text = document.getElementById("ce-output-text").textContent;
  const btn = document.getElementById("ce-copy-btn");
  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = "✓ Copied!"; btn.classList.add("copied");
    setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("copied"); }, 2000);
  });
}

/* ===== CONTENT ENGINE SAVE BUTTON ===== */
function showCESaveBtn(contentType, reply) {
  // Remove existing save btn if any
  const existing = document.getElementById("ce-save-btn-wrap");
  if (existing) existing.remove();

  const wrap = document.createElement("div");
  wrap.id = "ce-save-btn-wrap";
  wrap.style.cssText = "display:flex;gap:8px;margin-top:10px;";

  const saveBtn = document.createElement("button");
  saveBtn.className = "copy-btn";
  saveBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="11" height="11"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> Save to Library`;
  saveBtn.onclick = async () => {
    if (window.glsDB) {
      saveBtn.textContent = "Saving...";
      const title = contentType + " — " + new Date().toLocaleDateString();
      const saved = await window.glsDB.saveContent(contentType, title, reply);
      if (saved) {
        saveBtn.textContent = "✓ Saved!";
        saveBtn.classList.add("copied");
        const badge = document.getElementById("saved-count");
        if (badge) badge.textContent = parseInt(badge.textContent || 0) + 1;
        setTimeout(() => { saveBtn.textContent = "Save to Library"; saveBtn.classList.remove("copied"); }, 2000);
      } else { saveBtn.textContent = "Save failed"; setTimeout(() => { saveBtn.textContent = "Save to Library"; }, 2000); }
    } else {
      saveBtn.textContent = "DB not connected";
      setTimeout(() => { saveBtn.textContent = "Save to Library"; }, 2000);
    }
  };
  wrap.appendChild(saveBtn);
  const output = document.getElementById("ce-output");
  if (output) output.appendChild(wrap);
}

/* ===== FILTER SAVED CONTENT ===== */
function filterSavedContent(searchVal) {
  const typeFilter = document.getElementById("sc-filter-type")?.value?.toLowerCase() || "";
  const search = (searchVal || "").toLowerCase();
  document.querySelectorAll(".sc-item").forEach(item => {
    const title = item.querySelector(".sc-title")?.textContent?.toLowerCase() || "";
    const preview = item.querySelector(".sc-preview")?.textContent?.toLowerCase() || "";
    const type = item.querySelector(".sc-type-badge")?.textContent?.toLowerCase() || "";
    const matchSearch = !search || title.includes(search) || preview.includes(search);
    const matchType = !typeFilter || type.includes(typeFilter);
    item.style.display = (matchSearch && matchType) ? "" : "none";
  });
}

/* ===== PWA ===== */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

/* ===== INIT ===== */
updateQuickPrompts("general");
navTo("dashboard");
