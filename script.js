/* =========================================================
   NUESTRO 2026 WRAPPED - LÓGICA DE STORIES, CONTADORES Y AUDIO
   ========================================================= */

(() => {
  'use strict';

  // --- Referencias del DOM ---
  const storiesShell = document.getElementById('storiesShell');
  const progressTrack = document.getElementById('progressTrack');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const startBtn = document.getElementById('startBtn');
  const replayBtn = document.getElementById('replayBtn');
  const muteBtn = document.getElementById('muteBtn');

  // --- Estado de la aplicación ---
  let currentIndex = 0;
  let isAudioUnlocked = false;
  let isMuted = false;
  let currentTrackSrc = null;

  // Mapa de pistas de audio (1 instancia <Audio> por cada ruta única en data-audio)
  const audioPool = new Map();

  // Variables para detectar gestos swipe en móvil
  let touchStartX = 0;
  let touchStartY = 0;
  let justSwiped = false;

  /* =========================================================
     1. INICIALIZACIÓN DE BARRAS DE PROGRESO Y AUDIO
     ========================================================= */

  function initProgressBars() {
    progressTrack.innerHTML = '';
    slides.forEach(() => {
      const segment = document.createElement('div');
      segment.className = 'progress-segment';

      const fill = document.createElement('div');
      fill.className = 'progress-fill';

      segment.appendChild(fill);
      progressTrack.appendChild(segment);
    });
    updateProgressBars(currentIndex);
  }

  function updateProgressBars(activeIndex) {
    const segments = progressTrack.querySelectorAll('.progress-segment');
    segments.forEach((segment, idx) => {
      segment.classList.toggle('is-completed', idx < activeIndex);
      segment.classList.toggle('is-active', idx === activeIndex);
    });
  }

  function initAudioPool() {
    slides.forEach((slide) => {
      const src = slide.dataset.audio;
      if (!src || audioPool.has(src)) return;

      const audio = new Audio(src);
      audio.loop = true;
      audio.preload = 'auto';
      audioPool.set(src, audio);
    });
  }

  /**
   * Desbloquea todas las pistas <audio> en el primer toque del usuario
   * (necesario para evitar el bloqueo de autoplay en iOS Safari y Chrome móvil).
   */
  function unlockAllAudio(activeSrc) {
    if (isAudioUnlocked) return;
    isAudioUnlocked = true;

    audioPool.forEach((audio, src) => {
      // La pista que va a sonar de inmediato se reproduce directamente en syncAudioForSlide
      if (src === activeSrc) return;

      audio.muted = true;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            audio.pause();
            audio.currentTime = 0;
            audio.muted = isMuted;
          })
          .catch(() => {
            // Ignora errores si aún no se ha añadido el archivo .mp3 correspondiente
            audio.muted = isMuted;
          });
      }
    });
  }

  /**
   * Gestiona el cambio de música entre diapositivas:
   * - Si comparten el mismo data-audio, continúa sin reiniciarse.
   * - Si cambia, pausa la anterior y reproduce la nueva.
   */
  function syncAudioForSlide(index) {
    if (!isAudioUnlocked) return;

    const nextSrc = slides[index]?.dataset.audio || null;
    if (nextSrc === currentTrackSrc) return;

    // Pausar pista anterior
    if (currentTrackSrc && audioPool.has(currentTrackSrc)) {
      const prevAudio = audioPool.get(currentTrackSrc);
      prevAudio.pause();
      prevAudio.currentTime = 0;
    }

    currentTrackSrc = nextSrc;

    // Reproducir nueva pista
    if (nextSrc && audioPool.has(nextSrc)) {
      const nextAudio = audioPool.get(nextSrc);
      nextAudio.muted = isMuted;
      const playPromise = nextAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Evita errores en consola si el .mp3 todavía no existe en assets/audio/
        });
      }
    }
  }

  function toggleMute() {
    isMuted = !isMuted;
    audioPool.forEach((audio) => {
      audio.muted = isMuted;
    });
    muteBtn.classList.toggle('is-muted', isMuted);
    muteBtn.setAttribute('aria-pressed', String(isMuted));
  }

  /* =========================================================
     2. CONTADORES NUMÉRICOS ANIMADOS DESDE 0
     ========================================================= */

  function animateCounters(slide) {
    const counters = slide.querySelectorAll('[data-count]');
    counters.forEach((el) => {
      if (el._rafId) {
        cancelAnimationFrame(el._rafId);
      }

      const target = Number(el.dataset.count) || 0;
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      const duration = 1100;
      const startTime = performance.now();

      el.textContent = `${prefix}0${suffix}`;

      const tick = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Curva easeOutCubic para un frenado suave al llegar al número final
        const eased = 1 - Math.pow(1 - progress, 3);
        const currentValue = Math.round(target * eased);

        el.textContent = `${prefix}${currentValue.toLocaleString('es-ES')}${suffix}`;

        if (progress < 1) {
          el._rafId = requestAnimationFrame(tick);
        } else {
          el._rafId = null;
        }
      };

      el._rafId = requestAnimationFrame(tick);
    });
  }

  /* =========================================================
     3. NAVEGACIÓN ENTRE DIAPOSITIVAS
     ========================================================= */

  function goToSlide(index) {
    if (index < 0 || index >= slides.length || index === currentIndex) return;

    slides[currentIndex].classList.remove('is-active');
    currentIndex = index;
    slides[currentIndex].classList.add('is-active');

    updateProgressBars(currentIndex);
    animateCounters(slides[currentIndex]);
    syncAudioForSlide(currentIndex);
  }

  function nextSlide() {
    if (currentIndex < slides.length - 1) {
      goToSlide(currentIndex + 1);
    }
  }

  function prevSlide() {
    if (currentIndex > 0) {
      goToSlide(currentIndex - 1);
    }
  }

  function startExperience() {
    const nextIndex = 1;
    const targetSrc = slides[nextIndex]?.dataset.audio || slides[0]?.dataset.audio;
    unlockAllAudio(targetSrc);
    goToSlide(nextIndex);
  }

  /* =========================================================
     4. EVENTOS (BOTONES, TOQUE 30/70, SWIPE Y TECLADO)
     ========================================================= */

  startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startExperience();
  });

  replayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goToSlide(0);
  });

  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMute();
  });

  // Navegación por toque: 30% izquierdo retrocede, 70% derecho avanza
  storiesShell.addEventListener('click', (e) => {
    if (justSwiped) {
      justSwiped = false;
      return;
    }

    // No interferir si se pulsa un botón o enlace
    if (e.target.closest('button, a')) return;

    // Si aún está en la portada y toca el lado derecho, desbloquea audio y empieza
    if (currentIndex === 0 && !isAudioUnlocked) {
      const rect = storiesShell.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      if (relX >= rect.width * 0.3) {
        startExperience();
      }
      return;
    }

    const rect = storiesShell.getBoundingClientRect();
    const relX = e.clientX - rect.left;

    if (relX < rect.width * 0.3) {
      prevSlide();
    } else {
      nextSlide();
    }
  });

  // Soporte para deslizar (swipe izquierda / derecha) en pantallas táctiles
  storiesShell.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      justSwiped = false;
    },
    { passive: true }
  );

  storiesShell.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;

      // Solo cuenta como swipe horizontal si supera 45px y predomina sobre el eje vertical
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        justSwiped = true;

        if (dx < 0) {
          if (currentIndex === 0 && !isAudioUnlocked) {
            startExperience();
          } else {
            nextSlide();
          }
        } else {
          prevSlide();
        }
      }
    },
    { passive: true }
  );

  // Navegación con flechas del teclado para probar cómodamente en escritorio
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      if (currentIndex === 0 && !isAudioUnlocked) {
        startExperience();
      } else {
        nextSlide();
      }
    } else if (e.key === 'ArrowLeft') {
      prevSlide();
    }
  });

  /* =========================================================
     5. CONTADOR EN TIEMPO REAL DESDE EL 25/06/2024
     ========================================================= */

  function updateRelationshipCounters() {
    const yearsMonthsEl = document.getElementById('relYearsMonths');
    const daysEl = document.getElementById('relDays');
    const minutesEl = document.getElementById('relMinutes');
    const secondsEl = document.getElementById('relSeconds');

    if (!yearsMonthsEl || !daysEl || !minutesEl || !secondsEl) return;

    const startDate = new Date(2024, 5, 25, 0, 0, 0); // 25 de junio de 2024
    const now = new Date();
    const diffMs = Math.max(0, now - startDate);

    // Cálculo exacto de años y meses cumplidos
    let years = now.getFullYear() - startDate.getFullYear();
    let months = now.getMonth() - startDate.getMonth();

    if (now.getDate() < startDate.getDate()) {
      months -= 1;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const totalDays = Math.floor(diffMs / 86400000);
    const totalMinutes = Math.floor(diffMs / 60000);
    const totalSeconds = Math.floor(diffMs / 1000);

    const yearsText = `${years} ${years === 1 ? 'año' : 'años'}`;
    const monthsText = `${months} ${months === 1 ? 'mes' : 'meses'}`;

    yearsMonthsEl.textContent = `${yearsText} y ${monthsText}`;
    daysEl.textContent = totalDays.toLocaleString('es-ES');
    minutesEl.textContent = totalMinutes.toLocaleString('es-ES');
    secondsEl.textContent = totalSeconds.toLocaleString('es-ES');
  }

  // --- Arranque ---
  initProgressBars();
  initAudioPool();
  updateRelationshipCounters();
  setInterval(updateRelationshipCounters, 1000);
})();
