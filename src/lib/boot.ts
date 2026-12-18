export function setBootText(text: string) {
  const element = document.querySelector(".boot-sub");
  if (element) element.textContent = text;
}

export function hideBootSplash() {
  const boot = document.getElementById("boot");
  if (!boot) return;
  boot.classList.add("hide");
  window.setTimeout(() => boot.remove(), 260);
}
