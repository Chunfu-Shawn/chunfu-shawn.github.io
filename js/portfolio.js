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
