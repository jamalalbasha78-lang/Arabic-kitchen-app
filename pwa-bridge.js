const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxWRBN_ioQs6JiMoyq9KAVnZnRX4Zf4qqQmrRUu5P84M0xYS-ws19ATAmNyIHveqMrybQ/exec';

function jsonpRequest(params) {
  return new Promise((resolve, reject) => {
    if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.includes('REPLACE_WITH_DEPLOYMENT_ID')) {
      reject(new Error('لم يتم ضبط APPS_SCRIPT_URL في pwa-bridge.js'));
      return;
    }

    const cbName = 'arabKitchenCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const query = new URLSearchParams({ ...params, callback: cbName });
    const script = document.createElement('script');
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('انتهت مهلة JSONP (25 ثانية)'));
    }, 25000);

    function cleanup() {
      clearTimeout(timer);
      try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    }

    window[cbName] = data => {
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      cleanup();
      reject(new Error('تعذر تحميل JSONP — تحقق من صلاحية Anyone ورابط /exec'));
    };

    script.src = `${APPS_SCRIPT_URL}?${query.toString()}`;
    document.body.appendChild(script);
  });
}

async function apiGet(action, extraParams = {}) {
  const params = { action, ...extraParams };
  let fetchErr = '';
  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?${new URLSearchParams(params).toString()}`, {
      method: 'GET',
      cache: 'no-store',
      redirect: 'follow'
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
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
  if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.includes('REPLACE_WITH_DEPLOYMENT_ID')) {
    throw new Error('لم يتم ضبط APPS_SCRIPT_URL في pwa-bridge.js');
  }
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body: JSON.stringify({ action, ...payload })
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return await res.json();
}

export const ArabKitchenAPI = {
  getConfig: (licenseKey = '') => apiGet('config', { licenseKey }),
  verifyLicense: licenseKey => apiGet('verifyLicense', { licenseKey }),
  requestLicense: payload => apiPost('requestLicense', { payload }),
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
  updateOrderStatus: (pass, orderId, status) => apiPost('updateOrderStatus', { pass, orderId, status }),
  getLicenses: pass => apiGet('getLicenses', { pass }),
  createLicense: (pass, lic) => apiPost('createLicense', { pass, lic }),
  setLicenseStatus: (pass, licenseKey, status, expiryDate = '') =>
    apiPost('setLicenseStatus', { pass, licenseKey, status, expiryDate }),
  deleteLicense: (pass, licenseKey) =>
    apiPost('deleteLicense', { pass, licenseKey })
};
