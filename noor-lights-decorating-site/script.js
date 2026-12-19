(() => {
  'use strict';

  // Confirmed from the existing Noor Lights & Decorating ad / WhatsApp Business contact.
  const WHATSAPP_BUSINESS_NUMBER = '923003935529';
  const form = document.getElementById('quote-form');
  const status = document.getElementById('form-status');
  const submitButton = form.querySelector('button[type="submit"]');
  const dateInput = document.getElementById('event-date');
  const originalButtonText = submitButton.innerHTML;

  const fields = {
    name: document.getElementById('customer-name'),
    phone: document.getElementById('customer-phone'),
    date: dateInput,
    location: document.getElementById('event-location')
  };

  // Event date is optional, but past dates are not accepted.
  const now = new Date();
  const localToday = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 10);
  dateInput.min = localToday;

  function setError(field, message) {
    const input = fields[field];
    const error = document.getElementById(`${field}-error`);
    if (error) error.textContent = message;
    if (input) {
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  }

  function normalizePakistanMobile(value) {
    let digits = value.replace(/\D/g, '');
    if (digits.startsWith('0092')) digits = digits.slice(2);
    if (digits.startsWith('92')) return digits;
    if (digits.startsWith('0')) return `92${digits.slice(1)}`;
    if (digits.length === 10 && digits.startsWith('3')) return `92${digits}`;
    return digits;
  }

  function validate() {
    let valid = true;
    const name = fields.name.value.trim();
    const phoneEntered = fields.phone.value.trim();
    const phone = normalizePakistanMobile(phoneEntered);
    const location = fields.location.value.trim();
    const date = fields.date.value;

    Object.keys(fields).forEach((key) => setError(key, ''));

    if (name.length < 2) {
      setError('name', 'Barah-e-karam apna naam likhein.');
      valid = false;
    }

    // Pakistan mobile numbers in international format: +92 3XX XXXXXXX.
    if (!/^923\d{9}$/.test(phone)) {
      setError('phone', 'Pakistan ka valid mobile number likhein, jaise 0300 1234567.');
      valid = false;
    }

    if (date && date < localToday) {
      setError('date', 'Event ki tareekh aaj ya aaj ke baad honi chahiye.');
      valid = false;
    }

    if (location.length < 2) {
      setError('location', 'Event ka ilaqa, hall ya shehar likhein.');
      valid = false;
    }

    return { valid, name, phone, phoneEntered, location, date };
  }

  function buildWhatsAppMessage(data) {
    return [
      'Assalam-o-Alaikum Noor Lights & Decorating, mujhe apne event ke decoration/lighting ka rate maloom karna hai.',
      '',
      `Naam: ${data.name}`,
      `Phone: ${data.phoneEntered}`,
      `Event date: ${data.date || 'Abhi final nahi'}`,
      `Event location: ${data.location}`,
      '',
      'Barah-e-karam availability aur quotation share kar dein.'
    ].join('\n');
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (form.dataset.submitting === 'true') return;

    status.textContent = '';
    const data = validate();

    if (!data.valid) {
      status.textContent = 'Kuch details check karein, phir dobara button dabayein.';
      const firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    form.dataset.submitting = 'true';
    submitButton.disabled = true;
    submitButton.setAttribute('aria-busy', 'true');
    submitButton.textContent = 'WhatsApp khola ja raha hai...';

    const message = buildWhatsAppMessage(data);
    const whatsappUrl = `https://wa.me/${WHATSAPP_BUSINESS_NUMBER}?text=${encodeURIComponent(message)}`;

    // This is a validated website inquiry handoff, not proof that a WhatsApp message was sent or that the enquiry became a qualified/confirmed booking.
    // Do not send personal form fields to Meta.
    let pixelQueued = false;
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'Lead', {
        content_name: 'Noor Lights website inquiry',
        content_category: 'validated_website_inquiry'
      });
      window.fbq('trackCustom', 'WhatsAppStart', {
        content_name: 'Noor Lights WhatsApp handoff'
      });
      pixelQueued = true;
    }

    status.textContent = 'WhatsApp khul raha hai. Apna tayyar message bhejne ke liye WhatsApp mein Send dabayein.';

    // A short handoff allows the browser to queue Pixel beacons before navigation.
    window.setTimeout(() => {
      window.location.assign(whatsappUrl);
    }, pixelQueued ? 350 : 0);
  });

  // Clear validation feedback when the visitor corrects a field.
  Object.entries(fields).forEach(([key, input]) => {
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') setError(key, '');
    });
    input.addEventListener('change', () => {
      if (input.getAttribute('aria-invalid') === 'true') setError(key, '');
    });
  });

  // Restore button if the page is restored from the back-forward cache.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      form.dataset.submitting = 'false';
      submitButton.disabled = false;
      submitButton.removeAttribute('aria-busy');
      submitButton.innerHTML = originalButtonText;
    }
  });
})();
