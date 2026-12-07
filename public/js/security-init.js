// Remove the retired insecure SSL-bypass preference before any app module or scraper bundle runs.
try {
  localStorage.removeItem("mori_bypass_ssl");
} catch (_) {
  // Storage can be unavailable in restricted WebView contexts; requests still default to TLS validation.
}
