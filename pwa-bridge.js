const STORAGE_API_KEY = 'arab_kitchen_api_url';

// ضع هنا رابط النشر النهائي لـ Google Apps Script Web App (/exec)
const EMBEDDED_API_URL = 'https://script.google.com/macros/s/AKfycbxyrsWvh3gdmoBxnZZ1NmpuGk5U5BXXMicbvIUTqWyPpawExhXsySc4JuD7Omn6VHIYqA/exec';

function getApiBase_() {
  const winUrl = typeof window !== 'undefined' ? String(window.ARAB_KITCHEN_API_URL || '').trim() : '';
  const lsUrl = typeof localStorage !== 'undefined' ? String(localStorage.getItem(STORAGE_API_KEY) || '').trim() : '';
  const embUrl = String(EMBEDDED_API_URL || '').trim();
  const isPlaceholder = !embUrl || embUrl.includes('YOUR_DEPLOYMENT_ID');
  return (winUrl || lsUrl || (!isPlaceholder ? embUrl : '')).trim();
}

function jsonpRequest_(params) {
  return new Promise((resolve, reject) => {
    const base = getApiBase_();
    if (!base) return reject(new Error('رابط API غير مضبوط في pwa-bridge.js'));
    const cbName = '__ak_cb_' + Date.now() + '_' + Math.floor(Math.random() * 100000);
    const script = document.createElement('script');
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('انتهت مهلة الاتصال بـ JSONP'));
    }, 15000);

    function cleanup() {
      clearTimeout(timer);
      try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    }

    window[cbName] = (data) => {
      cleanup();
      resolve(data);
    };

    const qs = new URLSearchParams({ ...params, callback: cbName }).toString();
    script.src = `${base}${base.includes('?') ? '&' : '?'}${qs}`;
    script.onerror = () => {
      cleanup();
      reject(new Error('تعذر تحميل استجابة JSONP'));
    };
    document.head.appendChild(script);
  });
}

async function getApi(params) {
  const base = getApiBase_();
  if (!base) throw new Error('رابط API غير مضبوط');
  const qs = new URLSearchParams(params).toString();
  try {
    const res = await fetch(`${base}${base.includes('?') ? '&' : '?'}${qs}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    return JSON.parse(text);
  } catch (_) {
    return jsonpRequest_(params);
  }
}

async function postApi(payload) {
  const base = getApiBase_();
  if (!base) throw new Error('رابط API غير مضبوط');
  const res = await fetch(base, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  return JSON.parse(text);
}

export const ArabKitchenAPI = {
  getApiUrl: () => getApiBase_(),
  setApiUrl: (url) => {
    const cleaned = String(url || '').trim();
    if (typeof window !== 'undefined') window.ARAB_KITCHEN_API_URL = cleaned;
    if (typeof localStorage !== 'undefined') {
      if (cleaned) localStorage.setItem(STORAGE_API_KEY, cleaned);
      else localStorage.removeItem(STORAGE_API_KEY);
    }
    return cleaned;
  },
  testConnection: async (overrideUrl) => {
    const prev = getApiBase_();
    if (overrideUrl) ArabKitchenAPI.setApiUrl(overrideUrl);
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const data = await getApi({ action: 'config' });
      const elapsedMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
      return { ok: true, elapsedMs, data };
    } catch (err) {
      const elapsedMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
      return { ok: false, elapsedMs, error: err && err.message ? err.message : 'تعذر الاتصال' };
    } finally {
      if (overrideUrl && prev !== overrideUrl) ArabKitchenAPI.setApiUrl(prev);
    }
  },
  getConfig: (licenseKey) => getApi({ action: 'config', licenseKey: licenseKey || '' }),
  verifyLicense: (licenseKey) => getApi({ action: 'verifyLicense', licenseKey: licenseKey || '' }),
  getLicenseByPhone: (phone) => getApi({ action: 'getLicenseByPhone', phone: phone || '' }),
  getItems: (licenseKey, isAdmin, pass) =>
    getApi({ action: 'items', licenseKey: licenseKey || '', isAdmin: String(!!isAdmin), pass: pass || '' }),
  verifyAdmin: (pass) => getApi({ action: 'verifyAdmin', pass: pass || '' }),
  getOrders: (pass) => getApi({ action: 'getOrders', pass }),
  getArchivedOrders: (pass) => getApi({ action: 'getArchivedOrders', pass }),
  trackOrder: (phone, orderId) => getApi({ action: 'trackOrder', phone: phone || '', orderId: orderId || '' }),
  getChangeRequests: (pass) => getApi({ action: 'getChangeRequests', pass }),
  getLicenses: (pass) => getApi({ action: 'getLicenses', pass }),
  requestLicense: (payload) => postApi({ action: 'requestLicense', payload }),
  createLicense: (pass, lic) => postApi({ action: 'createLicense', pass, lic }),
  setLicenseStatus: (pass, licenseKey, status, expiryDate) =>
    postApi({ action: 'setLicenseStatus', pass, licenseKey, status, expiryDate }),
  deleteLicense: (pass, licenseKey) => postApi({ action: 'deleteLicense', pass, licenseKey }),
  saveOrder: (licenseKey, order) => postApi({ action: 'saveOrder', licenseKey, order }),
  mutateOrderBeforeApproval: (payload) => postApi({ action: 'mutateOrderBeforeApproval', payload }),
  submitChangeRequest: (payload) => postApi({ action: 'submitChangeRequest', payload }),
  decideChangeRequest: (pass, requestId, decision, decisionNote) =>
    postApi({ action: 'decideChangeRequest', pass, requestId, decision, decisionNote }),
  cleanCategories: (pass) => postApi({ action: 'cleanCategories', pass }),
  updateOrderStatus: (pass, orderId, status) => postApi({ action: 'updateOrderStatus', pass, orderId, status }),
  setShowPrices: (pass, showPrices) => postApi({ action: 'setShowPrices', pass, showPrices }),
  setWhatsappNumber: (pass, whatsappNumber) => postApi({ action: 'setWhatsappNumber', pass, whatsappNumber }),
  addOrUpdateItem: (pass, item) => postApi({ action: 'addOrUpdateItem', pass, item }),
  seedMega: (pass) => postApi({ action: 'seedMega', pass }),
  refreshRates: (pass) => postApi({ action: 'refreshRates', pass })
};
