export function navigateModule(moduleId: string) {
  window.dispatchEvent(new CustomEvent("opencode-todo.navigate", { detail: moduleId }));
}

export function openChatSession(sessionId: string) {
  localStorage.setItem("opencode-todo.chat.pendingSession", sessionId);
  navigateModule("chat");
  window.dispatchEvent(new Event("opencode-todo.open-session"));
}
