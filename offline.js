(() => {
  'use strict';
  const statusEl = document.getElementById('offlineStatus');
  const retryButton = document.getElementById('retryOffline');
  const setStatus = message => {
    if (statusEl) statusEl.textContent = message;
  };
  const reportError = (label, error) => {
    const detail = error && (error.message || String(error));
    setStatus(label + (detail ? ': ' + detail : '.'));
    console.error('[Ahkam Atabat offline]', label, error || '');
  };
  if (!statusEl) {
    console.error('[Ahkam Atabat offline] #offlineStatus element is missing.');
    return;
  }
  setStatus('ابزار تشخیص آفلاین اجرا شد؛ بررسی پشتیبانی مرورگر...');
  window.addEventListener('error', event => {
    if (event && event.message) setStatus('خطای اجرای صفحه: ' + event.message);
  });
  window.addEventListener('unhandledrejection', event => {
    const reason = event && event.reason;
    setStatus('خطای پردازش ناهمگام: ' + (reason && reason.message ? reason.message : String(reason || 'نامشخص')));
  });
  if (!('serviceWorker' in navigator)) {
    setStatus('این مرورگر از Service Worker پشتیبانی نمی‌کند؛ اجرای آفلاین ممکن نیست.');
    return;
  }
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
    setStatus('ثبت آفلاین ممکن نیست: صفحه در بستر امن HTTPS اجرا نشده است.');
    return;
  }
  let registration = null;
  let started = false;
  let statusTimer = null;
  const getWorker = () => registration && (registration.active || registration.waiting || registration.installing) || navigator.serviceWorker.controller;
  const showWorkerState = worker => {
    if (!worker) return;
    const state = worker.state;
    if (state === 'installing') setStatus('سرویس‌ورکر دریافت شده و در حال نصب است؛ فایل پوسته بررسی می‌شود.');
    else if (state === 'installed') setStatus('سرویس‌ورکر نصب شد؛ در انتظار فعال‌شدن است.');
    else if (state === 'activating') setStatus('سرویس‌ورکر در حال فعال‌شدن است.');
    else if (state === 'activated') {
      setStatus('سرویس‌ورکر فعال شد؛ وضعیت ذخیره‌سازی آفلاین بررسی می‌شود.');
      startWorkerTasks();
    } else if (state === 'redundant') {
      setStatus('سرویس‌ورکر جایگزین یا متوقف شد؛ احتمال خطا در نصب وجود دارد.');
    }
  };
  const renderStatus = state => {
    if (!state) {
      setStatus('سرویس‌ورکر فعال است، اما هنوز گزارشی از وضعیت تصاویر دریافت نشده است.');
      return;
    }
    if (state.phase === 'images-downloading') {
      setStatus('پوستهٔ آفلاین فعال است؛ تصاویر در حال ذخیره‌اند: ' + state.cached + ' از ' + state.total + '.');
    } else if (state.phase === 'complete') {
      setStatus('نسخهٔ آفلاین آماده است؛ هر ' + state.total + ' تصویر ذخیره شده‌اند.');
    } else if (state.phase === 'partial') {
      const first = state.failures && state.failures[0];
      const reason = first ? ' نخستین خطا: ' + (first.error || 'نامشخص') : '';
      setStatus('ذخیرهٔ تصاویر کامل نیست: ' + state.cached + ' از ' + state.total + '؛ باقی‌مانده: ' + state.failed + '.' + reason);
    } else {
      setStatus('سرویس‌ورکر فعال است؛ وضعیت تصاویر در حال بررسی است.');
    }
    if (retryButton) retryButton.hidden = state.phase !== 'partial';
  };
  const send = type => {
    const worker = registration && registration.active || navigator.serviceWorker.controller;
    if (!worker) {
      setStatus('ثبت سرویس‌ورکر انجام شده، اما هنوز worker فعال یا کنترل‌کننده‌ای وجود ندارد.');
      return false;
    }
    try {
      worker.postMessage({type});
      return true;
    } catch (error) {
      reportError('ارسال فرمان به سرویس‌ورکر ناموفق بود', error);
      return false;
    }
  };
  function startWorkerTasks() {
    if (started) return;
    const worker = registration && registration.active || navigator.serviceWorker.controller;
    if (!worker) return;
    started = true;
    send('GET_STATUS');
    send('START_IMAGE_CACHE');
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      if (statusEl && /در حال بررسی|در حال ذخیره/.test(statusEl.textContent)) {
        setStatus('سرویس‌ورکر فعال است، اما پاسخ وضعیت تصاویر دریافت نشد؛ ارتباط صفحه و سرویس‌ورکر باید بررسی شود.');
      }
    }, 18000);
  }
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data && event.data.type === 'OFFLINE_STATUS') {
      if (statusTimer) clearTimeout(statusTimer);
      renderStatus(event.data.status);
    }
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    started = false;
    setStatus('سرویس‌ورکر کنترل صفحه را به دست گرفت؛ بررسی ذخیره‌سازی آغاز می‌شود.');
    startWorkerTasks();
  });
  if (retryButton) retryButton.addEventListener('click', () => {
    if (!send('RETRY_IMAGE_CACHE')) setStatus('امکان ارسال فرمان تلاش مجدد وجود ندارد؛ سرویس‌ورکر فعال نیست.');
  });
  setStatus('در حال ثبت سرویس‌ورکر؛ منتظر پاسخ مرورگر...');
  const registrationTimer = setTimeout(() => {
    if (!registration) setStatus('ثبت سرویس‌ورکر بیش از ۱۵ ثانیه طول کشید؛ ممکن است مرورگر یا شبکه درخواست را متوقف کرده باشد.');
  }, 15000);
  navigator.serviceWorker.register('./sw.js', {scope: './'}).then(reg => {
    clearTimeout(registrationTimer);
    registration = reg;
    setStatus('ثبت سرویس‌ورکر موفق بود؛ بررسی وضعیت نصب...');
    reg.addEventListener('updatefound', () => {
      const installing = reg.installing;
      if (installing) {
        installing.addEventListener('statechange', () => showWorkerState(installing));
        showWorkerState(installing);
      }
    });
    const worker = reg.installing || reg.waiting || reg.active;
    if (worker) {
      worker.addEventListener('statechange', () => showWorkerState(worker));
      showWorkerState(worker);
    } else {
      setStatus('ثبت انجام شد، اما مرورگر هیچ worker در حال نصب، انتظار یا فعال ندارد.');
    }
    if (reg.active && reg.active.state === 'activated') startWorkerTasks();
  }).catch(error => {
    clearTimeout(registrationTimer);
    reportError('ثبت سرویس‌ورکر ناموفق بود', error);
  });
})();
