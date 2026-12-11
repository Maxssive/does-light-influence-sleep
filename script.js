/* ==========================================================================
   Does Light Influence Sleep? — Interactive Behavior
   No browser storage is used and no form data is saved or faked.
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Shared SVG icons for visible, non-color-only feedback messages
  const ICONS = {
    alert:
      '<svg class="msg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M12 8v5M12 16.5v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
      '</svg>',
    info:
      '<svg class="msg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M12 11v5M12 7.5v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
      '</svg>',
    check:
      '<svg class="msg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/>' +
      '<path d="m8.5 12.5 2.5 2.5 4.5-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
  };

  /* ------------------------------------------------------------------------
     1. Light / Dark Mode Toggle
     ------------------------------------------------------------------------ */
  function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;

    const labelSpan = toggleBtn.querySelector('.theme-label');

    function applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      const isLight = theme === 'light';
      toggleBtn.setAttribute('aria-pressed', String(isLight));
      toggleBtn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
      if (labelSpan) {
        labelSpan.textContent = isLight ? 'Dark' : 'Light';
      }
    }

    toggleBtn.addEventListener('click', function () {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    const navToggle = document.getElementById('nav-toggle');
    const primaryNav = document.getElementById('primary-nav');
    if (!navToggle || !primaryNav) return;

    function setMenuOpen(open) {
      primaryNav.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }

    navToggle.addEventListener('click', function () {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });

    primaryNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && primaryNav.classList.contains('is-open')) {
        setMenuOpen(false);
        navToggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Gentle Scroll-Reveal & Stat Count-Up
     ------------------------------------------------------------------------ */
  function animateCountUp(el) {
    const target = Number(el.getAttribute('data-target'));
    if (!Number.isFinite(target) || el.dataset.animated === 'true') return;
    el.dataset.animated = 'true';

    if (prefersReducedMotion) {
      el.textContent = String(target);
      return;
    }

    const duration = 850;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * target);
      el.textContent = String(current);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = String(target);
      }
    }

    requestAnimationFrame(step);
  }

  function initScrollEffects() {
    document.documentElement.classList.add('js-ready');
    const revealEls = document.querySelectorAll('.reveal');
    const countEls = document.querySelectorAll('.count-up');

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) {
        el.classList.add('is-visible');
      });
      countEls.forEach(function (el) {
        el.textContent = el.getAttribute('data-target') || el.textContent;
      });
      return;
    }

    function revealElement(el) {
      el.classList.add('is-visible');
      el.querySelectorAll('.count-up').forEach(animateCountUp);
    }

    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            revealElement(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px 80px 0px', threshold: 0.01 }
    );

    revealEls.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) {
        revealElement(el);
      } else {
        revealObserver.observe(el);
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Form Helpers & Validation
     ------------------------------------------------------------------------ */
  function showFieldError(errorEl, message, inputEl) {
    if (!errorEl) return;
    errorEl.innerHTML = ICONS.alert + '<span>' + message + '</span>';
    errorEl.hidden = false;
    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
    }
  }

  function clearFieldError(errorEl, inputEl) {
    if (!errorEl) return;
    errorEl.innerHTML = '';
    errorEl.hidden = true;
    if (inputEl) {
      inputEl.removeAttribute('aria-invalid');
    }
  }

  function showFormStatus(statusEl, type, message) {
    if (!statusEl) return;
    const typeClass =
      type === 'error' ? 'is-error' : type === 'success' ? 'is-success' : 'is-notice';
    statusEl.className = 'form-status ' + typeClass;
    const icon = type === 'error' ? ICONS.alert : type === 'success' ? ICONS.check : ICONS.info;
    statusEl.innerHTML = icon + '<span>' + message + '</span>';
    statusEl.hidden = false;
  }

  function clearFormStatus(statusEl) {
    if (!statusEl) return;
    statusEl.className = 'form-status';
    statusEl.innerHTML = '';
    statusEl.hidden = true;
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  async function submitFormJson(form, payload, statusBox) {
    const action = form.getAttribute('action') || '';
    const isRelativeApi = action.startsWith('/api/');
    if (
      action === '#FORM_ENDPOINT' ||
      (isRelativeApi && window.location.hostname.endsWith('.github.io'))
    ) {
      showFormStatus(
        statusBox,
        'notice',
        "Thanks! The form isn't connected yet on this static page. No information was saved or sent."
      );
      return;
    }

    if (window.location.protocol === 'file:') {
      showFormStatus(
        statusBox,
        'notice',
        'Open this site from the running server URL (for example, http://localhost:3000) to save responses to MariaDB.'
      );
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalLabel = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }

    try {
      const response = await fetch(action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(function () {
        return {};
      });

      if (!response.ok || !data.ok) {
        showFormStatus(
          statusBox,
          'error',
          data.message || 'Could not save your response. Please check your entries and try again.'
        );
        return;
      }

      form.reset();
      showFormStatus(statusBox, 'success', data.message || 'Saved!');
    } catch (_err) {
      showFormStatus(
        statusBox,
        'error',
        'Could not reach the server right now. Make sure the Node server and MariaDB are running.'
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    }
  }

  function initWaitlistForm() {
    const form = document.getElementById('waitlist-form');
    if (!form) return;

    const emailInput = document.getElementById('waitlist-email');
    const studentCheckbox = document.getElementById('waitlist-student');
    const emailError = document.getElementById('waitlist-email-error');
    const statusBox = document.getElementById('waitlist-status');

    emailInput.addEventListener('input', function () {
      clearFieldError(emailError, emailInput);
      clearFormStatus(statusBox);
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      clearFieldError(emailError, emailInput);
      clearFormStatus(statusBox);

      const emailValue = emailInput.value.trim();

      if (!emailValue) {
        showFieldError(
          emailError,
          'Please enter an email address so we know where to send the survey notice.',
          emailInput
        );
        showFormStatus(statusBox, 'error', 'Check the highlighted field above before submitting.');
        emailInput.focus();
        return;
      }

      if (!isValidEmail(emailValue)) {
        showFieldError(
          emailError,
          'Please enter a valid email address (for example, name@gallaudet.edu).',
          emailInput
        );
        showFormStatus(statusBox, 'error', 'Check the highlighted field above before submitting.');
        emailInput.focus();
        return;
      }

      submitFormJson(
        form,
        {
          email: emailValue,
          gallaudet_student: Boolean(studentCheckbox && studentCheckbox.checked)
        },
        statusBox
      );
    });
  }

  function initDraftFeedbackForm() {
    const form = document.getElementById('draft-feedback-form');
    if (!form) return;

    const confusingFieldset = document.getElementById('confusing-fieldset');
    const confusingError = document.getElementById('confusing-error');
    const detailsInput = document.getElementById('confusing-details');
    const detailsError = document.getElementById('confusing-details-error');
    const lengthFieldset = document.getElementById('length-fieldset');
    const lengthError = document.getElementById('length-error');
    const extraHabitsInput = document.getElementById('extra-habits');
    const statusBox = document.getElementById('feedback-status');

    form.querySelectorAll('input[name="was_confusing"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        clearFieldError(confusingError, confusingFieldset);
        clearFieldError(detailsError, detailsInput);
        clearFormStatus(statusBox);
      });
    });

    detailsInput.addEventListener('input', function () {
      clearFieldError(detailsError, detailsInput);
      clearFormStatus(statusBox);
    });

    form.querySelectorAll('input[name="draft_length"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        clearFieldError(lengthError, lengthFieldset);
        clearFormStatus(statusBox);
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      clearFieldError(confusingError, confusingFieldset);
      clearFieldError(detailsError, detailsInput);
      clearFieldError(lengthError, lengthFieldset);
      clearFormStatus(statusBox);

      const confusingChoice = form.querySelector('input[name="was_confusing"]:checked');
      const lengthChoice = form.querySelector('input[name="draft_length"]:checked');
      const detailsValue = detailsInput.value.trim();
      const extraValue = extraHabitsInput ? extraHabitsInput.value.trim() : '';

      let firstInvalidFocus = null;

      if (!confusingChoice) {
        showFieldError(confusingError, 'Please select Yes, No, or Not sure.', confusingFieldset);
        firstInvalidFocus = form.querySelector('input[name="was_confusing"]');
      } else if (confusingChoice.value === 'yes' && !detailsValue) {
        showFieldError(
          detailsError,
          'You selected Yes. Please tell us which question was confusing or what is missing.',
          detailsInput
        );
        firstInvalidFocus = detailsInput;
      }

      if (!lengthChoice) {
        showFieldError(
          lengthError,
          'Please pick a number from 1 (Too short) to 5 (Too long).',
          lengthFieldset
        );
        if (!firstInvalidFocus) {
          firstInvalidFocus = form.querySelector('input[name="draft_length"]');
        }
      }

      if (firstInvalidFocus) {
        showFormStatus(statusBox, 'error', 'Please fix the missing items marked above.');
        firstInvalidFocus.focus();
        return;
      }

      submitFormJson(
        form,
        {
          was_confusing: confusingChoice.value,
          confusing_details: detailsValue,
          draft_length: Number(lengthChoice.value),
          extra_habits: extraValue
        },
        statusBox
      );
    });
  }

  /* ------------------------------------------------------------------------
     5. Survey Placeholder Button Feedback
     ------------------------------------------------------------------------ */
  function initSurveyPlaceholder() {
    const surveyLink = document.getElementById('survey-link');
    const note = document.getElementById('survey-status-note');
    if (!surveyLink || !note) return;

    surveyLink.addEventListener('click', function (event) {
      if (surveyLink.getAttribute('href') === '#survey-link') {
        event.preventDefault();
        note.textContent =
          'The survey is coming soon! You can join the waitlist or review the draft below.';
        const feedbackSection = document.getElementById('feedback');
        if (feedbackSection) {
          feedbackSection.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth'
          });
        }
      }
    });
  }

  // Initialize on DOM ready
  initThemeToggle();
  initMobileNav();
  initScrollEffects();
  initWaitlistForm();
  initDraftFeedbackForm();
  initSurveyPlaceholder();
})();
