// يستخرج الخرافات من صفحة HTML المبنية: العنوان، والتصحيح نصًا، وروابط المصادر
const decode = (s) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const toText = (html) =>
  decode(
    html
      .replace(/<span class="(?:visually-hidden|new-window-icon)"[^>]*>[\s\S]*?<\/span>/g, '')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\s+/g, ' ')
    .trim();

module.exports = function extractMyths(html) {
  const sections = html.match(/<section class="myth">[\s\S]*?<\/section>/g) || [];
  return sections.map((section) => {
    const title = toText((section.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1] || '');
    const answer = (section.match(/<p>[\s\S]*?<\/p>/g) || []).map(toText).join(' ');
    const sources = [...section.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    return { title, answer, sources: [...new Set(sources)] };
  });
};
