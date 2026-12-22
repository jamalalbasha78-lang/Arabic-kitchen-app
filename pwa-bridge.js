const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwcOdxqr53vlQk0_zJfQdbffo4NRGXfPEQloycBZmFeJ23spc6nnO5BNGR-YUPZdUyRZQ/exec';

function jsonpRequest(params) {
  return new Promise((resolve, reject) => {
    const cbName = 'arabKitchenCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const query = new URLSearchParams({ ...params, callback: cbName });
    const script = document.createElement('script');
    const timer = setTimeout(() => { cleanup(); reject(new Error('انتهت مهلة الاتصال')); }, 15000);

    function cleanup() {
      clearTimeout(timer);
      delete window[cbName];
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
  try {
    const res = await fetch(`${APPS_SCRIPT_URL}?${new URLSearchParams(params).toString()}`, { method: 'GET', cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch (_) {
    return await jsonpRequest(params);
  }
}

async function apiPost(action, payload) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...payload })
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return await res.json();
}

export const ArabKitchenAPI = {
  getConfig: () => apiGet('config'),
  getItems: (isAdmin = false, pass = '') => apiGet('items', { isAdmin: String(!!isAdmin), pass }),
  saveOrder: order => apiPost('saveOrder', { order }),
  verifyAdmin: pass => apiGet('verifyAdmin', { pass }),
  setShowPrices: (pass, showPrices) => apiPost('setShowPrices', { pass, showPrices: !!showPrices }),
  setWhatsappNumber: (pass, whatsappNumber) => apiPost('setWhatsappNumber', { pass, whatsappNumber }),
  addOrUpdateItem: (pass, item) => apiPost('addOrUpdateItem', { pass, item }),
  seedMenu: pass => apiPost('seedMenu', { pass }),
  getOrders: pass => apiGet('getOrders', { pass }),
  updateOrderStatus: (pass, orderId, status) => apiPost('updateOrderStatus', { pass, orderId, status })
};
