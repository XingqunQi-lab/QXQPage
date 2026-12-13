(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const root = document.documentElement;
  const zh = () => root.lang === 'zh-CN';
  const say = (english, chinese) => zh() ? chinese : english;
  const save = (key, value) => {
    try { localStorage.setItem('qi-' + key, value); } catch (_) { /* Private browsing */ }
  };

  // Navigation. Collapse the menu on outside click, Escape or selection.
  const menu = $('#menu');
  const nav = $('#navigation');
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!event.target.closest('#menu')) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.topbar')) toggleMenu(false);
  });
  const destinations = all('nav a').map(link => [link, $(link.hash)])
    .sort((a, b) => a[1].offsetTop - b[1].offsetTop);
  function markSection() {
    let current = destinations[0][0];
    const line = $('.masthead').offsetHeight + 72;
    destinations.forEach(([link, element]) => {
      if (element.getBoundingClientRect().top <= line) current = link;
    });
    if (current.hasAttribute('aria-current')) return;
    nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
    current.setAttribute('aria-current', 'location');
  }
  window.addEventListener('scroll', markSection, {passive:true});
  window.addEventListener('resize', markSection);
  markSection();

  // Filter the original HTML bibliography. Links and all papers work without JS.
  const papers = all('.paper');
  const years = $('#year');
  const search = $('#search');
  const more = $('#more');
  const limit = 5;
  let expanded = false;
  let subject = 'all';
  [...new Set(papers.map(el => el.dataset.year))].sort().reverse().forEach(year => {
    years.add(new Option(year, year));
  });
  const titles = papers.map(el => [el.querySelector('h3').textContent, el.querySelector('.authors').textContent,
    el.querySelector('.venue').textContent, el.querySelector('abbr').title].join(' ').toLowerCase());
  function renderList() {
    const query = search.value.trim().toLowerCase().split(/\s+/);
    const active = subject !== 'all' || years.value || search.value.trim();
    let total = 0;
    papers.forEach((paper, i) => {
      const matches = (!years.value || years.value === paper.dataset.year) &&
        (subject === 'all' || subject === paper.dataset.topic) &&
        query.every(q => titles[i].includes(q));
      if (matches) total++;
      paper.hidden = !matches || (!active && !expanded && total > limit);
    });
    all('.filters button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === subject));
    });
    $('#empty').hidden = total !== 0;
    $('#found').textContent = say(total === 1 ? '1 matching publication' : total + ' matching publications', '共 ' + total + ' 篇论文');
    more.hidden = !!active || total <= limit;
    more.setAttribute('aria-expanded', String(expanded));
    more.querySelector('span').textContent = expanded ? say('Show fewer papers', '收起论文') :
      say('View all ' + total + ' publications', '查看全部 ' + total + ' 篇论文');
  }
  function resetList(topic = 'all') {
    subject = topic;
    expanded = false;
    search.value = years.value = '';
    renderList();
  }
  search.addEventListener('input', renderList);
  years.addEventListener('change', renderList);
  $('#clear').addEventListener('click', () => { resetList(); search.focus(); });
  all('.filters button').forEach(button => {
    button.addEventListener('click', () => {
      subject = button.dataset.filter;
      expanded = false;
      renderList();
    });
  });
  all('.area').forEach(link => {
    link.addEventListener('click', () => resetList(link.dataset.filter));
  });
  $('nav a[href="#publications"]').addEventListener('click', () => resetList());
  more.addEventListener('click', () => {
    expanded = !expanded;
    renderList();
    if (!expanded) $('#publications').scrollIntoView();
    else papers[limit]?.querySelector('h3 a').focus({preventScroll:true});
  });
  const revealHash = () => {
    const paper = document.getElementById(location.hash.slice(1));
    if (paper?.matches('.paper') && paper.hidden) {
      resetList();
      expanded = true;
      renderList();
      paper.scrollIntoView();
    }
  };
  window.addEventListener('hashchange', revealHash);

  // News items stay in the HTML so they are straightforward to maintain.
  const earlier = $('#earlier');
  const items = all('#updates li');
  function renderNews() {
    const open = earlier.getAttribute('aria-expanded') === 'true';
    items.forEach((item, i) => item.hidden = i >= 4 && !open);
    earlier.hidden = items.length <= 4;
    earlier.querySelector('.en').textContent = open ? 'Show less' : 'Earlier news';
    earlier.querySelector('.zh').textContent = open ? '收起动态' : '更多动态';
  }
  earlier.addEventListener('click', () => {
    const wasOpen = earlier.getAttribute('aria-expanded') === 'true';
    earlier.setAttribute('aria-expanded', String(!wasOpen));
    renderNews();
    if (wasOpen) $('#news').scrollIntoView();
  });
  renderNews();

  const contact = $('#contact');
  const preview = $('#preview');
  const address = $('.mail-line a').textContent.trim();
  function showContact(event) {
    if (!contact.showModal) return;
    event.preventDefault();
    $('#copied').textContent = '';
    contact.showModal();
    contact.scrollTop = 0;
  }
  $('#contact-button').addEventListener('click', showContact);
  $('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address);
      $('#copied').textContent = say('Email address copied.', '已复制邮箱地址。');
    } catch (_) {
      const range = document.createRange();
      range.selectNodeContents($('.mail-line a'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      $('#copied').textContent = say('Address selected. Use Copy to save it.', '已选中邮箱地址，请手动复制。');
    }
  });
  all('.teaser').forEach(link => {
    link.addEventListener('click', event => {
      if (!preview.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const title = link.closest('.paper').querySelector('h3').textContent;
      $('#figure-title').textContent = title;
      $('#preview img').src = link.href;
      $('#preview img').alt = say('Research figure for ', '论文配图 · ') + title;
      preview.showModal();
    });
  });
  all('dialog').forEach(dialog => {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  });
  const language = $('#language');
  const theme = $('#theme');
  const setLabel = (el, value) => el.setAttribute('aria-label', value);
  function describeTheme() {
    const dark = root.dataset.theme === 'dark';
    setLabel(theme, dark ? say('Switch to light mode', '切换至浅色模式') : say('Switch to dark mode', '切换至深色模式'));
  }
  function translate() {
    document.title = say('Xingqun Qi · 祁星群 | North China Electric Power University', '祁星群 · Xingqun Qi | 华北电力大学');
    language.querySelector('span').textContent = say('中文', 'EN');
    language.lang = say('zh-CN', 'en');
    setLabel(language, say('切换至中文', 'Switch to English'));
    setLabel(menu, say('Navigation menu', '导航菜单'));
    setLabel(nav, say('Main navigation', '主导航'));
    setLabel($('.filters'), say('Research area', '研究方向'));
    setLabel(years, say('Publication year', '论文年份'));
    search.placeholder = say('Search papers', '搜索论文、作者或期刊');
    setLabel(search, search.placeholder);
    years.options[0].text = say('All years', '全部年份');
    setLabel($('#copy'), say('Copy email address', '复制邮箱'));
    all('.close').forEach(el => setLabel(el, say('Close', '关闭')));
    all('.teaser').forEach(el => setLabel(el, say('View figure', '查看大图') + ' · ' + el.closest('.paper').querySelector('h3').textContent));
    const topic = say('Research opportunities at NCEPU', '华北电力大学科研与招生咨询');
    $('#write').href = 'mailto:' + address + '?subject=' + encodeURIComponent(topic);
    describeTheme();
    renderList();
    markSection();
  }
  language.addEventListener('click', () => {
    root.lang = zh() ? 'en' : 'zh-CN';
    const code = zh() ? 'zh' : 'en';
    save('language', code);
    try {
      const url = new URL(location.href);
      url.searchParams.set('lang', code);
      history.replaceState(history.state, '', url);
    } catch (_) { /* Local files can disallow URL changes. */ }
    translate();
  });
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save('theme', root.dataset.theme);
    describeTheme();
  });
  translate();
  revealHash();
})();
