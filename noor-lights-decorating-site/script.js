(() => {
  'use strict';

  const WHATSAPP_BUSINESS_NUMBER = '923003935529';
  const form = document.getElementById('quote-form');
  const status = document.getElementById('form-status');
  const submitButton = form.querySelector('button[type="submit"]');
  const dateInput = document.getElementById('event-date');
  const originalButtonHTML = submitButton.innerHTML;

  const fields = {
    name: document.getElementById('customer-name'),
    phone: document.getElementById('customer-phone'),
    service: document.getElementById('service-type'),
    date: dateInput,
    location: document.getElementById('event-location')
  };

  const todayLocal = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  dateInput.min = todayLocal();

  function setError(key, message) {
    const input = fields[key];
    const error = document.getElementById(key + '-error');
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
    if (digits.startsWith('0')) return '92' + digits.slice(1);
    if (digits.length === 10 && digits.startsWith('3')) return '92' + digits;
    return digits;
  }

  function validate() {
    let valid = true;
    const data = {
      name: fields.name.value.trim(),
      phoneEntered: fields.phone.value.trim(),
      phone: normalizePakistanMobile(fields.phone.value),
      service: fields.service.value,
      date: fields.date.value,
      location: fields.location.value.trim()
    };

    Object.keys(fields).forEach((key) => setError(key, ''));

    if (data.name.length < 2) {
      setError('name', 'Barah-e-karam apna naam likhein.');
      valid = false;
    }
    if (!/^923\d{9}$/.test(data.phone)) {
      setError('phone', 'Pakistan ka valid mobile number likhein, jaise 0300 1234567.');
      valid = false;
    }
    if (!data.service) {
      setError('service', 'Apni required service select karein.');
      valid = false;
    }
    if (data.date && data.date < todayLocal()) {
      setError('date', 'Event ki tareekh aaj ya aaj ke baad honi chahiye.');
      valid = false;
    }
    if (data.location.length < 2) {
      setError('location', 'Event ki jagah likhein.');
      valid = false;
    }
    return { valid, ...data };
  }

  function makeWhatsAppMessage(data) {
    return [
      'Assalam-o-Alaikum Noor Lights & Decorating, mujhe apne event ki lighting/decoration ka rate maloom karna hai.',
      '',
      'Naam: ' + data.name,
      'Phone: ' + data.phoneEntered,
      'Required service: ' + data.service,
      'Event date: ' + (data.date || 'Abhi final nahi'),
      'Event location: ' + data.location,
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

    // Lead means a valid website inquiry being handed to WhatsApp.
    // The website cannot confirm that the visitor pressed Send inside WhatsApp.
    // Never send personal form values to Meta.
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'Lead', {
        content_name: 'Noor Lights website inquiry',
        content_category: 'validated_website_inquiry'
      });
      window.fbq('trackCustom', 'WhatsAppStart', {
        content_name: 'Noor Lights WhatsApp handoff'
      });
    }

    status.textContent = 'WhatsApp khul raha hai. Apna tayyar message bhejne ke liye Send dabayein.';
    const url = 'https://wa.me/' + WHATSAPP_BUSINESS_NUMBER + '?text=' +
      encodeURIComponent(makeWhatsAppMessage(data));

    window.setTimeout(() => window.location.assign(url), typeof window.fbq === 'function' ? 350 : 0);
  });

  Object.entries(fields).forEach(([key, input]) => {
    ['input', 'change'].forEach((eventName) => input.addEventListener(eventName, () => {
      if (input.getAttribute('aria-invalid') === 'true') setError(key, '');
    }));
  });

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      form.dataset.submitting = 'false';
      submitButton.disabled = false;
      submitButton.removeAttribute('aria-busy');
      submitButton.innerHTML = originalButtonHTML;
    }
  });
})();