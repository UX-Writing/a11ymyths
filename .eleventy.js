module.exports = function (config) {
  config.addPassthroughCopy('src/styles');
  config.addPassthroughCopy('src/images');
  config.addPassthroughCopy('src/favicons');
  config.addPassthroughCopy('src/scripts');

  config.addPassthroughCopy({ 'src/CNAME': 'CNAME' });

  // كل رابط يفتح في نافذة جديدة: نُظهر أيقونة ونُعلم قارئ الشاشة بذلك، ونضيف rel="noopener"
  config.addTransform('new-window-links', function (content) {
    if (!(this.page.outputPath || '').endsWith('.html')) return content;
    return content.replace(/<a\b([^>]*\btarget="_blank"[^>]*)>([\s\S]*?)<\/a\s*>/g, (match, attrs, inner) => {
      if (inner.includes('new-window-icon')) return match;
      const rel = /\brel=/.test(attrs) ? attrs : `${attrs} rel="noopener"`;
      const trimmed = inner.replace(/\s+$/, '');
      return (
        `<a${rel}>${trimmed}` +
        '<span class="new-window-icon" aria-hidden="true">↖</span>' +
        '<span class="visually-hidden"> (يفتح في نافذة جديدة)</span></a>'
      );
    });
  });

  return {
    dir: {
      input: 'src',
      output: 'dist',
      includes: 'includes',
      layouts: 'layouts',
    },
    templateFormats: ['md', 'njk'],
    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk',
    dataTemplateEngine: 'njk',
    passThroughFileCopy: true,
  };
};
