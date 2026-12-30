export function subscribeTheme(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("boutstats-theme-change", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("boutstats-theme-change", onStoreChange);
  };
}

export function getDarkSnapshot() {
  return document.documentElement.classList.contains("dark");
}

export function getServerThemeSnapshot() {
  return false;
}

export function toggleTheme() {
  const nextDark = !document.documentElement.classList.contains("dark");
  document.documentElement.classList.toggle("dark", nextDark);
  window.localStorage.setItem("boutstats-theme", nextDark ? "dark" : "light");
  window.dispatchEvent(new Event("boutstats-theme-change"));
}
