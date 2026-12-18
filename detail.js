const params = new URLSearchParams(location.search);
const event = (window.EXPO_EVENTS || []).find(item => item.id === params.get('id'));
const main = document.querySelector('#event-detail');

if (!event) {
  main.innerHTML = '<a class="back-link" href="index.html#events">← Event calendar</a><section class="detail-missing"><p class="eyebrow dark"><i></i> EVENT ARCHIVE</p><h1>Event not found</h1><p>Return to the event calendar and select a listed event.</p><a class="modal-done" href="index.html#events">Back to event calendar</a></section>';
} else {
  const data = event.extraData || {};
  document.title = event.title + '｜Marina Bay Sands';
  document.querySelector('#detail-title').textContent = event.title;
  document.querySelector('#detail-category').textContent = event.category;
  document.querySelector('#detail-description').textContent = event.description;
  document.querySelector('#detail-date').textContent = (event.date || 'Dates to be announced').replaceAll('-', '.').replace(' / ', ' — ');
  document.querySelector('#detail-type').textContent = event.category;
  const venueFact = document.querySelector('#detail-venue');
  const floorLink = document.querySelector('.detail-floor-link');
  const assignedFloors = (event.floor || []).filter(floor => floor === 'L1' || floor === 'B2');
  if (assignedFloors.length) {
    floorLink.href = 'index.html?floor=' + encodeURIComponent(assignedFloors[0]) + '#venue';
  } else {
    floorLink.hidden = true;
  }
  venueFact.textContent = event.venue || 'Sands Expo & Convention Centre';
  const venueStatusLabel = /已核实/.test(data.hallStatus || '') ? 'Verified' : /部分已知/.test(data.hallStatus || '') ? 'Partially confirmed' : /推测/.test(data.hallStatus || '') ? 'Estimated from previous editions' : /待定|待核实|未核实/.test(data.hallStatus || '') ? 'To be confirmed' : data.hallStatus;
  if (venueStatusLabel && venueStatusLabel !== 'Verified') venueFact.textContent += ' · ' + venueStatusLabel;

  const source = document.querySelector('#detail-source');
  const sourceUrl = data.officialWebsite || event.source || '';
  if (sourceUrl) {
    source.href = sourceUrl;
    source.textContent = event.sourceLabel === 'Official website' || data.officialWebsite ? 'Visit official website ↗' : 'View event source ↗';
  } else source.hidden = true;

  const photos = event.images?.length ? event.images : (event.image ? [event.image] : []);
  const image = document.querySelector('#detail-image');
  const imageButton = document.querySelector('#gallery-open');
  const galleryControls = document.querySelector('#gallery-controls');
  const galleryCount = document.querySelector('#gallery-count');
  const galleryHint = document.querySelector('#gallery-hint');
  const lightbox = document.querySelector('#photo-lightbox');
  const lightboxImage = document.querySelector('#lightbox-image');
  let photoIndex = 0;
  const setPhoto = index => {
    if (!photos.length) return;
    photoIndex = (index + photos.length) % photos.length;
    const src = photos[photoIndex];
    imageButton.replaceChildren();
    const img = document.createElement('img');
    img.src = src;
    img.alt = event.title + ' — photo ' + (photoIndex + 1);
    img.loading = 'eager';
    img.decoding = 'async';
    imageButton.append(img);
    galleryCount.textContent = String(photoIndex + 1).padStart(2, '0') + ' / ' + String(photos.length).padStart(2, '0');
    document.querySelector('#lightbox-title').textContent = event.title;
    document.querySelector('#lightbox-count').textContent = galleryCount.textContent;
    if (!lightbox.hidden) {
      lightboxImage.src = src;
      lightboxImage.alt = img.alt;
    }
  };
  if (photos.length) {
    image.classList.add('has-photos');
    galleryHint.hidden = false;
    imageButton.setAttribute('aria-label', 'Click or press Enter to enlarge photos of ' + event.title);
    galleryControls.hidden = photos.length < 2;
    setPhoto(0);
    const openPhotoViewer = () => {
      lightbox.hidden = false;
      lightbox.setAttribute('aria-hidden', 'false');
      document.querySelector('.lightbox-prev').hidden = photos.length < 2;
      document.querySelector('.lightbox-next').hidden = photos.length < 2;
      lightboxImage.src = photos[photoIndex];
      lightboxImage.alt = event.title + ' — photo ' + (photoIndex + 1);
      document.body.classList.add('lightbox-open');
      document.querySelector('.lightbox-close').focus();
    };
    imageButton.addEventListener('click', openPhotoViewer);
    imageButton.addEventListener('keydown', key => {
      if (key.key === 'Enter' || key.key === ' ') {
        key.preventDefault();
        openPhotoViewer();
      }
    });
    galleryControls.addEventListener('click', click => {
      const step = click.target.closest('[data-gallery-step]');
      if (step) setPhoto(photoIndex + Number(step.dataset.galleryStep));
    });
    document.querySelector('.lightbox-prev').addEventListener('click', () => setPhoto(photoIndex - 1));
    document.querySelector('.lightbox-next').addEventListener('click', () => setPhoto(photoIndex + 1));
    const closeLightbox = () => {
      lightbox.hidden = true;
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('lightbox-open');
      imageButton.focus();
    };
    document.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', click => { if (click.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', key => {
      if (lightbox.hidden) return;
      if (key.key === 'Escape') closeLightbox();
      if (key.key === 'ArrowLeft' && photos.length > 1) setPhoto(photoIndex - 1);
      if (key.key === 'ArrowRight' && photos.length > 1) setPhoto(photoIndex + 1);
    });
  } else {
    imageButton.disabled = true;
    imageButton.setAttribute('aria-label', 'No event photos available');
  }

  const cjk = /[\u3400-\u9fff]/;
  const englishValue = (value, fallback = '') => !value ? '' : cjk.test(String(value)) ? fallback : value;
  const floorLabel = (event.floor || []).map(floor => floor === 'L1' ? 'Level 1' : floor === 'B2' ? 'Basement 2' : '').filter(Boolean).join(' & ');
  const floorValue = floorLabel ? floorLabel + (/推测/.test(data.floorRaw || '') ? ' (estimated)' : '') : /Level 1 或 Basement 2/.test(data.floorRaw || '') ? 'Unconfirmed (Level 1 or Basement 2)' : '';
  const hallStatus = /已核实/.test(data.hallStatus || '') ? 'Verified' : /部分已知/.test(data.hallStatus || '') ? 'Partially confirmed' : /推测/.test(data.hallStatus || '') ? 'Estimated from previous editions' : /待定/.test(data.hallStatus || '') ? 'To be confirmed' : englishValue(data.hallStatus);
  const areaValue = englishValue(data.exhibitionArea);
  const rows = [
    ['Organiser', englishValue(data.organizer)], ['Exhibition area', areaValue ? (/㎡|m²|sqm/i.test(String(areaValue)) ? areaValue : areaValue + ' sqm') : ''],
    ['Exhibitor count', englishValue(data.exhibitorCount)], ['Exhibitor countries / regions', englishValue(data.exhibitorRegions)], ['Visitor attendance', englishValue(data.visitorCount)],
    ['Event edition', englishValue(data.edition, /往届/.test(data.edition || '') ? 'Previous edition; details to be confirmed' : '')], ['Floor', floorValue],
    ['Halls', event.halls?.length ? event.halls.map(hall => hall.replace('Hall-', 'Hall ')).join(' · ') : ''],
    ['Venue status', hallStatus], ['Highlights', englishValue(data.notes)],
    ['Venue note', englishValue(data.verificationNotes, 'Some venue details are estimates or awaiting confirmation.')]
  ];
  const dataGrid = document.querySelector('#detail-data-grid');
  const usableRows = rows.filter(([, value]) => value && String(value).trim());
  if (usableRows.length) {
    dataGrid.replaceChildren();
    usableRows.forEach(([label, value]) => {
      const row = document.createElement('div');
      const heading = document.createElement('small');
      const content = document.createElement('b');
      heading.textContent = label;
      content.textContent = value;
      row.append(heading, content);
      dataGrid.append(row);
    });
  } else {
    const halls = event.halls && event.halls.length ? event.halls.map(hall => hall.replace('Hall-', 'Hall ')).join(' · ') : 'Not specified';
    dataGrid.innerHTML = '<div><small>Venue & halls</small><b>' + halls + '</b></div>';
  }

  const dateValue = item => new Date((item.date || '').split(' / ')[0]).getTime() || 0;
  const related = (window.EXPO_EVENTS || []).filter(item => item.id !== event.id && item.category === event.category)
    .sort((a, b) => dateValue(b) - dateValue(a)).slice(0, 3);
  document.querySelector('#related-grid').innerHTML = related.map(item => {
    const picture = item.image
      ? '<img src="' + item.image + '" alt="' + item.title + '" loading="lazy" decoding="async">'
      : '<div class="event-photo-placeholder"><span>Event image<br><b>IMAGE TO BE ADDED</b></span></div>';
    return '<a class="event-card related-card" href="detail.html?id=' + encodeURIComponent(item.id) + '">' + picture +
      '<div class="event-content"><div class="event-card-top"><span class="event-category">' + item.category +
      '</span><span class="event-quarter">' + item.quarter + '</span></div><h3>' + item.title + '</h3><p>' +
      item.description + '</p><div class="event-card-foot"><span>' + item.venue + '</span><b>See details ↗</b></div></div></a>';
  }).join('');
}

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduceMotion && event) document.body.classList.add('detail-entering');
document.addEventListener('click', click => {
  const link = click.target.closest('a[href]');
  if (!link || reduceMotion || click.button !== 0 || click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return;
  if (!/^(index|detail)\.html(?:[?#]|$)/.test(link.getAttribute('href'))) return;
  click.preventDefault();
  document.body.classList.add('detail-leaving');
  window.setTimeout(() => window.location.assign(link.href), 60);
});
window.addEventListener('pageshow', () => document.body.classList.remove('detail-leaving'));
