const analyticsScriptPath = "/_vercel/insights/script.js";

export function watchBrowserErrors(page, errors) {
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() < 400) return;
    const url = new globalThis.URL(response.url());
    if (response.status() === 404 && url.pathname === analyticsScriptPath) return;
    errors.push(`HTTP ${response.status()} for ${response.url()}`);
  });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    if (message.text().startsWith("Failed to load resource:") && message.text().includes("404 (Not Found)")) return;
    errors.push(message.text());
  });
}
