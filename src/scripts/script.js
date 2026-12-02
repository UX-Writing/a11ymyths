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

  // زر «نسخ رابط الخرافة» في كل بطاقة (يظهر فقط إن كان المتصفح يدعم النسخ)
  if (!navigator.clipboard) return;
  document.querySelectorAll('.myth').forEach((myth) => {
    const title = myth.querySelector('.myth-title').textContent.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-link';
    button.innerHTML = 'نسخ رابط الخرافة<span class="visually-hidden">: ' + title + '</span>';
    button.addEventListener('click', async () => {
      const url = location.origin + location.pathname + '#' + myth.id;
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = '';
        setTimeout(() => (status.textContent = 'تم نسخ رابط الخرافة'), 50);
        button.classList.add('copied');
        setTimeout(() => button.classList.remove('copied'), 2000);
      } catch (err) {
        status.textContent = 'تعذّر نسخ الرابط. انسخه من شريط العنوان: ' + url;
      }
    });
    const actions = document.createElement('div');
    actions.className = 'myth-actions';
    actions.appendChild(button);
    myth.appendChild(actions);
  });
});
