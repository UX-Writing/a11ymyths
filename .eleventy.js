const fs = require('fs');
const path = require('path');
const extractMyths = require('./lib/myths');
const site = require('./src/_data/site.json');

// البيانات المنظمة (JSON-LD) لمحركات البحث ونماذج الذكاء الاصطناعي
function structuredData(myths, date) {
  const url = `${site.url}/`;
  const publisher = {
    '@type': 'Organization',
    '@id': `${site.publisher.url}/#organization`,
    name: site.publisher.name,
    alternateName: site.publisher.alternateName,
    url: site.publisher.url,
    logo: site.publisher.logo,
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${url}#website`,
        url,
        name: site.name,
        inLanguage: 'ar',
        publisher: { '@id': publisher['@id'] },
      },
      publisher,
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: site.seoTitle,
        description: site.description,
        url,
        mainEntityOfPage: url,
        inLanguage: 'ar',
        image: `${site.url}/images/og-image.png`,
        dateModified: date,
        author: { '@type': 'Person', name: site.author.name, alternateName: site.author.nameEn, url: site.author.url },
        translator: { '@id': publisher['@id'] },
        publisher: { '@id': publisher['@id'] },
        isBasedOn: site.original.url,
        license: 'https://opensource.org/licenses/MIT',
        about: { '@type': 'Thing', name: 'إمكانية الوصول الرقمي', sameAs: 'https://en.wikipedia.org/wiki/Web_accessibility' },
        keywords: site.keywords,
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        inLanguage: 'ar',
        mainEntity: myths.map((m) => ({
          '@type': 'Question',
          name: `هل صحيح أن: ${m.title}؟`,
          acceptedAnswer: { '@type': 'Answer', text: `خرافة. ${m.answer}` },
        })),
      },
    ],
  };
}

module.exports = function (config) {
  // رقم إصدار يتغيّر مع كل بناء حتى لا يعرض المتصفح ملفات قديمة محفوظة
  config.addGlobalData('buildVersion', () => Date.now().toString(36));

  config.addFilter('isoDate', (d) => new Date(d).toISOString().slice(0, 10));

  config.addTransform('structured-data', function (content) {
    if (this.page.outputPath !== 'dist/index.html' && !String(this.page.outputPath).endsWith('/index.html')) return content;
    const myths = extractMyths(content);
    if (!myths.length) return content;
    const json = JSON.stringify(structuredData(myths, new Date().toISOString().slice(0, 10)), null, 2).replace(/</g, '\\u003c');
    return content.replace('</head>', `    <script type="application/ld+json">\n${json}\n    </script>\n  </head>`);
  });

  // النص الكامل لنماذج الذكاء الاصطناعي: llms-full.txt
  config.on('eleventy.after', ({ dir }) => {
    const html = fs.readFileSync(path.join(dir.output, 'index.html'), 'utf8');
    const myths = extractMyths(html);
    const lines = [
      `# ${site.seoTitle}`,
      '',
      `> ${site.description}`,
      '',
      `المصدر: ${site.url}/`,
      `المحتوى الأصلي: ${site.original.name} (${site.original.url}) من إعداد ${site.author.name} (${site.author.nameEn})، برخصة MIT.`,
      `الترجمة والتعريب: ${site.publisher.name} (${site.publisher.url}).`,
      '',
    ];
    myths.forEach((m, i) => {
      lines.push(`## الخرافة رقم ${i + 1}: ${m.title}`, '', `**الحقيقة:** ${m.answer}`, '');
      if (m.sources.length) lines.push(...m.sources.map((s) => `- المصدر: ${s}`), '');
    });
    fs.writeFileSync(path.join(dir.output, 'llms-full.txt'), lines.join('\n'));
  });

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
