const theme = document.querySelector('#appearance');
const root = document.documentElement;
theme.hidden = false;
theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
theme.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  try {
    localStorage.setItem('appearance', root.dataset.theme);
  } catch {}
});

const printButton = document.querySelector('#print');
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener('click', () => window.print());
}

const filter = document.querySelector('#filter');
if (filter) {
  const category = document.querySelector('#category');
  const year = document.querySelector('#year');
  const results = document.querySelector('.results');
  const groups = document.querySelectorAll('.year');
  const rows = Array.from(document.querySelectorAll('[data-categories]'), item => ({
    item,
    topics: JSON.parse(item.dataset.categories),
    year: item.querySelector('time').dateTime.slice(0, 4),
    text: (item.querySelector('span').textContent + ' ' + item.dataset.tags).toLowerCase()
  }));
  document.querySelector('.filters').hidden = false;

  function search() {
    const query = filter.value.trim().toLowerCase();
    let count = 0;
    for (const row of rows) {
      row.item.hidden = !row.text.includes(query)
        || (category.value !== '' && !row.topics.includes(category.value))
        || (year.value !== '' && row.year !== year.value);
      if (!row.item.hidden) count++;
    }
    for (const group of groups) group.hidden = !group.querySelector('li:not([hidden])');
    results.hidden = !query && !category.value && !year.value;
    results.querySelector('p').textContent = count ? count + (count === 1 ? ' post' : ' posts') : 'No matching posts.';
  }

  filter.addEventListener('input', search);
  category.addEventListener('change', search);
  year.addEventListener('change', search);
  document.querySelector('#reset').addEventListener('click', () => {
    filter.value = category.value = year.value = '';
    search();
    filter.focus();
  });
  window.addEventListener('pageshow', search);
  search();
}

function mountCatalog(article) {
  const headings = [...article.querySelectorAll('.prose :is(h1,h2,h3,h4,h5,h6)')];
  if (!headings.length) return;

  const nav = document.createElement('nav');
  nav.className = 'catalog';
  nav.setAttribute('aria-label', 'Catalog');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'catalog-toggle';
  toggle.setAttribute('aria-label', '文章目录');
  toggle.setAttribute('aria-controls', 'catalog-links');
  const panel = document.createElement('div');
  panel.id = 'catalog-links';
  const levels = [...new Set(headings.map(h => h.tagName))].sort();
  const links = headings.map((heading, i) => {
    if (!heading.id) heading.id = 'section-' + (i + 1);
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(heading.id);
    link.textContent = heading.innerText.trim().replace(/\s+/g, ' ');
    link.style.setProperty('--depth', levels.indexOf(heading.tagName));
    panel.append(link);
    return link;
  });
  nav.append(toggle, panel);
  article.insertBefore(nav, article.querySelector('.prose'));

  const wide = matchMedia('(min-width: 1240px)');
  let current = -1;
  let preview = false;
  function revealCurrent() {
    const link = links[current];
    if (!link || panel.hidden) return;
    const top = link.offsetTop - panel.scrollTop;
    if (top < 6 || top + link.offsetHeight > panel.clientHeight - 6) {
      panel.scrollTop = link.offsetTop - panel.clientHeight / 2;
    }
  }
  function show(open, hovering = false) {
    preview = hovering;
    panel.hidden = !open && !wide.matches;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
    revealCurrent();
  }
  wide.addEventListener('change', () => show(false));
  toggle.addEventListener('click', () => show(panel.hidden || preview));
  nav.addEventListener('pointerenter', event => {
    if (panel.hidden && event.pointerType === 'mouse' && matchMedia('(hover: hover)').matches) show(true, true);
  });
  nav.addEventListener('pointerleave', event => {
    if (preview && event.pointerType === 'mouse' && !panel.contains(document.activeElement)) show(false);
  });
  nav.addEventListener('focusout', event => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) show(false);
  });
  nav.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !wide.matches) {
      toggle.focus({ preventScroll: true });
      show(false);
    }
  });
  panel.addEventListener('click', () => show(false));
  document.addEventListener('pointerdown', event => {
    if (!nav.contains(event.target) && !wide.matches) show(false);
  });

  function track() {
    const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let index = headings.findLastIndex(h => h.getBoundingClientRect().top <= 48);
    if (atEnd) {
      const target = headings.findIndex(h => h.matches(':target') && h.getBoundingClientRect().top >= 0);
      index = target < 0 ? headings.length - 1 : target;
    }
    index = Math.max(0, index);
    if (index === current) return;
    links[current]?.removeAttribute('aria-current');
    current = index;
    links[current].setAttribute('aria-current', 'location');
    revealCurrent();
  }
  show(false);
  track();
  window.addEventListener('scroll', track, { passive: true });
  window.addEventListener('hashchange', track);
  window.addEventListener('resize', track);
  new ResizeObserver(track).observe(article);
}

const post = document.querySelector('article.article');
if (post) mountCatalog(post);
