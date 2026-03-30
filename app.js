/* ============================================================
   MARKKETING.NAT — App Logic: animations, form, FAQ, counters
   ============================================================ */

// ── NAV SCROLL EFFECT ──
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// ── MOBILE MENU ──
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
hamburger.addEventListener('click', () => {
  mobileMenu.classList.toggle('open');
});
function closeMobile() {
  mobileMenu.classList.remove('open');
}
document.addEventListener('click', (e) => {
  if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target)) {
    mobileMenu.classList.remove('open');
  }
});

// ── SCROLL REVEAL ──
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// ── ANIMATED COUNTERS ──
function animateCounter(el, target, suffix) {
  const duration = 1800;
  const startTime = performance.now();
  const isDecimal = String(target).includes('.');

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = isDecimal
      ? (eased * target).toFixed(1)
      : Math.floor(eased * target);
    el.textContent = current;
    if (progress < 1) requestAnimationFrame(update);
    else el.textContent = isDecimal ? target.toFixed(1) : target;
  }
  requestAnimationFrame(update);
}

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !entry.target.dataset.counted) {
      entry.target.dataset.counted = 'true';
      const target = parseFloat(entry.target.dataset.target);
      animateCounter(entry.target, target);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('.stat-num[data-target]').forEach(el => counterObserver.observe(el));

// ── SERVICE TABS ──
function switchTab(btn, panelId) {
  document.querySelectorAll('.service-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.services-panel').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  const panel = document.getElementById(panelId);
  panel.classList.add('active');
  // Re-trigger reveal for newly shown cards
  panel.querySelectorAll('.reveal').forEach(el => {
    el.classList.remove('visible');
    setTimeout(() => el.classList.add('visible'), 50);
  });
}

// ── FAQ ACCORDION ──
document.querySelectorAll('.faq-question').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const isOpen = item.classList.contains('open');
    // close all
    document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
    // toggle current
    if (!isOpen) item.classList.add('open');
  });
});

// ── LEAD FORM SUBMISSION ──
const leadForm = document.getElementById('leadForm');
const formSuccess = document.getElementById('formSuccess');
const formBtn = document.getElementById('formBtn');

leadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  formBtn.textContent = 'Enviando...';
  formBtn.disabled = true;

  const formData = new FormData(leadForm);
  const data = Object.fromEntries(formData.entries());

  // Send to HubSpot Forms API (portalId + formGuid to be configured)
  // Replace PORTAL_ID and FORM_GUID with your HubSpot free account values
  const PORTAL_ID  = '51208298';
  const FORM_GUID  = 'e083eb26-646f-44b5-a4ca-8ce33491ea76';

  const hubspotPayload = {
    fields: [
      { name: 'firstname',  value: data.nombre },
      { name: 'company',    value: data.empresa },
      { name: 'email',      value: data.email },
      { name: 'phone',      value: data.whatsapp },
      { name: 'service_interest', value: data.servicio },
      { name: 'message',    value: data.mensaje || '' },
    ],
    context: { pageUri: window.location.href, pageName: 'Funnel Markketing.nat' }
  };

  let submitted = false;

  // Try HubSpot (only if placeholders are replaced)
  if (PORTAL_ID !== 'TU_PORTAL_ID' && FORM_GUID !== 'TU_FORM_GUID') {
    try {
      const res = await fetch(
        `https://api.hsforms.com/submissions/v3/integration/submit/${PORTAL_ID}/${FORM_GUID}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(hubspotPayload)
        }
      );
      if (res.ok) submitted = true;
    } catch (_) { /* fallback below */ }
  }

  // Fallback: mailto (always works without backend)
  if (!submitted) {
    const subject = encodeURIComponent(`Diagnóstico Gratuito — ${data.nombre} (${data.empresa})`);
    const body = encodeURIComponent(
      `Nuevo lead desde Markketing.nat:\n\n` +
      `Nombre: ${data.nombre}\n` +
      `Empresa: ${data.empresa}\n` +
      `Email: ${data.email}\n` +
      `WhatsApp: ${data.whatsapp}\n` +
      `Servicio de interés: ${data.servicio}\n` +
      `Mensaje: ${data.mensaje || 'N/A'}`
    );
    window.open(`mailto:redes@markketingnat.com?subject=${subject}&body=${body}`, '_blank');
    submitted = true;
  }

  // Also send WhatsApp notification to the business
  const waMsg = encodeURIComponent(
    `🎯 *Nuevo lead — Markketing.nat*\n\n` +
    `👤 ${data.nombre} | ${data.empresa}\n` +
    `📧 ${data.email}\n` +
    `📱 ${data.whatsapp}\n` +
    `🎯 Servicio: ${data.servicio}`
  );
  window.open(`https://wa.me/51954470307?text=${waMsg}`, '_blank');

  // Show success state
  leadForm.style.display = 'none';
  formSuccess.style.display = 'block';

  // Track custom event (Google Analytics / Meta Pixel compatible)
  trackConversion(data);
});

// ── FORM VALIDATION ──
function validateForm() {
  let valid = true;
  const required = leadForm.querySelectorAll('[required]');

  required.forEach(field => {
    field.style.borderColor = '';
    const val = field.value.trim();
    if (!val || (field.type === 'email' && !isValidEmail(val))) {
      field.style.borderColor = '#ef4444';
      field.style.boxShadow = '0 0 0 3px rgba(239,68,68,0.12)';
      valid = false;
    }
  });

  if (!valid) {
    const firstError = leadForm.querySelector('[style*="ef4444"]');
    if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Reset error styles on input
  required.forEach(field => {
    field.addEventListener('input', () => {
      field.style.borderColor = '';
      field.style.boxShadow = '';
    }, { once: true });
  });

  return valid;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ── CONVERSION TRACKING ──
function trackConversion(data) {
  // Google Analytics 4 (add gtag.js script in head to activate)
  if (typeof gtag !== 'undefined') {
    gtag('event', 'generate_lead', {
      event_category: 'Lead Form',
      event_label: data.servicio,
      value: 1
    });
  }
  // Meta Pixel (add Meta Pixel script in head to activate)
  if (typeof fbq !== 'undefined') {
    fbq('track', 'Lead', { content_name: data.servicio });
  }
}

// ── SMOOTH SCROLL FOR ANCHOR LINKS ──
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const offset = 80; // navbar height
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
});

// ── HERO GRAPH ANIMATION ──
window.addEventListener('load', () => {
  const bars = document.querySelectorAll('.hero-chart-bar');
  bars.forEach((bar, i) => {
    const finalH = bar.style.height;
    bar.style.height = '0%';
    setTimeout(() => {
      bar.style.transition = `height 0.8s cubic-bezier(0.34,1.56,0.64,1) ${i * 100}ms`;
      bar.style.height = finalH;
    }, 600);
  });
});

// ── ACTIVE NAV LINK HIGHLIGHT ──
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(link => {
        link.style.color = link.getAttribute('href') === `#${entry.target.id}`
          ? 'var(--purple)' : '';
      });
    }
  });
}, { threshold: 0.4 });

sections.forEach(s => sectionObserver.observe(s));
