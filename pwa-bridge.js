const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwBYjT2KTP_CE3FXWwidYCwpHsjx2QH6k5X7DwXeVrIhiiaTA-xmloGwTk0UckZjQvmrw/exec';

function jsonpRequest(params) {
  return new Promise((resolve, reject) => {
    const cbName = 'arabKitchenCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const query = new URLSearchParams({ ...params, callback: cbName });
    const script = document.createElement('script');
    const timer = setTimeout(() => { cleanup(); reject(new Error('انتهت مهلة JSONP')); }, 25000);
    function cleanup() {
      clearTimeout(timer);
      try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    }
    window[cbName] = data => { cleanup(); resolve(data); };
    script.onerror = () => { cleanup(); reject(new Error('تعذر تحميل JSONP')); };
    script.src = `${APPS_SCRIPT_URL}?${query.toString()}`;
    document.body.appendChild(script);
  });
}

async function apiGet(action, extraParams = {}) {
  const params = { action, ...extraParams };
  let fetchErr = '';
  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?${new URLSearchParams(params).toString()}`, { method: 'GET', cache: 'no-store', redirect: 'follow' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch (e) { fetchErr = e && e.message ? e.message : 'fetch failed'; }
  try { return await jsonpRequest(params); } catch (jpErr) { throw new Error(`${jpErr.message} | fetch: ${fetchErr}`); }
}

async function apiPost(action, payload) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow',
    body: JSON.stringify({ action, ...payload })
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return await res.json();
}

export const ArabKitchenAPI = {
  getConfig: (licenseKey = '') => apiGet('config', { licenseKey }),
  verifyLicense: licenseKey => apiGet('verifyLicense', { licenseKey }),
  requestLicense: payload => apiPost('requestLicense', { payload }),
  getItems: (licenseKey = '', isAdmin = false, pass = '') => apiGet('items', { licenseKey, isAdmin: String(!!isAdmin), pass }),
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
  setLicenseStatus: (pass, licenseKey, status, expiryDate = '') => apiPost('setLicenseStatus', { pass, licenseKey, status, expiryDate }),
  deleteLicense: (pass, licenseKey) => apiPost('deleteLicense', { pass, licenseKey })
};
