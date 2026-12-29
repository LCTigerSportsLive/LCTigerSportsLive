(() => {
  'use strict';
  const DAY_MS = 86400000;
  const INACTIVE_DAYS = 28;
  const NEWS_ARCHIVE_DAYS = 30;

  function publicationDay(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const day = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(day) && new Date(day).toISOString().slice(0, 10) === value ? day : null;
  }
  function easternDate(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now);
    const value = type => parts.find(part => part.type === type)?.value;
    return value('year') + '-' + value('month') + '-' + value('day');
  }
  // Keep the existing 30-day rule for individual articles. If the newest
  // publication for a sport is at least four weeks old, archive the whole group.
  function recapArchiveFlags(dates, today) {
    const currentDay = publicationDay(today);
    const days = dates.map(publicationDay);
    if (currentDay === null) return dates.map(() => false);
    const inactive = days.length > 0 && days.every(day => day !== null) &&
      Math.max(...days) <= currentDay - INACTIVE_DAYS * DAY_MS;
    return days.map(day => inactive || (day !== null && day <= currentDay - NEWS_ARCHIVE_DAYS * DAY_MS));
  }
  function dateOf(element) {
    if (publicationDay(element.dataset.published) !== null) return element.dataset.published;
    const match = element.textContent.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\b/);
    const day = match ? Date.parse(match[0] + ' UTC') : NaN;
    return Number.isFinite(day) ? new Date(day).toISOString().slice(0, 10) : null;
  }
  function applyArchive(doc, today = easternDate()) {
    const main = doc.querySelector('main');
    const archive = doc.getElementById('archived-news-events');
    if (!main || !archive) return;
    const sections = [...main.querySelectorAll(':scope > section')];
    const groups = new Map();
    const recapSections = new Set();
    const recapCategories = new Set();
    const generic = [];
    const add = (label, entry) => {
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(entry);
    };

    for (const section of sections) {
      if (section === archive) continue;
      const heading = section.querySelector('h3,h2');
      if (!heading) continue;
      if (/recaps/i.test(heading.textContent)) {
        recapSections.add(section);
        for (const category of section.querySelectorAll('[data-recap-category]')) recapCategories.add(category);
        for (const link of section.querySelectorAll('a.primary')) {
          const category = link.closest('[data-recap-category]');
          add(category?.dataset.recapCategory || heading.textContent.trim(), { element: link, isLink: true });
        }
      } else if (section.dataset.recapCategory) {
        // Standalone recap articles (such as bowling results) use the same
        // group-wide cutoff without being mistaken for generic news.
        add(section.dataset.recapCategory, { element: section, isLink: false });
      } else {
        generic.push(section);
      }
    }

    for (const [label, entries] of groups) {
      const flags = recapArchiveFlags(entries.map(entry => dateOf(entry.element)), today);
      if (!flags.some(Boolean)) continue;
      const group = doc.createElement('div');
      group.className = 'archived-recap-group';
      const heading = doc.createElement('h3');
      heading.textContent = label;
      group.append(heading);
      for (const [i, entry] of entries.entries()) {
        if (!flags[i]) continue;
        group.append(entry.element);
        if (entry.isLink) group.append(doc.createTextNode(' '));
      }
      archive.append(group);
    }

    // Remove empty sport/category headings, not just their recap links.
    for (const category of recapCategories) {
      if (!category.querySelector('a.primary')) category.remove();
    }
    for (const section of recapSections) {
      if (!section.querySelector('a.primary')) section.remove();
    }
    const currentDay = publicationDay(today);
    if (currentDay !== null) {
      for (const section of generic) {
        const day = publicationDay(dateOf(section));
        if (day !== null && day <= currentDay - NEWS_ARCHIVE_DAYS * DAY_MS) archive.append(section);
      }
    }
    const empty = doc.getElementById('archive-empty');
    if (empty) empty.hidden = archive.children.length > 2;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { publicationDay, easternDate, recapArchiveFlags, applyArchive };
  } else {
    applyArchive(document);
  }
})();
