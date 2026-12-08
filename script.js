(function () {
  'use strict';

  /* ---------- Header & mobile nav ---------- */
  const header = document.querySelector('.site-header');
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  function syncHeader() {
    header.classList.toggle('scrolled', window.scrollY > 40);
  }

  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  navToggle.addEventListener('click', function () {
    const open = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
  });

  navLinks.addEventListener('click', function (event) {
    if (event.target.closest('a')) {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- Active nav link ---------- */
  const sectionLinks = Array.prototype.slice.call(
    document.querySelectorAll('.nav-links a[href^="#"]:not(.btn)')
  );
  const sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const id = '#' + entry.target.id;
          sectionLinks.forEach(function (link) {
            link.classList.toggle('active', link.getAttribute('href') === id);
          });
        });
      },
      { rootMargin: '-42% 0px -52% 0px' }
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  /* ---------- Room availability ---------- */
  const rooms = [
    { name: 'Deluxe Sea View', total: 8, remaining: 4 },
    { name: 'Private Pool Villa', total: 4, remaining: 1 },
    { name: 'Beachfront Suite', total: 3, remaining: 0 }
  ];

  const availabilityList = document.getElementById('availability-list');
  const availabilityUpdated = document.getElementById('availability-updated');

  function statusOf(room) {
    if (room.remaining === 0) {
      return { cls: 'bad', label: 'เต็ม' };
    }
    if (room.remaining <= 2) {
      return { cls: 'warn', label: 'เหลือน้อย ' + room.remaining + ' ห้อง' };
    }
    return { cls: 'ok', label: 'ว่าง ' + room.remaining + ' ห้อง' };
  }

  function renderAvailability() {
    availabilityList.innerHTML = '';

    rooms.forEach(function (room) {
      const status = statusOf(room);

      const row = document.createElement('div');
      row.className = 'room-status';

      const main = document.createElement('div');
      main.className = 'room-status-main';

      const top = document.createElement('div');
      top.className = 'room-status-top';

      const name = document.createElement('h4');
      name.textContent = room.name;

      const badge = document.createElement('span');
      badge.className = 'status-badge ' + status.cls;
      badge.textContent = status.label;

      top.appendChild(name);
      top.appendChild(badge);

      const meter = document.createElement('div');
      meter.className = 'meter ' + status.cls;
      meter.setAttribute('role', 'img');
      meter.setAttribute('aria-label', 'ว่าง ' + room.remaining + ' จาก ' + room.total + ' ห้อง');

      const fill = document.createElement('span');
      fill.style.width = (room.remaining / room.total) * 100 + '%';
      meter.appendChild(fill);

      const caption = document.createElement('small');
      caption.textContent =
        room.remaining > 0
          ? 'ว่าง ' + room.remaining + ' จาก ' + room.total + ' ห้อง'
          : 'ไม่มีห้องว่างในขณะนี้ (ทั้งหมด ' + room.total + ' ห้อง)';

      main.appendChild(top);
      main.appendChild(meter);
      main.appendChild(caption);

      const action = document.createElement('a');
      action.className = 'status-action';
      action.href = '#contact-channels';
      action.textContent = 'สอบถามห้องนี้';

      row.appendChild(main);
      row.appendChild(action);
      availabilityList.appendChild(row);
    });

    if (availabilityUpdated) {
      const time = new Intl.DateTimeFormat('th-TH', {
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date());
      availabilityUpdated.textContent = time + ' น.';
    }
  }

  renderAvailability();

  /* ---------- Comments (localStorage) ---------- */
  const STORAGE_KEY = 'saithong-resort-comments-v1';
  const MAX_COMMENTS = 50;
  const STAR_PATH =
    'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z';

  const seedComments = [
    {
      id: 'seed-1',
      name: 'คุณมินท์',
      rating: 5,
      date: '2026-11-28T18:30:00+07:00',
      text: 'ห้องสะอาดมาก วิวทะเลจากระเบียงสวยเหมือนในรูป พนักงานต้อนรับใจดี ประทับใจตั้งแต่เช็กอิน'
    },
    {
      id: 'seed-2',
      name: 'คุณต้น',
      rating: 4,
      date: '2026-11-14T09:10:00+07:00',
      text: 'ทำเลดี เดินไปหาดอ่าวนางแค่ไม่กี่นาที อาหารเช้ามีให้เลือกหลากหลาย กลับมาพักอีกแน่นอน'
    },
    {
      id: 'seed-3',
      name: 'คุณแนน',
      rating: 5,
      date: '2026-10-30T20:45:00+07:00',
      text: 'พักวิลล่ามีสระส่วนตัว เงียบสงบมาก เหมาะกับมาพักผ่อนเติมพลังจริง ๆ'
    }
  ];

  const commentList = document.getElementById('comment-list');
  const commentForm = document.getElementById('comment-form');
  const formMsg = document.getElementById('form-msg');
  const ratingSummary = document.getElementById('rating-summary');
  const nameInput = document.getElementById('comment-name');
  const textInput = document.getElementById('comment-text');

  const dateFormat = new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  let comments = loadComments();

  function loadComments() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return seedComments.slice();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return seedComments.slice();
      return parsed.filter(function (item) {
        return (
          item &&
          typeof item.name === 'string' &&
          typeof item.text === 'string' &&
          Number.isFinite(item.rating)
        );
      });
    } catch (error) {
      return seedComments.slice();
    }
  }

  function saveComments() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
    } catch (error) {
      /* storage may be unavailable (private mode) */
    }
  }

  function starSvg(isOff) {
    return (
      '<svg viewBox="0 0 24 24" aria-hidden="true"' +
      (isOff ? ' class="off"' : '') +
      '><path d="' +
      STAR_PATH +
      '"/></svg>'
    );
  }

  function starsMarkup(rating) {
    let markup = '';
    for (let i = 1; i <= 5; i += 1) {
      markup += starSvg(i > rating);
    }
    return markup;
  }

  function renderSummary() {
    if (!ratingSummary) return;
    const count = comments.length;
    if (!count) {
      ratingSummary.textContent = 'ยังไม่มีความคิดเห็น';
      return;
    }
    const average = comments.reduce(function (sum, item) {
      return sum + item.rating;
    }, 0) / count;
    ratingSummary.textContent = average.toFixed(1) + ' / 5 · ' + count + ' ความคิดเห็น';
  }

  function renderComments() {
    commentList.innerHTML = '';

    comments.forEach(function (comment) {
      const item = document.createElement('li');
      item.className = 'comment';

      const avatar = document.createElement('span');
      avatar.className = 'comment-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = comment.name.trim().charAt(0) || '?';

      const main = document.createElement('div');
      main.className = 'comment-main';

      const head = document.createElement('div');
      head.className = 'comment-head';

      const nameEl = document.createElement('span');
      nameEl.className = 'comment-name';
      nameEl.textContent = comment.name;

      const dateEl = document.createElement('span');
      dateEl.className = 'comment-date';
      const date = new Date(comment.date);
      dateEl.textContent = Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);

      head.appendChild(nameEl);
      head.appendChild(dateEl);

      const stars = document.createElement('span');
      stars.className = 'comment-stars';
      stars.setAttribute('aria-label', comment.rating + ' จาก 5 ดาว');
      stars.innerHTML = starsMarkup(comment.rating);

      const text = document.createElement('p');
      text.className = 'comment-text';
      text.textContent = comment.text;

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'comment-delete';
      remove.dataset.delete = comment.id;
      remove.setAttribute('aria-label', 'ลบความคิดเห็นของ ' + comment.name);
      remove.textContent = 'ลบความคิดเห็นนี้';

      main.appendChild(head);
      main.appendChild(stars);
      main.appendChild(text);
      main.appendChild(remove);

      item.appendChild(avatar);
      item.appendChild(main);
      commentList.appendChild(item);
    });

    renderSummary();
  }

  commentForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const name = nameInput.value.trim();
    const text = textInput.value.trim();
    const ratingValue = new FormData(commentForm).get('rating');
    const rating = ratingValue ? Number(ratingValue) : 5;

    if (!name || !text) {
      formMsg.textContent = 'กรุณากรอกชื่อและความคิดเห็นให้ครบถ้วน';
      formMsg.classList.remove('success');
      (name ? textInput : nameInput).focus();
      return;
    }

    comments.unshift({
      id: 'c-' + Date.now(),
      name: name,
      rating: rating,
      text: text,
      date: new Date().toISOString()
    });

    if (comments.length > MAX_COMMENTS) {
      comments.length = MAX_COMMENTS;
    }

    saveComments();
    renderComments();
    commentForm.reset();

    formMsg.textContent = 'ขอบคุณสำหรับความคิดเห็นของคุณ';
    formMsg.classList.add('success');

    window.setTimeout(function () {
      formMsg.textContent = '';
      formMsg.classList.remove('success');
    }, 4000);
  });

  commentList.addEventListener('click', function (event) {
    const button = event.target.closest('[data-delete]');
    if (!button) return;

    comments = comments.filter(function (comment) {
      return comment.id !== button.dataset.delete;
    });

    saveComments();
    renderComments();
  });

  renderComments();

  /* ---------- Footer year (Buddhist era) ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear() + 543);
  }
})();
