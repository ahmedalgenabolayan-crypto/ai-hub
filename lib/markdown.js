// Tiny, safe renderer: escape everything first, then add a few HTML tags.
export function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderRich(text) {
  const src = escapeHtml(text);
  const parts = src.split('```');
  let out = '';
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      const body = part.replace(/^[a-zA-Z0-9+#._-]*\r?\n/, '').replace(/\s+$/, '');
      out += `<pre><code>${body}</code></pre>`;
    } else {
      out += part
        .replace(/`([^`\n]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
        .replace(/^#{1,4}\s+(.+)$/gm, '<strong>$1</strong>');
    }
  });
  return out;
}
