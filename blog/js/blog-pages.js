// Pages: post list, a post (with optional section anchor), daily practice.
(function (B) {
  'use strict';
  const h = SD.h;

  function updatePill() {
    const pill = document.getElementById('blog-pill');
    if (!pill) return;
    const days = Object.keys(B.get('days', {})).length;
    pill.textContent = days ? `🔥 ${days} practice day${days === 1 ? '' : 's'}` : '🏋️ start practice';
  }
  B.updatePill = updatePill;

  SD.pages.home = (app) => {
    app.append(
      h('div', { class: 'page-head' },
        h('h1', {}, 'Blog'),
        h('p', { class: 'lead' }, 'Long-form posts on the soft skills that a technical career quietly depends on: speaking, holding your ground, and being heard. Every post ends in a training plan, not a pep talk.')),
      h('div', { class: 'post-list' }, B.posts.map((p) =>
        h('a', { class: 'card post-card', href: '#/post/' + p.slug },
          h('div', { class: 'meta' }, h('span', {}, p.date), h('span', {}, p.minutes + ' min'), p.tags.map((t) => h('span', { class: 'tag' }, t))),
          h('h2', {}, p.title),
          h('p', {}, p.summary),
          h('span', { style: { color: 'var(--blog)', fontWeight: 700 } }, 'Read →')))),
      h('div', { class: 'section' },
        h('div', { class: 'section-title' }, 'Practice'),
        h('a', { class: 'card post-card', href: '#/practice', style: { borderTopColor: 'var(--good)' } },
          h('h2', {}, '🏋️ Daily 15-minute practice'),
          h('p', {}, 'The drills from the post on one page: topic timer, answer builder, exposure ladder and the 12-week tracker.'))));
  };

  SD.pages.post = (app, slug) => {
    const post = B.post(slug) || B.posts[0];
    B.renderPost(app, post);
    const parts = (location.hash || '').split('/');
    const anchor = parts[3];
    if (anchor) requestAnimationFrame(() => { const el = document.getElementById(anchor); if (el) { el.scrollIntoView({ block: 'start' }); dispatchEvent(new Event('scroll')); } });
  };

  SD.pages.practice = (app) => {
    const card = (title, hint, id) => B.widgetFrame(title, hint, B.widgets[id]());
    app.append(
      h('div', { class: 'page-head' },
        h('h1', {}, '🏋️ Daily practice'),
        h('p', { class: 'lead' }, 'Fifteen minutes. Three drills. Then mark the day. Read the full method in ', h('a', { href: '#/post/speak-up/training' }, 'the training plan'), '.')),
      h('div', { class: 'section' }, card('1 · Talk for 60 seconds', '5 min · the most important drill', 'topic-timer')),
      h('div', { class: 'section' }, card('2 · Build one answer', '5 min · Point, Reason, Example', 'answer-builder')),
      h('div', { class: 'section' }, card('3 · One real rep today', '5 min · pick a rung and do it', 'ladder')),
      h('div', { class: 'section' }, card('Mark the day', 'reps, not feelings', 'plan-tracker')),
      h('div', { class: 'prac-grid' },
        card('Phrase roulette', 'warm-up', 'phrase-roulette'),
        card('Pushback drill', 'defend yourself', 'pushback-drill')));
  };

  document.addEventListener('DOMContentLoaded', updatePill);
})(window.BLOG);
