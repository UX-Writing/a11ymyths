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
        datePublished: site.published,
        dateModified: date,
        author: { '@id': publisher['@id'] },
        publisher: { '@id': publisher['@id'] },
        isBasedOn: {
          '@type': 'CreativeWork',
          name: site.original.name,
          url: site.original.url,
          author: { '@type': 'Person', name: site.author.name, alternateName: site.author.nameEn, url: site.author.url },
        },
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

  config.addFilter('arDate', (d) =>
    new Date(d).toLocaleDateString('ar-OM-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
  );
  config.addFilter('isoDate', (d) => new Date(d).toISOString().slice(0, 10));

  config.addTransform('structured-data', function (content) {
    if (this.page.outputPath !== 'dist/index.html' && !String(this.page.outputPath).endsWith('/index.html')) return content;
    const myths = extractMyths(content);
    if (!myths.length) return content;
    const json = JSON.stringify(structuredData(myths, new Date(this.page.date).toISOString().slice(0, 10)), null, 2).replace(/</g, '\\u003c');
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
  config.addPassthroughCopy('src/fonts');

  config.addPassthroughCopy({ 'src/CNAME': 'CNAME' });

  // تحسينات إمكانية الوصول على الصفحات المبنية:
  // 1) الروابط الخارجية تُعلَّم بأنها بالإنجليزية (hreflang + نص ظاهر)
  // 2) المصطلحات الإنجليزية داخل النص العربي تُعلَّم بـ lang="en" ليقرأها قارئ الشاشة بالصوت الصحيح
  // 3) فهرس الخرافات يُولَّد من العناوين
  config.addTransform('a11y-enhancements', function (content) {
    if (!(this.page.outputPath || '').endsWith('.html')) return content;

    let html = content;
    // فهرس الخرافات
    if (html.includes('<!-- toc -->')) {
      const items = extractMyths(html)
        .map((m) => `<li><a href="#${m.id}"><span class="toc-text">${m.title}</span></a></li>`)
        .join('\n          ');
      html = html.replace(
        '<!-- toc -->',
        `<nav class="toc" aria-labelledby="toc-title">
            <h2 id="toc-title" class="toc-title">قائمة الخرافات</h2>
            <ol class="toc-list" id="toc-list" role="list">
              ${items}
            </ol>
          </nav>`
      );
    }

    // داخل المحتوى الرئيسي فقط، فروابط التذييل معروفة ولا تحتاج تنبيهًا
    html = html.replace(/<main\b[\s\S]*?<\/main>/, (main) => main.replace(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/g, (match, attrs, inner) => {
      const href = (attrs.match(/href="([^"]+)"/) || [])[1] || '';
      if (!/^https?:\/\//.test(href) || /uxwritingar\.com/.test(href) || /hreflang=/.test(attrs) || /class="share-link"/.test(attrs)) return match;
      return `<a${attrs} hreflang="en">${inner.replace(/\s+$/, '')} <span class="link-lang" lang="ar" dir="rtl">(بالإنجليزية)</span></a>`;
    }));

    // لفّ الكلمات اللاتينية في النصوص (خارج الوسوم، وخارج ما هو معلَّم بالإنجليزية أصلًا، وخارج head وscript)
    const bodyStart = html.indexOf('<body');
    const head = html.slice(0, bodyStart);
    const parts = html.slice(bodyStart).split(/(<[^>]+>)/);
    const stack = [];
    let skip = 0;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.startsWith('<')) {
        const open = part.match(/^<([a-zA-Z0-9]+)\b/);
        const close = part.match(/^<\/([a-zA-Z0-9]+)/);
        if (open && !/\/>$/.test(part) && !/^(img|br|hr|meta|link|input)$/i.test(open[1])) {
          const marks = /\blang="en"/.test(part) || /^(script|style|code)$/i.test(open[1]);
          stack.push(marks);
          if (marks) skip++;
        } else if (close) {
          if (stack.pop()) skip--;
        }
        continue;
      }
      if (skip > 0 || !/[A-Za-z]/.test(part)) continue;
      parts[i] = part.replace(/(?<![&#A-Za-z0-9])[A-Za-z][A-Za-z0-9]*(?:[.+\-][A-Za-z0-9]+)*(?:[ ][A-Za-z0-9]+(?:[.+\-][A-Za-z0-9]+)*)*/g, (w) => `<span lang="en" dir="ltr">${w}</span>`);
    }
    html = head + parts.join('');

    return html;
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
