const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzc8fZqMQyi6y-GuVqYpLu-uLvDSk3i6RFX8Vgozghsv_pPQqnwweJ9c7ZiBpzwBuii3w/exec';

function assertValidEndpoint_() {
  const url = String(APPS_SCRIPT_URL || '').trim();
  if (!url.startsWith('https://script.google.com/macros/s/') || !url.endsWith('/exec')) {
    throw new Error('رابط APPS_SCRIPT_URL غير صالح أو ناقص /exec');
  }
  return url;
}

function parseJsonSafe_(text, sourceLabel) {
  const raw = String(text || '').trim();
  if (raw.startsWith('<!DOCTYPE') || raw.startsWith('<html')) {
    throw new Error(`${sourceLabel}: استجابة HTML بدلاً من JSON (تحقق من صلاحية Anyone أو 404)`);
  }
  try {
    return JSON.parse(raw);
  } catch (_) {
    throw new Error(`${sourceLabel}: تعذر تحليل JSON من الخادم`);
  }
}

function jsonpRequest(params) {
  return new Promise((resolve, reject) => {
    let endpoint = '';
    try {
      endpoint = assertValidEndpoint_();
    } catch (err) {
      reject(err);
      return;
    }

    const cbName = 'arabKitchenCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const query = new URLSearchParams({ ...params, callback: cbName });
    const script = document.createElement('script');
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('انتهت مهلة JSONP (25 ثانية)'));
    }, 25000);

    function cleanup() {
      clearTimeout(timer);
      try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    }

    window[cbName] = data => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('تعذر تحميل JSONP — تحقق من نشر Anyone وآخر إصدار /exec'));
    };

    script.src = `${endpoint}?${query.toString()}`;
    document.body.appendChild(script);
  });
}

async function apiGet(action, extraParams = {}) {
  const endpoint = assertValidEndpoint_();
  const params = { action, ...extraParams };
  let fetchErr = '';

  try {
    const res = await fetch(`${endpoint}?${new URLSearchParams(params).toString()}`, {
      method: 'GET',
      cache: 'no-store',
      redirect: 'follow'
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    return parseJsonSafe_(text, 'GET');
  } catch (e) {
    fetchErr = e && e.message ? e.message : 'fetch failed';
  }

  try {
    return await jsonpRequest(params);
  } catch (jpErr) {
    throw new Error(`${jpErr.message} | fetch: ${fetchErr}`);
  }
}

async function apiPost(action, payload) {
  const endpoint = assertValidEndpoint_();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body: JSON.stringify({ action, ...payload })
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const text = await res.text();
  return parseJsonSafe_(text, 'POST');
}

export const ArabKitchenAPI = {
  getConfig: (licenseKey = '') => apiGet('config', { licenseKey }),
  verifyLicense: licenseKey => apiGet('verifyLicense', { licenseKey }),
  requestLicense: payload => apiPost('requestLicense', { payload }),
  getLicenseByPhone: phone => apiGet('getLicenseByPhone', { phone }),
  getItems: (licenseKey = '', isAdmin = false, pass = '') =>
    apiGet('items', { licenseKey, isAdmin: String(!!isAdmin), pass }),
  saveOrder: (licenseKey, order) => apiPost('saveOrder', { licenseKey, order }),
  verifyAdmin: pass => apiGet('verifyAdmin', { pass }),
  setShowPrices: (pass, showPrices) => apiPost('setShowPrices', { pass, showPrices: !!showPrices }),
  setWhatsappNumber: (pass, whatsappNumber) => apiPost('setWhatsappNumber', { pass, whatsappNumber }),
  addOrUpdateItem: (pass, item) => apiPost('addOrUpdateItem', { pass, item }),
  seedMenu: pass => apiPost('seedMenu', { pass }),
  seedMega: pass => apiPost('seedMega', { pass }),
  getOrders: pass => apiGet('getOrders', { pass }),
  getArchivedOrders: pass => apiGet('getArchivedOrders', { pass }),
  updateOrderStatus: (pass, orderId, status) => apiPost('updateOrderStatus', { pass, orderId, status }),
  getLicenses: pass => apiGet('getLicenses', { pass }),
  createLicense: (pass, lic) => apiPost('createLicense', { pass, lic }),
  setLicenseStatus: (pass, licenseKey, status, expiryDate = '') =>
    apiPost('setLicenseStatus', { pass, licenseKey, status, expiryDate }),
  deleteLicense: (pass, licenseKey) =>
    apiPost('deleteLicense', { pass, licenseKey })
};
