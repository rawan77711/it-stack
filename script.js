/* script.js - all the JavaScript of the site, in one file.
   Each part runs only on the page that has its elements:
   0) All pages: the 3-lines menu button on phones
   1) Home: slider (faculty video + latest news), changes every 10 seconds
   2) Latest News: search box for the news cards
   3) Mid-Term / Final pages: search for a course (day and time) */
(function () {
  'use strict';

  // If this file is linked twice in the same page, the second copy does nothing
  // (otherwise every button and every search would be created twice).
  if (window.__itStackScriptLoaded) return;
  window.__itStackScriptLoaded = true;

  /* ===== 0) PHONE MENU: the button with 3 lines opens the links ===== */
  var topNav = document.querySelector('nav');
  var topLinks = topNav && topNav.querySelector('.nav-links');
  if (topNav && topLinks && !topNav.querySelector('.nav-toggle')) {
    var menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'nav-toggle';
    menuBtn.setAttribute('aria-label', 'Menu');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.innerHTML = '<span></span><span></span><span></span>';
    menuBtn.style.display = 'none'; // hidden until mobile.css (the latest one) shows it on phones
    topNav.insertBefore(menuBtn, topLinks);

    var setMenu = function (open) {
      topNav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    menuBtn.addEventListener('click', function () { setMenu(!topNav.classList.contains('open')); });
    topLinks.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', function (e) { if (!topNav.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* ===== 1) HOME SLIDER ===== */
  var slider = document.getElementById('news-slider');
  if (slider) {
    var slides = slider.querySelectorAll('.slide');
    var dots = slider.querySelector('.slider-dots');
    var videoSlide = slider.querySelector('.slide-video');
    var video = videoSlide.querySelector('video');
    var DELAY = 3000; // 3 seconds
    var current = 0, timer = null, hover = false;

    var isPlaying = function () { return !video.paused && !video.ended; };
    function stopVideo() {
      video.pause(); video.controls = false; video.muted = true;
      videoSlide.classList.remove('playing');
    }
    function show(n) {
      current = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        s.classList.toggle('active', k === current);
        s.setAttribute('aria-hidden', k === current ? 'false' : 'true');
        Array.prototype.forEach.call(s.querySelectorAll('a,button'), function (el) { el.tabIndex = k === current ? 0 : -1; });
      });
      Array.prototype.forEach.call(dots.children, function (d, k) { d.classList.toggle('active', k === current); });
      if (current !== 0) stopVideo();
    }
    function restart() {
      clearInterval(timer);
      timer = setInterval(function () { if (!hover && !isPlaying()) show(current + 1); }, DELAY);
    }

    slides.forEach(function (s, n) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Go to slide ' + (n + 1));
      b.addEventListener('click', function () { show(n); restart(); });
      dots.appendChild(b);
    });
    slider.querySelector('.prev').addEventListener('click', function () { show(current - 1); restart(); });
    slider.querySelector('.next').addEventListener('click', function () { show(current + 1); restart(); });
    slider.addEventListener('mouseenter', function () { hover = true; });
    slider.addEventListener('mouseleave', function () { hover = false; });
    // the first slide shows a preview of the video; the button starts it with sound
    videoSlide.querySelector('.play-btn').addEventListener('click', function () {
      videoSlide.classList.add('playing');
      video.controls = true; video.muted = false;
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    });

    show(0);
    restart();
  }

  /* ===== 2) LATEST NEWS SEARCH ===== */
  var newsBox = document.getElementById('news-search');
  if (newsBox) {
    var list = document.querySelector('main.news');
    var cards = Array.prototype.slice.call(list.querySelectorAll('.card'));
    var info = document.getElementById('news-count');
    var none = document.getElementById('news-none');
    cards.forEach(function (c, n) {
      c._order = n;
      
    });
    // "exams" also finds "exam": we compare the words without a final "s"
    var stem = function (w) { return w.replace(/s$/, ''); };

    newsBox.addEventListener('input', function () {
      var words = newsBox.value.toLowerCase().split(/\s+/).filter(Boolean).map(stem);
      var shown = [];
      cards.forEach(function (c) {
        c._text = (c.textContent + ' ' + (c.getAttribute('data-keywords') || '')).toLowerCase();
        c._score = words.filter(function (w) { return c._text.indexOf(w) > -1; }).length;
        c.hidden = words.length > 0 && c._score === 0;
        if (!c.hidden) shown.push(c);
      });
      // best matches first; with an empty box we go back to the normal order
      shown.sort(function (a, b) { return words.length ? b._score - a._score || a._order - b._order : a._order - b._order; });
      shown.forEach(function (c) { list.appendChild(c); });
      list.appendChild(none);
      none.hidden = shown.length > 0;
      info.textContent = words.length ? shown.length + (shown.length === 1 ? ' result' : ' results') + ' for "' + newsBox.value.trim() + '"' : '';
    });
  }

  /* ===== 3) EXAM TABLES: FIND A COURSE ===== */
  var examBox = document.getElementById('exam-q');
  if (examBox) {
    var out = document.getElementById('exam-results');
    var tables = document.querySelector('.tabs'); // the big table
    var add = function (parent, tag, text, cls) {
      var e = document.createElement(tag);
      e.textContent = text;
      if (cls) e.className = cls;
      parent.appendChild(e);
      return e;
    };

    // The courses are read from the "Day by Day" tables at EVERY search (not once at the start),
    // so the results always use the language that is on the page now (English or Arabic).
    function readCourses() {
      var courses = [];
      document.querySelectorAll('.day-panel').forEach(function (panel) {
        var day = panel.querySelector('h3').textContent.replace(/\s+/g, ' ').trim();
        var time = '', slot = '';
        panel.querySelectorAll('tbody tr').forEach(function (row) {
          var td = row.querySelectorAll('td');
          if (td.length >= 4) { time = td[0].textContent.trim(); slot = td[1].textContent.trim(); }
          var code = td[td.length - 2].textContent.trim();
          var title = td[td.length - 1].textContent.trim();
          courses.push({ code: code, title: title, day: day, time: time, slot: slot, text: (code + ' ' + title).toLowerCase() });
        });
      });
      return courses;
    }

    function runSearch() {
      var words = examBox.value.toLowerCase().split(/\s+/).filter(Boolean);
      out.textContent = '';
      tables.hidden = words.length > 0; // while searching, only the related courses are shown
      if (!words.length) return;
      var hits = readCourses().filter(function (c) {
        var tight = c.text.replace(/\s+/g, ''); // so "int421" also finds "INT 421"
        return words.every(function (w) { return c.text.indexOf(w) > -1 || tight.indexOf(w) > -1; });
      }).slice(0, 30);
      if (!hits.length) { add(out, 'p', 'No course found. Try another word or the course code.', 'search-info'); return; }
      hits.forEach(function (c) {
        var box = add(out, 'div', '', 'exam-hit');
        add(box, 'strong', c.code);
        add(box, 'span', c.title);
        add(box, 'p', c.day + '  \u00b7  ' + c.time + '  \u00b7  Slot ' + c.slot);
      });
    }

    examBox.addEventListener('input', runSearch);
    // when the language button is pressed, we search again so the results change language too
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.lang-toggle')) setTimeout(runSearch, 60);
    });
  }
})();
