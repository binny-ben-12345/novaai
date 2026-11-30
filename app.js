const $ = (id) => document.getElementById(id);
const messagesEl = $("messages"), welcome = $("welcome"), promptEl = $("prompt");
let messages = [];
let busy = false;
let history = JSON.parse(localStorage.getItem("nova-history") || "[]");
let systemPrompt = localStorage.getItem("nova-system") || $("systemPrompt").value;

function renderHistory() {
  $("history").innerHTML = "";
  history.slice(0, 12).forEach((item, i) => {
    const b = document.createElement("button");
    b.className = "history-item";
    b.textContent = "◷  " + item.title;
    b.title = item.title;
    b.addEventListener("click", () => loadHistory(i));
    $("history").append(b);
  });
}
function saveHistory() {
  if (!messages.length) return;
  history.unshift({ title: messages.find(m => m.role === "user")?.content.slice(0, 34) || "New conversation", messages: [...messages] });
  history = history.slice(0, 12);
  localStorage.setItem("nova-history", JSON.stringify(history));
  renderHistory();
}
function loadHistory(index) {
  messages = [...history[index].messages];
  messagesEl.innerHTML = "";
  welcome.style.display = "none";
  messagesEl.classList.add("visible");
  messages.forEach(m => addMessage(m.role, m.content));
  $("sidebar").classList.remove("open");
}
function addMessage(role, content) {
  const wrap = document.createElement("div");
  wrap.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "msg-avatar";
  avatar.textContent = role === "assistant" ? "✦" : "Y";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = content;
  wrap.append(avatar, bubble);
  messagesEl.append(wrap);
  messagesEl.scrollIntoView({ behavior: "smooth", block: "end" });
  return wrap;
}
function showChat() { welcome.style.display = "none"; messagesEl.classList.add("visible"); }
function newChat(save = true) {
  if (save) saveHistory();
  messages = [];
  messagesEl.innerHTML = "";
  messagesEl.classList.remove("visible");
  welcome.style.display = "block";
  promptEl.focus();
}
async function sendMessage(text) {
  const content = (text ?? promptEl.value).trim();
  if (!content || busy) return;
  busy = true; $("sendBtn").disabled = true;
  promptEl.value = ""; promptEl.style.height = "auto";
  showChat();
  messages.push({ role: "user", content });
  addMessage("user", content);
  const typing = document.createElement("div");
  typing.className = "message assistant";
  typing.innerHTML = '<div class="msg-avatar">✦</div><div class="typing"><i></i><i></i><i></i></div>';
  messagesEl.append(typing);
  try {
    const response = await fetch("/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, systemPrompt })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    typing.remove();
    messages.push({ role: "assistant", content: data.reply });
    addMessage("assistant", data.reply);
  } catch (err) {
    typing.remove();
    addMessage("assistant", `⚠ ${err.message}`);
    messages.pop();
  } finally {
    busy = false; $("sendBtn").disabled = false; promptEl.focus();
  }
}
$("chatForm").addEventListener("submit", e => { e.preventDefault(); sendMessage(); });
promptEl.addEventListener("input", () => { promptEl.style.height = "auto"; promptEl.style.height = Math.min(promptEl.scrollHeight, 160) + "px"; });
promptEl.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});
$("newChat").addEventListener("click", () => newChat());
$("clearBtn").addEventListener("click", () => newChat());
document.querySelectorAll(".suggestion").forEach(b => b.addEventListener("click", () => sendMessage(b.dataset.prompt)));
$("settingsBtn").addEventListener("click", () => { $("systemPrompt").value = systemPrompt; $("settingsDialog").showModal(); });
$("saveSettings").addEventListener("click", e => {
  e.preventDefault(); systemPrompt = $("systemPrompt").value.trim();
  localStorage.setItem("nova-system", systemPrompt); $("settingsDialog").close();
});
$("mobileMenu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
document.addEventListener("keydown", e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); newChat(); }
});
async function checkHealth() {
  try {
    const r = await fetch("/api/health"), d = await r.json();
    $("apiStatus").textContent = d.configured ? `Connected · ${d.model}` : "API key needed";
    document.querySelector(".status-dot").classList.toggle("online", d.configured);
  } catch { $("apiStatus").textContent = "Server unavailable"; }
}
renderHistory(); checkHealth();