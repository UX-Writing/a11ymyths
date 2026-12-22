document.addEventListener('DOMContentLoaded', () => {
  const main = document.getElementById('main-content');
  const status = document.getElementById('status');

  document.getElementById('skip-link').addEventListener('click', (e) => {
    e.preventDefault();
    main.focus();
  });

  // نقل التركيز إلى الخرافة عند اختيارها من الفهرس أو فتح رابط مباشر
  const focusHash = () => {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && target.classList.contains('myth')) {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  };
  window.addEventListener('hashchange', focusHash);
  focusHash();

  // الفهرس: قائمة جانبية ثابتة على الشاشات الواسعة، وقائمة قابلة للطي على الجوال
  const toc = document.querySelector('.toc');
  if (toc) {
    const heading = toc.querySelector('.toc-title');
    const list = toc.querySelector('.toc-list');
    const label = heading.textContent;
    const wide = window.matchMedia('(min-width: 1024px)');

    const setup = () => {
      if (wide.matches) {
        heading.textContent = label;
        list.hidden = false;
        return;
      }
      if (heading.querySelector('button')) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'toc-toggle';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', 'toc-list');
      button.textContent = label;
      heading.textContent = '';
      heading.appendChild(button);
      list.hidden = true;
      button.addEventListener('click', () => {
        const open = button.getAttribute('aria-expanded') === 'true';
        button.setAttribute('aria-expanded', String(!open));
        list.hidden = open;
      });
    };
    setup();
    wide.addEventListener('change', setup);

    // على الجوال: إغلاق القائمة بعد اختيار خرافة
    list.addEventListener('click', (e) => {
      const button = heading.querySelector('button');
      if (e.target.closest('a') && button) {
        button.setAttribute('aria-expanded', 'false');
        list.hidden = true;
      }
    });

    // تمييز الخرافة الظاهرة حاليًا في القائمة
    if ('IntersectionObserver' in window) {
      const links = new Map([...list.querySelectorAll('a')].map((a) => [a.hash.slice(1), a]));
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            links.forEach((a) => a.removeAttribute('aria-current'));
            const link = links.get(entry.target.id);
            if (!link) return;
            link.setAttribute('aria-current', 'true');
            if (wide.matches) {
              // تمرير القائمة نفسها فقط، دون تحريك الصفحة
              const box = toc.getBoundingClientRect();
              const item = link.getBoundingClientRect();
              if (item.top < box.top || item.bottom > box.bottom) {
                toc.scrollTop += item.top - box.top - box.height / 2;
              }
            }
          });
        },
        { rootMargin: '-30% 0px -60% 0px' }
      );
      document.querySelectorAll('.myth').forEach((m) => observer.observe(m));
    }
  }

  // أسفل كل بطاقة: زر «نسخ رابط الخرافة» (إن كان المتصفح يدعم النسخ)، ورابط العودة إلى القائمة على الجوال
  document.querySelectorAll('.myth').forEach((myth) => {
    const title = myth.querySelector('.myth-title').textContent.trim();
    const actions = document.createElement('div');
    actions.className = 'myth-actions';
    if (navigator.clipboard) actions.appendChild(createCopyButton(myth, title));
    if (toc) actions.appendChild(createBackLink());
    myth.appendChild(actions);
  });

  function createCopyButton(myth, title) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-link';
    button.innerHTML = 'نسخ رابط الخرافة<span class="visually-hidden">: ' + title + '</span>';
    let resetTimer;
    button.addEventListener('click', async () => {
      const url = location.origin + location.pathname + '#' + myth.id;
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = '';
        setTimeout(() => (status.textContent = 'تم نسخ رابط الخرافة'), 50);
        button.classList.add('copied');
        button.firstChild.textContent = 'نُسخ الرابط';
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          button.classList.remove('copied');
          button.firstChild.textContent = 'نسخ رابط الخرافة';
        }, 2000);
      } catch (err) {
        status.textContent = 'تعذّر نسخ الرابط. انسخه من شريط العنوان: ' + url;
      }
    });
    return button;
  }

  function createBackLink() {
    const link = document.createElement('a');
    link.href = '#toc-title';
    link.className = 'back-to-toc';
    link.textContent = 'العودة إلى القائمة';
    link.addEventListener('click', (e) => {
      const toggle = toc.querySelector('.toc-toggle');
      if (!toggle) return;
      // فتح القائمة ونقل التركيز إليها
      e.preventDefault();
      if (toggle.getAttribute('aria-expanded') === 'false') toggle.click();
      toggle.focus({ preventScroll: true });
      toc.scrollIntoView();
    });
    return link;
  }
});
