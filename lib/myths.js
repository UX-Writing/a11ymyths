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
      .replace(/\s*<span class="(?:visually-hidden|link-lang)"[^>]*>[\s\S]*?<\/span>/g, '')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\s+/g, ' ')
    .trim();

module.exports = function extractMyths(html) {
  const sections = html.match(/<section class="myth"[^>]*>[\s\S]*?<\/section>/g) || [];
  return sections.map((section) => {
    const id = (section.match(/<section class="myth" id="([^"]+)"/) || [])[1];
    const title = toText((section.match(/<span class="myth-title">([\s\S]*?)<\/span><\/h2>/) || [])[1] || '');
    const answer = (section.match(/<p>[\s\S]*?<\/p>/g) || []).map(toText).join(' ');
    // روابط «اقرأ أيضًا» والشرح الموسّع ليست مصادر
    const cited = section.replace(/<div class="myth-more">[\s\S]*?<\/div>/g, '');
    const sources = [...cited.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    return { id, title, answer, sources: [...new Set(sources)] };
  });
};
