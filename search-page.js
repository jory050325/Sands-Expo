const searchEvents = window.EXPO_EVENTS || [];
const params = new URLSearchParams(location.search);
const searchField = document.querySelector('#search-page-input');
const searchForm = document.querySelector('#search-page-form');
const suggestionBox = document.querySelector('#search-page-suggestions');
const resultGrid = document.querySelector('#search-result-grid');
const query = (params.get('q') || '').trim();
searchField.value = query;
document.querySelector('#search-query-copy').textContent = query ? `Showing exhibitions related to “${query}”.` : 'Search by exhibition, industry, organiser or keyword.';

function scoreEvent(event, value) {
  const q = value.toLocaleLowerCase().trim();
  const title = (event.title || '').toLocaleLowerCase();
  const category = (event.category || '').toLocaleLowerCase();
  const data = event.extraData || {};
  const fields = [event.description, event.venue, data.chineseName, data.organizer, data.notes, data.verificationNotes].filter(Boolean).join(' ').toLocaleLowerCase();
  const words = q.split(/\s+/).filter(word => word.length > 1);
  const searchableText = [title, category, fields].join(' ');
  if (words.length > 1 && !words.every(word => searchableText.includes(word))) return 0;
  let score = 0;
  if (title === q) score += 120;
  else if (title.startsWith(q)) score += 95;
  else if (title.includes(q)) score += 72;
  if (category.includes(q)) score += 52;
  if ((data.chineseName || '').toLocaleLowerCase().includes(q)) score += 66;
  if ((data.organizer || '').toLocaleLowerCase().includes(q)) score += 32;
  if (fields.includes(q)) score += 18;
  for (const word of words) {
    if (title.includes(word)) score += 15;
    else if (category.includes(word)) score += 10;
    else if (fields.includes(word)) score += 4;
  }
  return score;
}

function startTime(event) {
  const firstDate = (event.date || '').split(' / ')[0];
  return Date.parse(firstDate) || 0;
}

function titleMatchRank(event, value) {
  const q = value.toLocaleLowerCase().trim();
  const title = (event.title || '').toLocaleLowerCase();
  if (title === q) return 3;
  if (title.startsWith(q)) return 2;
  if (title.includes(q)) return 1;
  return 0;
}

function rankedEvents(value) {
  return searchEvents.map(event => ({ event, score: scoreEvent(event, value), titleRank: titleMatchRank(event, value) }))
    .filter(item => item.score > 0)
    .sort((a, b) => {
      if (a.titleRank && b.titleRank && a.titleRank === b.titleRank) {
        return startTime(b.event) - startTime(a.event) || b.score - a.score;
      }
      return b.titleRank - a.titleRank || b.score - a.score || startTime(b.event) - startTime(a.event);
    });
}

function makeCard(event) {
  const card = document.createElement('a');
  card.className = 'event-card';
  card.href = `detail.html?id=${encodeURIComponent(event.id)}`;
  if (event.image) {
    const image = document.createElement('img');
    image.src = event.image;
    image.alt = event.title;
    image.loading = 'lazy';
    image.decoding = 'async';
    card.append(image);
  } else {
    const placeholder = document.createElement('div');
    placeholder.className = 'event-photo-placeholder';
    placeholder.innerHTML = '<span>Event image<br><b>IMAGE TO BE ADDED</b></span>';
    card.append(placeholder);
  }
  const content = document.createElement('div');
  content.className = 'event-content';
  const topline = document.createElement('div');
  topline.className = 'event-card-top';
  const category = document.createElement('span');
  category.className = 'event-category';
  category.textContent = event.category;
  const quarter = document.createElement('span');
  quarter.className = 'event-quarter';
  quarter.textContent = event.quarter;
  topline.append(category, quarter);
  const title = document.createElement('h3');
  title.textContent = event.title;
  const description = document.createElement('p');
  description.textContent = event.description;
  const foot = document.createElement('div');
  foot.className = 'event-card-foot';
  const date = document.createElement('span');
  date.textContent = (event.date || '').replaceAll('-', '.').replace(' / ', ' — ');
  const details = document.createElement('b');
  details.textContent = 'Event details ↗';
  foot.append(date, details);
  content.append(topline, title, description, foot);
  card.append(content);
  return card;
}

function renderResults() {
  const ranked = query ? rankedEvents(query) : [];
  document.querySelector('#search-result-summary').textContent = query
    ? `${ranked.length} ${ranked.length === 1 ? 'exhibition' : 'exhibitions'} matching “${query}”`
    : 'Enter a search term to explore the archive';
  resultGrid.replaceChildren();
  if (!query) return;
  if (!ranked.length) {
    const empty = document.createElement('div');
    empty.className = 'no-results search-empty';
    const title = document.createElement('b');
    title.textContent = `No exhibitions found for “${query}”`;
    const hint = document.createElement('span');
    hint.textContent = 'Try a different exhibition name, industry or organiser.';
    empty.append(title, hint);
    resultGrid.append(empty);
    return;
  }
  ranked.forEach(({ event }) => resultGrid.append(makeCard(event)));
}

function renderSuggestions(value) {
  suggestionBox.replaceChildren();
  const text = value.trim();
  if (!text) {
    suggestionBox.hidden = true;
    searchField.setAttribute('aria-expanded', 'false');
    return;
  }
  const heading = document.createElement('div');
  heading.className = 'suggestion-heading';
  heading.textContent = 'Suggested exhibitions';
  suggestionBox.append(heading);
  const matches = rankedEvents(text).slice(0, 6);
  if (!matches.length) {
    const empty = document.createElement('div');
    empty.className = 'suggestions-empty';
    empty.textContent = 'No matching exhibitions yet';
    suggestionBox.append(empty);
  } else matches.forEach(({ event }) => {
    const link = document.createElement('a');
    link.className = 'search-suggestion';
    link.href = `detail.html?id=${encodeURIComponent(event.id)}`;
    link.setAttribute('role', 'option');
    const copy = document.createElement('span');
    copy.className = 'suggestion-copy';
    const title = document.createElement('b');
    title.textContent = event.title;
    const meta = document.createElement('small');
    meta.textContent = `${event.category} · ${event.quarter}`;
    const arrow = document.createElement('span');
    arrow.className = 'suggestion-arrow';
    arrow.textContent = '↗';
    copy.append(title, meta);
    link.append(copy, arrow);
    suggestionBox.append(link);
  });
  suggestionBox.hidden = false;
  searchField.setAttribute('aria-expanded', 'true');
}

searchField.addEventListener('input', () => renderSuggestions(searchField.value));
searchField.addEventListener('focus', () => renderSuggestions(searchField.value));
searchField.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    suggestionBox.hidden = true;
    searchField.setAttribute('aria-expanded', 'false');
  }
});
searchForm.addEventListener('submit', event => {
  const value = searchField.value.trim();
  if (!value) {
    event.preventDefault();
    searchField.focus();
    return;
  }
  event.preventDefault();
  location.assign(`search.html?q=${encodeURIComponent(value)}`);
});
document.addEventListener('click', event => {
  if (!event.target.closest('.search-container')) {
    suggestionBox.hidden = true;
    searchField.setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchField.focus();
    renderSuggestions(searchField.value);
  }
});
resultGrid.addEventListener('click', event => {
  const card = event.target.closest('.event-card[href]');
  if (!card || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  event.preventDefault();
  card.classList.add('is-opening');
  window.setTimeout(() => location.assign(card.href), 60);
});
renderResults();
