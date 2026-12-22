const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzJubvBs_qgJPa_GTXffe2xrmoHLt9Po3JzUFbgJ5l7O4RED-jHgKJSgwDCfMN_7Frt3g/exec';

function assertValidEndpoint_() {
  const url = String(APPS_SCRIPT_URL || '').trim();
  if (!url.startsWith('https://script.google.com/macros/s/') || !url.endsWith('/exec')) throw new Error('رابط APPS_SCRIPT_URL غير صالح');
  return url;
}
function parseJsonSafe_(text, sourceLabel) {
  const raw = String(text || '').trim();
  if (raw.startsWith('<!DOCTYPE') || raw.startsWith('<html')) throw new Error(`${sourceLabel}: استجابة HTML بدلاً من JSON`);
  return JSON.parse(raw);
}
function jsonpRequest(params) {
  return new Promise((resolve, reject) => {
    const endpoint = assertValidEndpoint_();
    const cbName = 'arabKitchenCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const script = document.createElement('script');
    let settled = false;
    const timer = setTimeout(() => { if (!settled) { settled = true; cleanup(); reject(new Error('انتهت مهلة JSONP')); } }, 25000);
    function cleanup() { clearTimeout(timer); try { delete window[cbName]; } catch (_) { window[cbName] = undefined; } script.remove(); }
    window[cbName] = d => { if (!settled) { settled = true; cleanup(); resolve(d); } };
    script.onerror = () => { if (!settled) { settled = true; cleanup(); reject(new Error('تعذر تحميل JSONP')); } };
    script.src = `${endpoint}?${new URLSearchParams({ ...params, callback: cbName }).toString()}`;
    document.body.appendChild(script);
  });
}
async function apiGet(action, extraParams = {}) {
  const endpoint = assertValidEndpoint_(), params = { action, ...extraParams };
  let fetchErr = '';
  try {
    const res = await fetch(`${endpoint}?${new URLSearchParams(params).toString()}`, { cache: 'no-store', redirect: 'follow' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return parseJsonSafe_(await res.text(), 'GET');
  } catch (e) { fetchErr = e && e.message ? e.message : 'fetch failed'; }
  try { return await jsonpRequest(params); } catch (jpErr) { throw new Error(`${jpErr.message} | fetch: ${fetchErr}`); }
}
async function apiPost(action, payload) {
  const res = await fetch(assertValidEndpoint_(), {
    method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow',
    body: JSON.stringify({ action, ...payload })
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return parseJsonSafe_(await res.text(), 'POST');
}

export const ArabKitchenAPI = {
  getConfig: (licenseKey = '') => apiGet('config', { licenseKey }),
  verifyLicense: licenseKey => apiGet('verifyLicense', { licenseKey }),
  requestLicense: payload => apiPost('requestLicense', { payload }),
  getLicenseByPhone: phone => apiGet('getLicenseByPhone', { phone }),
  getItems: (licenseKey = '', isAdmin = false, pass = '') => apiGet('items', { licenseKey, isAdmin: String(!!isAdmin), pass }),
  saveOrder: (licenseKey, order) => apiPost('saveOrder', { licenseKey, order }),
  trackOrder: (phone = '', orderId = '') => apiGet('trackOrder', { phone, orderId }),
  mutateOrderBeforeApproval: payload => apiPost('mutateOrderBeforeApproval', { payload }),
  submitChangeRequest: payload => apiPost('submitChangeRequest', { payload }),
  getChangeRequests: pass => apiGet('getChangeRequests', { pass }),
  decideChangeRequest: (pass, requestId, decision, decisionNote = '') => apiPost('decideChangeRequest', { pass, requestId, decision, decisionNote }),
  verifyAdmin: pass => apiGet('verifyAdmin', { pass }),
  setShowPrices: (pass, showPrices) => apiPost('setShowPrices', { pass, showPrices: !!showPrices }),
  setWhatsappNumber: (pass, whatsappNumber) => apiPost('setWhatsappNumber', { pass, whatsappNumber }),
  addOrUpdateItem: (pass, item) => apiPost('addOrUpdateItem', { pass, item }),
  seedMega: pass => apiPost('seedMega', { pass }),
  getOrders: pass => apiGet('getOrders', { pass }),
  getArchivedOrders: pass => apiGet('getArchivedOrders', { pass }),
  updateOrderStatus: (pass, orderId, status) => apiPost('updateOrderStatus', { pass, orderId, status }),
  getLicenses: pass => apiGet('getLicenses', { pass }),
  createLicense: (pass, lic) => apiPost('createLicense', { pass, lic }),
  setLicenseStatus: (pass, licenseKey, status, expiryDate = '') => apiPost('setLicenseStatus', { pass, licenseKey, status, expiryDate }),
  deleteLicense: (pass, licenseKey) => apiPost('deleteLicense', { pass, licenseKey })
};
