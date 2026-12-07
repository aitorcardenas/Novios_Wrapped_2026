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
    const memoriesVideo = document.getElementById('memoriesVideo');
    if (memoriesVideo) {
      memoriesVideo.muted = isMuted;
    }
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
     2B. FLASHBACK RÁPIDO DE FOTOS Y CONTROL DE VIDEO
     ========================================================= */

  const MEMORIES_PHOTOS = [
    'assets/fotos_recuerdos/56475873.jpeg',
    'assets/fotos_recuerdos/foton en la playa.jpg',
    'assets/fotos_recuerdos/fotos.jpg',
    'assets/fotos_recuerdos/FullSizeRender 55.jpeg',
    'assets/fotos_recuerdos/FullSizeRender 80.jpeg',
    'assets/fotos_recuerdos/FullSizeRender.jpeg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.49.59_d7905403.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.06_5d28ca7a.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.06_6b6a1f80.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.06_d4b06838.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.06_dda4c36f.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.07_04db5e39.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.07_382a3732.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.07_6769fb34.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.07_de7f59d3.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.08_366cb9ee.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.08_688d0cec.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.08_dc489c97.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.08_dc6f2979.jpg',
    'assets/fotos_recuerdos/Imagen de WhatsApp 2024-10-18 a las 16.50.09_266db4a1.jpg',
    'assets/fotos_recuerdos/IMG_5684.JPG',
    'assets/fotos_recuerdos/IMG_5690.JPG',
    'assets/fotos_recuerdos/IMG_5694.JPG',
    'assets/fotos_recuerdos/IMG_5701.JPG',
    'assets/fotos_recuerdos/IMG_5704.JPG',
    'assets/fotos_recuerdos/IMG_7770.jpeg',
    'assets/fotos_recuerdos/IMG_7989.jpeg',
    'assets/fotos_recuerdos/IMG_7990.jpeg',
    'assets/fotos_recuerdos/IMG_7991.jpeg',
    'assets/fotos_recuerdos/IMG_7994.jpeg',
    'assets/fotos_recuerdos/IMG_7995.jpeg',
    'assets/fotos_recuerdos/IMG_7996.jpeg',
    'assets/fotos_recuerdos/IMG_8001.jpeg',
    'assets/fotos_recuerdos/IMG_E5684.JPG',
    'assets/fotos_recuerdos/IMG_E5701.JPG',
    'assets/fotos_recuerdos/rebee.jpeg',
    'assets/fotos_recuerdos/valldemosa.jpeg'
  ];

  let flashbackTimer = null;
  let flashbackIndex = 0;

  function preloadImage(src) {
    const img = new Image();
    img.src = src;
  }

  function startFlashback() {
    stopFlashback();
    const imgEl = document.getElementById('flashbackImg');
    const counterEl = document.getElementById('flashbackCounter');
    if (!imgEl || MEMORIES_PHOTOS.length === 0) return;

    flashbackIndex = 0;
    const renderFrame = () => {
      imgEl.src = MEMORIES_PHOTOS[flashbackIndex];
      if (counterEl) {
        counterEl.textContent = `${flashbackIndex + 1} / ${MEMORIES_PHOTOS.length}`;
      }
      // Precarga las siguientes 2 fotos para evitar parpadeos
      preloadImage(MEMORIES_PHOTOS[(flashbackIndex + 1) % MEMORIES_PHOTOS.length]);
      preloadImage(MEMORIES_PHOTOS[(flashbackIndex + 2) % MEMORIES_PHOTOS.length]);
    };

    renderFrame();
    flashbackTimer = setInterval(() => {
      flashbackIndex = (flashbackIndex + 1) % MEMORIES_PHOTOS.length;
      renderFrame();
    }, 240);
  }

  function stopFlashback() {
    if (flashbackTimer) {
      clearInterval(flashbackTimer);
      flashbackTimer = null;
    }
  }

  function syncMediaForSlide(slide) {
    if (slide.classList.contains('slide-flashback')) {
      startFlashback();
    } else {
      stopFlashback();
    }

    const memoriesVideo = document.getElementById('memoriesVideo');
    if (memoriesVideo) {
      if (slide.classList.contains('slide-video')) {
        memoriesVideo.muted = isMuted;
        memoriesVideo.currentTime = 0;
        const p = memoriesVideo.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        memoriesVideo.pause();
      }
    }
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
    syncMediaForSlide(slides[currentIndex]);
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

    // No interferir si se pulsa un botón, enlace o controles del video
    if (e.target.closest('button, a, video')) return;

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
