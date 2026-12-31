import './style.css'

document.addEventListener('DOMContentLoaded', () => {
  // Sticky Navbar
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  // Smooth scrolling for navigation links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        const offsetTop = targetElement.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({
          top: offsetTop,
          behavior: 'smooth'
        });
      }
    });
  });

  // Mobile Menu Toggle
  const mobileBtn = document.querySelector('.mobile-menu-btn');
  const navLinks = document.querySelector('.nav-links');
  
  if(mobileBtn && navLinks) {
    mobileBtn.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });
    
    // Close menu when clicking on a link
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('active');
      });
    });
  }

  // Scroll Reveal Animation
  const revealElements = document.querySelectorAll('.scroll-reveal');
  
  const revealOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px"
  };

  const revealOnScroll = new IntersectionObserver(function(entries, observer) {
    entries.forEach(entry => {
      if (!entry.isIntersecting) {
        return;
      } else {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, revealOptions);

  revealElements.forEach(el => {
    revealOnScroll.observe(el);
  });

  // Lightbox functionality for Gallery
  const galleryItems = document.querySelectorAll('.gallery-item');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const closeBtn = document.querySelector('.close-lightbox');

  galleryItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const src = item.getAttribute('data-src');
      if (!src) return;

      lightboxImg.style.display = 'block';
      lightboxImg.src = src;
      lightbox.classList.add('active');
      document.body.style.overflow = 'hidden';
    });
  });

  const closeLightbox = () => {
    lightbox.classList.remove('active');
    document.body.style.overflow = 'auto';
  };

  if(closeBtn) closeBtn.addEventListener('click', closeLightbox);
  if(lightbox) lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && lightbox.classList.contains('active')) {
      closeLightbox();
    }
  });

  // Service Tab Switching
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');

      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      tabPanels.forEach(panel => {
        panel.classList.remove('active');
      });
      const activePanel = document.getElementById(`panel-${target}`);
      if (activePanel) {
        activePanel.classList.add('active');

        const newCards = activePanel.querySelectorAll('.scroll-reveal:not(.visible)');
        newCards.forEach(el => revealOnScroll.observe(el));
      }
    });
  });

  // Booking Form Submission Flow with Turso Database & WhatsApp Handoff
  const bookingForm = document.getElementById('contact-form');
  const submitBtn = document.getElementById('booking-submit-btn');
  const errorBanner = document.getElementById('booking-error');
  const errorText = document.getElementById('booking-error-text');
  const retryBtn = document.getElementById('btn-retry-booking');
  const successBanner = document.getElementById('booking-success');
  const refDisplay = document.getElementById('booking-ref-display');
  const manualWhatsAppBtn = document.getElementById('btn-manual-whatsapp');

  // Auto-prefill service if specified on form or in URL
  if (bookingForm) {
    const prefillService = bookingForm.getAttribute('data-prefill-service');
    const serviceSelect = document.getElementById('contact-service');
    if (prefillService && serviceSelect) {
      for (let i = 0; i < serviceSelect.options.length; i++) {
        if (serviceSelect.options[i].value.toLowerCase() === prefillService.toLowerCase()) {
          serviceSelect.selectedIndex = i;
          break;
        }
      }
    }
    const urlParams = new URLSearchParams(window.location.search);
    const serviceParam = urlParams.get('service');
    if (serviceParam && serviceSelect) {
      for (let i = 0; i < serviceSelect.options.length; i++) {
        if (serviceSelect.options[i].value.toLowerCase().includes(serviceParam.toLowerCase())) {
          serviceSelect.selectedIndex = i;
          break;
        }
      }
    }
  }

  let isSubmitting = false;

  function clearFieldErrors() {
    ['name', 'phone', 'email', 'service', 'date'].forEach(id => {
      const errEl = document.getElementById(`error-${id}`);
      if (errEl) errEl.textContent = '';
      const inputEl = document.getElementById(`contact-${id}`);
      if (inputEl) inputEl.classList.remove('input-invalid');
    });
  }

  function setFieldError(fieldId, errorMsg) {
    const errEl = document.getElementById(`error-${fieldId}`);
    if (errEl) errEl.textContent = errorMsg;
    const inputEl = document.getElementById(`contact-${fieldId}`);
    if (inputEl) inputEl.classList.add('input-invalid');
  }

  function normalizeGhanaPhone(phone) {
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (digits.startsWith('233')) {
      digits = digits.slice(3);
    } else if (digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    return /^[2-5]\d{8}$/.test(digits) ? `+233${digits}` : '';
  }

  function setLoadingState(loading) {
    isSubmitting = loading;
    if (submitBtn) {
      submitBtn.disabled = loading;
      const defaultContent = submitBtn.querySelector('.btn-content-default');
      const loadingContent = submitBtn.querySelector('.btn-content-loading');
      if (defaultContent) defaultContent.style.display = loading ? 'none' : 'inline-flex';
      if (loadingContent) loadingContent.style.display = loading ? 'inline-flex' : 'none';
    }
  }

  async function handleBookingSubmit(e) {
    if (e) e.preventDefault();
    if (isSubmitting) return;

    clearFieldErrors();
    if (errorBanner) errorBanner.style.display = 'none';

    // Extract form fields
    const nameInput = document.getElementById('contact-name');
    const phoneInput = document.getElementById('contact-phone');
    const emailInput = document.getElementById('contact-email');
    const serviceInput = document.getElementById('contact-service');
    const cityInput = document.getElementById('contact-city');
    const dateInput = document.getElementById('contact-date');
    const timeInput = document.getElementById('contact-time');
    const messageInput = document.getElementById('contact-message');
    const honeypotInput = document.getElementById('contact-website');

    const customerName = nameInput ? nameInput.value.trim() : '';
    const customerPhone = phoneInput ? phoneInput.value.trim() : '';
    const customerEmail = emailInput ? emailInput.value.trim() : '';
    const service = serviceInput ? serviceInput.value.trim() : '';
    const city = cityInput ? cityInput.value.trim() : '';
    const bookingDate = dateInput ? dateInput.value.trim() : '';
    const bookingTime = timeInput ? timeInput.value.trim() : '';
    const message = messageInput ? messageInput.value.trim() : '';
    const customerPhoneInternational = normalizeGhanaPhone(customerPhone);

    // Frontend validation
    let hasError = false;

    if (!customerName || customerName.length < 2) {
      setFieldError('name', 'Please enter your full name (at least 2 characters).');
      hasError = true;
    }

    if (!customerPhoneInternational) {
      setFieldError('phone', 'Please enter a valid Ghanaian phone number.');
      hasError = true;
    }

    if (!service) {
      setFieldError('service', 'Please select a cleaning service from the list.');
      hasError = true;
    }

    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      setFieldError('email', 'Please enter a valid email address.');
      hasError = true;
    }

    const parsedDate = bookingDate ? new Date(`${bookingDate}T00:00:00Z`) : null;
    if (bookingDate && (
      !/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)
      || Number.isNaN(parsedDate.getTime())
      || parsedDate.toISOString().slice(0, 10) !== bookingDate
    )) {
      setFieldError('date', 'Please enter a valid preferred date.');
      hasError = true;
    }

    if (hasError) {
      return;
    }

    // Set loading state
    setLoadingState(true);

    // Promo Discount Flag
    let promoNotes = '';
    if (isPromoApplied && isPromoActive()) {
      promoNotes = ' [Promo: 10% New Year Website Discount Applied (Code: NEWYEAR10)]';
    }

    const finalMessage = message ? (message + promoNotes) : (promoNotes ? promoNotes.trim() : undefined);

    const payload = {
      customer_name: customerName,
      customer_phone: customerPhoneInternational,
      customer_email: customerEmail || undefined,
      service,
      city: city || undefined,
      booking_date: bookingDate || undefined,
      booking_time: bookingTime || undefined,
      message: finalMessage,
      website: honeypotInput ? honeypotInput.value : ''
    };

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result || !result.success) {
        // Saving failed: display clear error, retain form data, never open WhatsApp
        const errorMsg = result?.error || 'Unable to connect to booking server. Please check your connection and retry.';
        if (errorText) errorText.textContent = errorMsg;
        if (errorBanner) {
          errorBanner.style.display = 'flex';
          errorBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        setLoadingState(false);
        return;
      }

      const bookingRef = result.booking_reference;

      if (refDisplay) refDisplay.textContent = bookingRef;
      if (successBanner) {
        successBanner.style.display = 'flex';
      }

      const waMessage = `Hello Kleenit Ghana, my name is ${customerName}. I’d like to book ${service} in ${city || 'Accra'} on ${bookingDate || 'a flexible date'} at ${bookingTime || 'any time'}. Ref: ${bookingRef}.`;
      const whatsappUrl = `https://wa.me/233544026418?text=${encodeURIComponent(waMessage)}`;

      if (manualWhatsAppBtn) {
        manualWhatsAppBtn.href = whatsappUrl;
      }

      fetch('/api/bookings/track-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_reference: bookingRef })
      }).catch(err => console.warn('Could not record WhatsApp handoff event:', err));

      window.location.href = whatsappUrl;

    } catch (err) {
      console.error('Booking submission network error:', err);
      if (errorText) {
        errorText.textContent = 'Network or database connection error. Your details have been preserved. Please click Retry.';
      }
      if (errorBanner) {
        errorBanner.style.display = 'flex';
        errorBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      setLoadingState(false);
    }
  }

  if (bookingForm) {
    bookingForm.addEventListener('submit', handleBookingSubmit);
  }

  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      handleBookingSubmit();
    });
  }

  // ============================================================================
  // NEW YEAR 10% DISCOUNT PROMOTION POPUP & FLOATING BADGE (Valid until Jan 31, 2027)
  // ============================================================================
  const PROMO_END_DATE = new Date('2027-01-31T23:59:59Z');
  const PROMO_APPLIED_KEY = 'kleenit_newyear_promo_applied';
  const PROMO_DISMISSED_KEY = 'kleenit_newyear_promo_dismissed';

  const promoModal = document.getElementById('promo-popup-modal');
  const promoFloatBadge = document.getElementById('promo-floating-badge');
  const btnClosePromo = document.getElementById('btn-close-promo');
  const btnDismissPromo = document.getElementById('btn-dismiss-promo');
  const btnClaimPromo = document.getElementById('btn-claim-promo');
  const btnCopyPromo = document.getElementById('btn-copy-promo');
  const promoCodeText = document.getElementById('promo-code-text');
  const promoAppliedBadge = document.getElementById('booking-promo-applied');
  const btnRemovePromo = document.getElementById('btn-remove-promo');

  function isPromoActive() {
    return Date.now() <= PROMO_END_DATE.getTime();
  }

  // Clear legacy November promo keys if present
  sessionStorage.removeItem('kleenit_promo_applied');
  sessionStorage.removeItem('kleenit_promo_dismissed');

  let isPromoApplied = isPromoActive() && sessionStorage.getItem(PROMO_APPLIED_KEY) === 'true';
  if (!isPromoActive()) {
    sessionStorage.removeItem(PROMO_APPLIED_KEY);
  }

  function updatePromoBadge() {
    if (promoAppliedBadge) {
      promoAppliedBadge.style.display = (isPromoActive() && isPromoApplied) ? 'flex' : 'none';
    }
  }

  function showPromoModal() {
    if (promoModal && isPromoActive()) {
      promoModal.style.display = 'flex';
    }
  }

  function hidePromoModal() {
    if (promoModal) {
      promoModal.style.display = 'none';
    }
  }

  if (!isPromoActive()) {
    if (promoFloatBadge) promoFloatBadge.style.display = 'none';
    hidePromoModal();
    updatePromoBadge();
  } else {
    // Initial state check
    updatePromoBadge();

    // Auto-display popup after 2.5 seconds if not previously dismissed in this session
    const promoDismissed = sessionStorage.getItem(PROMO_DISMISSED_KEY);
    if (!promoDismissed) {
      setTimeout(() => {
        showPromoModal();
      }, 2500);
    }

    // Close / Dismiss handlers
    if (btnClosePromo) {
      btnClosePromo.addEventListener('click', () => {
        hidePromoModal();
        sessionStorage.setItem(PROMO_DISMISSED_KEY, 'true');
      });
    }

    if (btnDismissPromo) {
      btnDismissPromo.addEventListener('click', () => {
        hidePromoModal();
        sessionStorage.setItem(PROMO_DISMISSED_KEY, 'true');
      });
    }

    if (promoModal) {
      promoModal.addEventListener('click', (e) => {
        if (e.target === promoModal) {
          hidePromoModal();
          sessionStorage.setItem(PROMO_DISMISSED_KEY, 'true');
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && promoModal.style.display === 'flex') {
          hidePromoModal();
        }
      });
    }

    // Floating badge to reopen promo anytime
    if (promoFloatBadge) {
      promoFloatBadge.addEventListener('click', () => {
        showPromoModal();
      });
    }

    // Copy Promo Code
    if (btnCopyPromo && promoCodeText) {
      btnCopyPromo.addEventListener('click', () => {
        navigator.clipboard.writeText(promoCodeText.textContent.trim()).then(() => {
          btnCopyPromo.innerHTML = '<i class="fa-solid fa-check" style="color: #10b981;"></i>';
          setTimeout(() => {
            btnCopyPromo.innerHTML = '<i class="fa-regular fa-copy"></i>';
          }, 2000);
        });
      });
    }

    // Claim Promo Button -> Apply discount, scroll to booking form
    if (btnClaimPromo) {
      btnClaimPromo.addEventListener('click', () => {
        if (!isPromoActive()) return;
        isPromoApplied = true;
        sessionStorage.setItem(PROMO_APPLIED_KEY, 'true');
        sessionStorage.setItem(PROMO_DISMISSED_KEY, 'true');
        hidePromoModal();
        updatePromoBadge();

        // Smooth scroll to booking section
        const contactSection = document.getElementById('contact');
        if (contactSection) {
          contactSection.scrollIntoView({ behavior: 'smooth' });
          // Focus name field
          setTimeout(() => {
            const nameInput = document.getElementById('contact-name');
            if (nameInput) nameInput.focus();
          }, 600);
        }
      });
    }

    // Remove applied promotion
    if (btnRemovePromo) {
      btnRemovePromo.addEventListener('click', () => {
        isPromoApplied = false;
        sessionStorage.removeItem(PROMO_APPLIED_KEY);
        updatePromoBadge();
      });
    }
  }
});
