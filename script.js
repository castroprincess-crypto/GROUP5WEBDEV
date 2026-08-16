/* Capture-phase listener: 'error' events don't bubble, and images referenced in the
   markup (gallery1.jpg, paddle.jpg, etc.) start loading before DOMContentLoaded fires,
   so this has to be registered immediately rather than inside the DOMContentLoaded block. */
function markImageFallback(img) {
  const wrap = img.closest('.product-img-wrap, .slide') || img.parentElement;
  wrap.classList.add('img-fallback');
  img.style.display = 'none';
}
document.addEventListener('error', (e) => {
  if (e.target && e.target.tagName === 'IMG') markImageFallback(e.target);
}, true);

document.addEventListener('DOMContentLoaded', () => {

  // Catch any broken images that already failed before the listener above attached.
  document.querySelectorAll('img').forEach(img => {
    if (img.complete && img.naturalWidth === 0) markImageFallback(img);
  });


  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- LOADER ---------- */
  const loader = document.getElementById('loader');
  window.addEventListener('load', () => {
    setTimeout(() => loader.classList.add('hidden'), 500);
  });
  // fallback in case 'load' already fired
  setTimeout(() => loader.classList.add('hidden'), 2500);

  /* ---------- DARK MODE ---------- */
  const darkBtn = document.getElementById('darkMode');
  const savedTheme = localStorage.getItem('cph-theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    darkBtn.textContent = '☀️';
  }
  darkBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    darkBtn.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('cph-theme', isDark ? 'dark' : 'light');
  });

  /* ---------- MOBILE MENU ---------- */
  const menuBtn = document.getElementById('menuBtn');
  const navMenu = document.getElementById('navMenu');
  menuBtn.addEventListener('click', () => navMenu.classList.toggle('open'));
  navMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navMenu.classList.remove('open')));

  /* ---------- NAV SCROLL STATE ---------- */
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  });

  /* ---------- SCROLL REVEAL (fade + rise, staggered) ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.transitionDelay = (i % 3) * 0.08 + 's';
    io.observe(el);
  });

  /* ---------- STATS COUNT-UP ---------- */
  const statNums = document.querySelectorAll('.stats h2[data-count]');
  const statIO = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimal || '0');
      const duration = 1200;
      const start = performance.now();
      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const value = target * progress;
        el.textContent = decimals ? value.toFixed(decimals) : Math.round(value);
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = (decimals ? target.toFixed(decimals) : target) + (target >= 4 && target < 6 ? '★' : '+');
      }
      requestAnimationFrame(tick);
      statIO.unobserve(el);
    });
  }, { threshold: 0.4 });
  statNums.forEach(el => statIO.observe(el));

  /* ---------- HERO SLIDER ---------- */
  const slides = document.querySelectorAll('.hero-slider .slide');
  const dotsWrap = document.getElementById('sliderDots');
  let current = 0;
  slides.forEach((_, i) => {
    const dot = document.createElement('span');
    if (i === 0) dot.classList.add('active');
    dot.addEventListener('click', () => goToSlide(i));
    dotsWrap.appendChild(dot);
  });
  const dots = dotsWrap.querySelectorAll('span');
  function goToSlide(i) {
    slides[current].classList.remove('active');
    dots[current].classList.remove('active');
    current = i;
    slides[current].classList.add('active');
    dots[current].classList.add('active');
  }
  setInterval(() => goToSlide((current + 1) % slides.length), 5000);

  /* ---------- HERO VISUAL: cursor parallax on floating chips + ball ---------- */
  const hero = document.getElementById('home');
  const heroVisual = document.getElementById('heroVisual');
  if (hero && heroVisual && !reduceMotion) {
    const floatEls = heroVisual.querySelectorAll('.float-card, .hero-ball-wrap');
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      floatEls.forEach((el, i) => {
        const depth = 10 + i * 6;
        el.style.transform = `translate(${x * depth}px, ${y * depth}px)`;
      });
    });
    hero.addEventListener('mouseleave', () => {
      floatEls.forEach(el => { el.style.transform = 'translate(0,0)'; });
    });
  }

  /* ---------- HERO NEXT-AVAILABLE CHIP ---------- */
  const heroNextTime = document.getElementById('heroNextTime');
  if (heroNextTime) {
    const slots = ['6:00 AM', '8:00 AM', '2:00 PM', '4:00 PM', '6:00 PM'];
    const now = new Date();
    const upcoming = slots.find(s => {
      const [time, meridiem] = s.split(' ');
      let [h] = time.split(':').map(Number);
      if (meridiem === 'PM' && h !== 12) h += 12;
      return h > now.getHours();
    }) || slots[0];
    const label = slots.indexOf(upcoming) === 0 && upcoming === slots[0] && now.getHours() >= 20 ? 'Tomorrow' : 'Today';
    heroNextTime.textContent = `${label}, ${upcoming}`;
  }

  /* ---------- AMBIENT BALLS + WAVES: scroll parallax ---------- */
  const ambientBalls = document.querySelectorAll('.pb-ball.amb');
  const waveField = document.querySelector('.wave-field');
  if (!reduceMotion) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        ambientBalls.forEach(ball => {
          const depth = parseFloat(ball.dataset.depth || '0.2');
          ball.style.transform = `translateY(${-y * depth}px)`;
        });
        if (waveField) waveField.style.transform = `translateY(${y * 0.06}px)`;
        ticking = false;
      });
    });
  }

  /* ---------- 3D TILT CARDS ---------- */
  document.querySelectorAll('.tilt-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(800px) rotateY(0) rotateX(0) translateY(0)';
    });
  });

  /* ---------- COURT OPEN / CLOSED STATUS CHIPS ---------- */
  const hourNow = new Date().getHours() + new Date().getMinutes() / 60;
  document.querySelectorAll('.card[data-open]').forEach(card => {
    const open = parseFloat(card.dataset.open);
    const close = parseFloat(card.dataset.close);
    const isOpen = hourNow >= open && hourNow < close;
    card.classList.toggle('is-closed', !isOpen);
    const statusText = card.querySelector('.status-text');
    if (statusText) statusText.textContent = isOpen ? 'Open now' : 'Closed now';
  });

  /* ---------- BOOK NOW -> REGISTER FORM ---------- */
  const serviceSelect = document.getElementById('serviceType');
  const locationSelect = document.getElementById('preferredLocation');
  const courtFields = document.getElementById('courtFields');
  const equipmentFields = document.getElementById('equipmentFields');
  const servicePills = document.querySelectorAll('#servicePills .pill');

  function syncInteractiveBoxes() {
    const val = serviceSelect.value;
    courtFields.classList.toggle('open', val === 'Court Booking');
    equipmentFields.classList.toggle('open', val === 'Equipment Purchase');
    servicePills.forEach(p => p.classList.toggle('active', p.dataset.value === val));
  }
  serviceSelect.addEventListener('change', syncInteractiveBoxes);
  servicePills.forEach(pill => {
    pill.addEventListener('click', () => {
      serviceSelect.value = pill.dataset.value;
      syncInteractiveBoxes();
    });
  });
  syncInteractiveBoxes();

  document.querySelectorAll('.book-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      serviceSelect.value = 'Court Booking';
      locationSelect.value = btn.dataset.court;
      syncInteractiveBoxes();
      document.getElementById('register').scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---------- PRODUCT MODAL ---------- */
  const modal = document.getElementById('productModal');
  const productImage = document.getElementById('productImage');
  const productName = document.getElementById('productName');
  const productPrice = document.getElementById('productPrice');
  const productDescription = document.getElementById('productDescription');
  const quantityInput = document.getElementById('quantity');
  const cartMessage = document.getElementById('cartMessage');
  const equipmentProduct = document.getElementById('equipmentProduct');

  document.querySelectorAll('.view-product').forEach(btn => {
    btn.addEventListener('click', () => {
      const wrap = productImage.closest('.product-img-wrap');
      wrap.classList.remove('img-fallback');
      productImage.style.display = '';
      productImage.src = btn.dataset.image;
      productImage.alt = btn.dataset.name;
      productName.textContent = btn.dataset.name;
      productPrice.textContent = btn.dataset.price;
      productDescription.textContent = btn.dataset.description;
      quantityInput.value = 1;
      cartMessage.textContent = '';
      modal.classList.add('active');
    });
  });

  document.querySelector('.close-product').addEventListener('click', () => modal.classList.remove('active'));
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });

  document.getElementById('addCart').addEventListener('click', () => {
    cartMessage.textContent = `Added ${quantityInput.value} × ${productName.textContent} to your cart.`;
    serviceSelect.value = 'Equipment Purchase';
    if (equipmentProduct) {
      const optionText = productName.textContent.includes('Paddle') ? 'Pickleball Paddle'
        : productName.textContent.includes('Shoe') ? 'Pickleball Shoes'
        : productName.textContent.includes('Outfit') ? 'Pickleball Outfit'
        : '';
      if (optionText) equipmentProduct.value = optionText;
    }
    syncInteractiveBoxes();
  });

  /* ---------- FORM SUCCESS FEEDBACK ---------- */
  const form = document.getElementById('registerForm');
  form.addEventListener('submit', () => {
    const btn = form.querySelector('.submit-btn');
    btn.querySelector('span').textContent = 'Sending...';
    btn.disabled = true;
  });

});