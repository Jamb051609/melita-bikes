// Rental agreement form. Fill in every setting below, then set `approved` to true once a
// lawyer has reviewed the terms. Until then the page is a draft and never sends anything.
(function () {
  var SETTINGS = {
    legalName: '',      // person or company that holds the ABN
    bikeValue: '',      // dollars, e.g. '1500'
    theftCap: '',       // dollars
    address: '',        // street address in Lane Cove
    permittedArea: '',  // e.g. 'Greater Sydney'
    maxLoadKg: '',
    serviceKm: '',
    serviceWeeks: '',
    trackerDays: '',    // days routine location data is kept
    privacyUrl: '',     // full address of the privacy policy
    gpsTracker: 'Yes',  // 'No' removes the tracking consent
    bond: '0'
  };
  var approved = false;
  var HIRE_DAYS = 112; // 16 weeks (clause 1.2)
  var MAX_UPLOAD = 7.5 * 1024 * 1024; // Netlify rejects form posts over 8 MB in total

  var form = document.getElementById('agreement-form');
  var status = document.getElementById('form-status');
  var button = document.getElementById('submit');
  var start = document.getElementById('start-date');
  var end = document.getElementById('end-date');
  var gpsAgree = document.getElementById('gps-agree');
  var pad = document.getElementById('signature-pad');
  var signatureFile = document.getElementById('signature-file');
  var dob = form.elements['date-of-birth'];

  var complete = Object.keys(SETTINGS).every(function (key) { return SETTINGS[key] !== ''; });
  var live = approved && complete;

  document.querySelectorAll('[data-setting]').forEach(function (el) {
    var value = SETTINGS[el.getAttribute('data-setting')];
    if (value) el.textContent = value;
    else el.classList.add('blank');
  });
  document.getElementById('draft-banner').hidden = live;
  document.body.classList.toggle('is-draft', !live);
  button.textContent = live ? 'Sign agreement' : 'Try the form (nothing is sent)';
  button.disabled = false;

  // Dates are handled in UTC so daylight saving never shifts a day.
  function toDate(value) { return new Date(value + 'T00:00:00Z'); }
  function toValue(date) { return date.toISOString().slice(0, 10); }
  function addDays(value, days) {
    var date = toDate(value);
    date.setUTCDate(date.getUTCDate() + days);
    return toValue(date);
  }
  // Today's date in Sydney, as YYYY-MM-DD.
  function today() { return new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' }); }

  function formatDate(value, options) {
    options.timeZone = 'UTC';
    return toDate(value).toLocaleDateString('en-AU', options);
  }

  function syncDates() {
    var chosen = start.value;
    end.value = chosen ? formatDate(addDays(chosen, HIRE_DAYS), { dateStyle: 'long' }) : '';
    form.elements['payment-day'].value = chosen ? formatDate(chosen, { weekday: 'long' }) : '';
    checkAge();
  }

  function checkAge() {
    var on = start.value || today();
    var limit = (Number(on.slice(0, 4)) - 18) + on.slice(4);
    dob.setCustomValidity(dob.value && dob.value > limit ? 'Riders must be 18 or over on the pick-up date.' : '');
  }

  // The fees shown, and the fees recorded with the agreement, follow the selected package.
  var packages = document.getElementById('package');
  function syncPackage() {
    var prices = packages.selectedOptions[0].dataset;
    var chosen = packages.value !== '';
    form.elements['first-week-fee'].value = chosen ? prices.firstWeek : '';
    form.elements['weekly-fee'].value = chosen ? prices.weekly : '';
    document.getElementById('first-week-fee').textContent = chosen ? '$' + prices.firstWeek + ', paid at pick-up' : 'Select a package';
    document.getElementById('weekly-fee').textContent = chosen ? '$' + prices.weekly + ' a week, charged in advance' : 'Select a package';
  }
  packages.addEventListener('change', syncPackage);
  syncPackage();

  start.min = today();
  start.addEventListener('change', syncDates);
  dob.addEventListener('change', checkAge);

  var tracked = SETTINGS.gpsTracker === 'Yes';
  document.getElementById('gps-consent').hidden = !tracked;
  gpsAgree.required = tracked;

  // Signature: drawn in the box or attached as an image. Using one clears the other.
  var ink = pad.getContext('2d');
  var drawn = false;
  var drawing = false;
  ink.lineWidth = 6;
  ink.lineCap = ink.lineJoin = 'round';
  ink.strokeStyle = '#1E2530';

  function point(e) {
    var box = pad.getBoundingClientRect();
    return [(e.clientX - box.left) * pad.width / box.width, (e.clientY - box.top) * pad.height / box.height];
  }
  function clearPad() {
    ink.clearRect(0, 0, pad.width, pad.height);
    drawn = false;
  }
  pad.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    drawing = true;
    signatureFile.value = '';
    signatureFile.setCustomValidity('');
    ink.beginPath();
    ink.moveTo.apply(ink, point(e));
  });
  pad.addEventListener('pointermove', function (e) {
    if (!drawing) return;
    drawn = true;
    ink.lineTo.apply(ink, point(e));
    ink.stroke();
  });
  ['pointerup', 'pointercancel'].forEach(function (type) {
    pad.addEventListener(type, function () { drawing = false; });
  });
  document.getElementById('signature-clear').addEventListener('click', clearPad);
  signatureFile.addEventListener('change', function () {
    signatureFile.setCustomValidity('');
    if (signatureFile.files.length) clearPad();
  });

  function toBlob(canvas, type) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error('Image could not be read')); }, type, 0.85);
    });
  }

  // Shrink photos so all files fit in one submission. Redrawing also drops hidden photo data
  // such as the GPS position. PDFs are sent as they are.
  function prepare(file) {
    if (file.type === 'application/pdf') return Promise.resolve(file);
    return createImageBitmap(file).then(function (image) {
      var scale = Math.min(1, 2000 / Math.max(image.width, image.height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      var context = canvas.getContext('2d');
      context.fillStyle = '#FFFFFF'; // transparent PNGs would otherwise turn black
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return toBlob(canvas, 'image/jpeg');
    }).then(function (blob) {
      return new File([blob], file.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' });
    });
  }

  function prepareFiles() {
    return Promise.all([
      prepare(form.elements['id-1'].files[0]),
      prepare(form.elements['id-2'].files[0]),
      drawn
        ? toBlob(pad, 'image/png').then(function (blob) { return new File([blob], 'signature.png', { type: 'image/png' }); })
        : prepare(signatureFile.files[0])
    ]).then(function (files) {
      var total = files.reduce(function (sum, file) { return sum + file.size; }, 0);
      if (total > MAX_UPLOAD) throw new Error('too large');
      return { 'id-1': files[0], 'id-2': files[1], signature: files[2] };
    });
  }

  // Lock the page as the signed copy, ready to print or save as a PDF.
  function finish(signedAt, files) {
    var when = signedAt.toLocaleString('en-AU', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Australia/Sydney' });
    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      if (el.type === 'hidden' || el.name === 'bot-field' || el.type === 'checkbox') { el.disabled = true; return; }
      var answer;
      if (el === signatureFile) {
        answer = document.createElement('img');
        answer.src = URL.createObjectURL(files.signature);
        answer.alt = 'Rider signature';
        answer.className = 'signature-image';
        el.parentNode.firstChild.textContent = 'Rider signature';
      } else {
        answer = document.createElement('span');
        answer.className = 'answer';
        answer.textContent = el.type === 'file' ? 'Attached: ' + el.files[0].name
          : el.type === 'date' ? formatDate(el.value, { dateStyle: 'long' })
          : el.value;
      }
      el.replaceWith(answer);
    });
    button.remove();
    status.textContent = (live ? 'Signed electronically on ' : 'DRAFT, not signed or sent. Completed on ') + when + ' (Sydney time). Agreement version ' + form.dataset.version + '.';
    document.body.classList.add('is-done');
    document.getElementById('done-text').textContent = live
      ? 'Thank you. Your signed agreement has been received. Please save a copy for your records.'
      : 'This was a trial run. Nothing was sent or stored. A rider would see their completed copy below.';
    var done = document.getElementById('done');
    done.hidden = false;
    done.focus();
  }

  form.dataset.version = form.elements['agreement-version'].value;
  document.getElementById('print').addEventListener('click', function () { window.print(); });

  function send(signedAt, files) {
    var data = new FormData(form);
    Object.keys(files).forEach(function (name) { data.set(name, files[name]); });
    data.set('signed-at', signedAt.toISOString());
    data.set('legal-name', SETTINGS.legalName);
    data.set('bike-value', SETTINGS.bikeValue);
    data.set('theft-cap', SETTINGS.theftCap);
    data.set('bond', SETTINGS.bond);
    // No Content-Type header: the browser adds the multipart boundary itself.
    return fetch('/', { method: 'POST', body: data }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!drawn && !signatureFile.files.length) {
      signatureFile.setCustomValidity('Please sign in the box above, or attach your signature.');
      signatureFile.reportValidity();
      return;
    }
    var signedAt = new Date();
    var label = button.textContent;
    button.disabled = true;
    button.textContent = live ? 'Sending…' : 'Checking…';
    status.textContent = '';

    prepareFiles()
      .then(function (files) {
        return (live ? send(signedAt, files) : Promise.resolve()).then(function () { finish(signedAt, files); });
      })
      .catch(function (error) {
        button.disabled = false;
        button.textContent = label;
        status.textContent = error.message === 'too large'
          ? 'Your files are too large. Please attach photos or smaller PDFs, up to 7 MB in total.'
          : 'Sorry, the agreement could not be completed. Please check that your files open correctly and try again, or contact us at contact@melitabikes.com.';
      });
  });
})();
