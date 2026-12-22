const ADMIN_PASS = '0000';
const REQUIRE_LICENSE = true;

const COUNTRY_CONFIG = {
  'السعودية': { currency: 'ر.س', rate: 1 },
  'سوريا': { currency: 'ل.س', rate: 3800 },
  'مصر': { currency: 'ج.م', rate: 13 },
  'الإمارات': { currency: 'د.إ', rate: 0.98 },
  'الأردن': { currency: 'د.أ', rate: 0.19 },
  'لبنان': { currency: 'ل.ل', rate: 23800 },
  'العراق': { currency: 'د.ع', rate: 350 },
  'المغرب': { currency: 'د.م', rate: 2.65 },
  'تونس': { currency: 'د.ت', rate: 0.83 },
  'الجزائر': { currency: 'د.ج', rate: 36 },
  'ليبيا': { currency: 'د.ل', rate: 1.3 },
  'اليمن': { currency: 'ر.ي', rate: 67 },
  'الكويت': { currency: 'د.ك', rate: 0.082 },
  'قطر': { currency: 'ر.ق', rate: 0.97 },
  'البحرين': { currency: 'د.ب', rate: 0.1 },
  'عُمان': { currency: 'ر.ع', rate: 0.102 },
  'السودان': { currency: 'ج.س', rate: 160 },
  'موريتانيا': { currency: 'أ.م', rate: 10.5 },
  'الصومال': { currency: 'ش.ص', rate: 152 },
  'جيبوتي': { currency: 'ف.ج', rate: 47 },
  'جزر القمر': { currency: 'ف.ق', rate: 120 }
};

function normalizeImageUrl_(url, title, country, category) {
  const raw = String(url || '').trim();
  if (!raw) return makeRichFoodSvg_(title, country, category);
  const driveMatch = raw.match(/\/d\/([a-zA-Z0-9_-]+)/) || raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) return 'https://drive.google.com/uc?export=view&id=' + driveMatch[1];
  return raw;
}

function makeRichFoodSvg_(title, country, category) {
  let c1 = '#4a633b', c2 = '#233319', ring = '#d6e3cc', badge = 'أطباق', icon = '🍽️';
  if (category.indexOf('ألبان') >= 0) { c1 = '#b89f72'; c2 = '#6d5832'; ring = '#f7f1e3'; badge = 'ألبان'; icon = '🥛'; }
  else if (category.indexOf('مونة') >= 0) { c1 = '#b85d3b'; c2 = '#5e2410'; ring = '#fae7df'; badge = 'مونة'; icon = '🫙'; }
  else if (category.indexOf('حلويات') >= 0) { c1 = '#c78a38'; c2 = '#6e420b'; ring = '#fdf0d8'; badge = 'حلويات'; icon = '🍮'; }
  else if (category.indexOf('مخبوزات') >= 0) { c1 = '#b5773e'; c2 = '#59320f'; ring = '#f7eadc'; badge = 'مخبوزات'; icon = '🥖'; }
  else if (category.indexOf('مشروبات') >= 0) { c1 = '#2f6f6d'; c2 = '#133635'; ring = '#dff2f1'; badge = 'مشروبات'; icon = '☕'; }

  const shortTitle = String(title || '').slice(0, 30);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">` +
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>` +
    `<rect width="640" height="360" rx="18" fill="url(#bg)"/>` +
    `<rect x="24" y="22" width="120" height="34" rx="17" fill="${ring}"/>` +
    `<text x="84" y="45" font-size="17" font-weight="bold" fill="${c2}" text-anchor="middle" font-family="Tahoma,Arial,sans-serif">${escapeXml_(badge)}</text>` +
    `<circle cx="320" cy="132" r="64" fill="rgba(255,255,255,0.18)" stroke="${ring}" stroke-width="3"/>` +
    `<text x="320" y="154" font-size="64" text-anchor="middle">${icon}</text>` +
    `<rect x="44" y="218" width="552" height="106" rx="14" fill="rgba(0,0,0,0.28)"/>` +
    `<text x="320" y="262" font-size="26" font-weight="bold" fill="#fff" text-anchor="middle" font-family="Tahoma,Arial,sans-serif">${escapeXml_(shortTitle)}</text>` +
    `<text x="320" y="298" font-size="18" fill="${ring}" text-anchor="middle" font-family="Tahoma,Arial,sans-serif">${escapeXml_(country)}</text>` +
    `</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function escapeXml_(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function jsonOutput_(obj, callback) {
  const body = JSON.stringify(obj);
  if (callback) return ContentService.createTextOutput(`${callback}(${body});`).setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function getLicensesSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('التراخيص');
  if (!sh) {
    sh = ss.insertSheet('التراخيص');
    sh.appendRow(['License_Key', 'Client_Name', 'Phone', 'Status', 'Expiry_Date', 'Plan', 'Approved_By_Owner', 'Notes']);
    sh.appendRow(['AK-OWNER-0000', 'جمال الباشا', '', 'Paid', '2099-12-31', 'Owner', 'Manual', 'حساب المالك']);
  }
  return sh;
}

function checkLicense_(licenseKey) {
  if (!REQUIRE_LICENSE) return { valid: true, status: 'Bypass', clientName: 'Test' };
  const key = String(licenseKey || '').trim();
  if (!key) return { valid: false, code: 'LICENSE_REQUIRED', message: 'مطلوب مفتاح ترخيص مفعل.' };
  const sh = getLicensesSheet_();
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === key) {
      const status = String(rows[i][3] || 'Pending').trim();
      const expiryRaw = rows[i][4];
      const expiryDate = expiryRaw ? new Date(expiryRaw) : null;
      const expired = expiryDate && !isNaN(expiryDate.getTime()) && expiryDate.getTime() < Date.now();
      if (status !== 'Paid') return { valid: false, code: 'PAYMENT_PENDING', status, message: 'الترخيص بانتظار موافقة المالك وتأكيد الدفع.' };
      if (expired) return { valid: false, code: 'LICENSE_EXPIRED', status: 'Expired', message: 'انتهت صلاحية الترخيص.' };
      return { valid: true, status: 'Paid', clientName: String(rows[i][1] || '') };
    }
  }
  return { valid: false, code: 'INVALID_LICENSE', message: 'مفتاح الترخيص غير موجود.' };
}

function requestLicense(payload) {
  const sh = getLicensesSheet_();
  const clientName = String((payload && payload.clientName) || '').trim();
  const phone = String((payload && payload.phone) || '').trim();
  const plan = String((payload && payload.plan) || 'ترخيص نسخة').trim();
  const notes = String((payload && payload.notes) || '').trim();
  if (!clientName || !phone) throw new Error('الاسم ورقم الجوال مطلوبان.');
  const key = 'AK-REQ-' + Utilities.getUuid().slice(0, 8).toUpperCase();
  sh.appendRow([key, clientName, phone, 'Pending', '', plan, '', notes]);
  return { ok: true, licenseKey: key, status: 'Pending' };
}

function getLicenses(pass) {
  if (!verifyAdmin(pass)) throw new Error('كلمة مرور الإدارة غير صحيحة');
  const sh = getLicensesSheet_();
  const data = sh.getDataRange().getValues();
  const list = [];
  for (let i = data.length - 1; i >= 1; i--) {
    const r = data[i];
    if (!r[0]) continue;
    list.push({
      licenseKey: String(r[0]), clientName: String(r[1] || ''), phone: String(r[2] || ''),
      status: String(r[3] || 'Pending'),
      expiryDate: r[4] ? Utilities.formatDate(new Date(r[4]), 'Asia/Riyadh', 'yyyy-MM-dd') : '',
      plan: String(r[5] || ''), approvedByOwner: String(r[6] || ''), notes: String(r[7] || '')
    });
  }
  return list;
}

function createLicense(pass, lic) {
  if (!verifyAdmin(pass)) throw new Error('كلمة مرور الإدارة غير صحيحة');
  const sh = getLicensesSheet_();
  const key = String((lic && lic.licenseKey) || ('AK-' + Utilities.getUuid().slice(0, 8).toUpperCase())).trim();
  const status = String((lic && lic.status) || 'Pending').trim();
  sh.appendRow([
    key, String((lic && lic.clientName) || 'عميل').trim(), String((lic && lic.phone) || '').trim(),
    status, String((lic && lic.expiryDate) || '').trim(), String((lic && lic.plan) || 'ترخيص نسخة').trim(),
    status === 'Paid' ? 'Owner-Confirmed' : '', String((lic && lic.notes) || '')
  ]);
  return { ok: true, licenseKey: key, status };
}

function setLicenseStatus(pass, licenseKey, status, expiryDate) {
  if (!verifyAdmin(pass)) throw new Error('كلمة مرور الإدارة غير صحيحة');
  const sh = getLicensesSheet_();
  const data = sh.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === String(licenseKey).trim()) {
      sh.getRange(i + 1, 4).setValue(status);
      if (expiryDate) sh.getRange(i + 1, 5).setValue(expiryDate);
      sh.getRange(i + 1, 7).setValue(status === 'Paid' ? 'Owner-Confirmed' : 'Revoked');
      return { ok: true, licenseKey, status };
    }
  }
  throw new Error('المفتاح غير موجود');
}

function handleApiGet_(e) {
  const p = (e && e.parameter) || {};
  const action = String(p.action || '');
  const cb = p.callback ? String(p.callback).replace(/[^a-zA-Z0-9_$]/g, '') : '';
  const isAdmin = String(p.isAdmin) === 'true' && verifyAdmin(p.pass || '');

  if (action === 'verifyLicense') return jsonOutput_(checkLicense_(p.licenseKey || ''), cb);
  if (action === 'config') return jsonOutput_(getAppConfig(), cb);
  if (action === 'items') {
    const lic = checkLicense_(p.licenseKey || '');
    if (!lic.valid && !isAdmin) return jsonOutput_({ ok: false, ...lic }, cb);
    return jsonOutput_(getItems(isAdmin), cb);
  }
  if (action === 'verifyAdmin') return jsonOutput_({ ok: verifyAdmin(p.pass || '') }, cb);
  if (action === 'getOrders') return jsonOutput_(getOrders(p.pass || ''), cb);
  if (action === 'getLicenses') return jsonOutput_(getLicenses(p.pass || ''), cb);
  return jsonOutput_({ ok: false, error: 'Unknown action' }, cb);
}

function doGet(e) {
  if (e && e.parameter && e.parameter.action) return handleApiGet_(e);
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('المطبخ العربي')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(data.action || '');
    if (action === 'requestLicense') return jsonOutput_(requestLicense(data.payload || {}), '');
    if (action === 'createLicense') return jsonOutput_(createLicense(data.pass || '', data.lic || {}), '');
    if (action === 'setLicenseStatus') return jsonOutput_(setLicenseStatus(data.pass || '', data.licenseKey, data.status, data.expiryDate), '');
    if (action === 'saveOrder') {
      const lic = checkLicense_(data.licenseKey || '');
      if (!lic.valid) return jsonOutput_({ ok: false, ...lic }, '');
      return jsonOutput_(saveOrder(data.order || {}), '');
    }
    if (action === 'setShowPrices') return jsonOutput_(setShowPrices(data.pass || '', data.showPrices), '');
    if (action === 'setWhatsappNumber') return jsonOutput_(setWhatsappNumber(data.pass || '', data.whatsappNumber), '');
    if (action === 'addOrUpdateItem') return jsonOutput_(addOrUpdateItem(data.pass || '', data.item || {}), '');
    if (action === 'seedMenu') return jsonOutput_(seedFromAdmin(data.pass || ''), '');
    if (action === 'updateOrderStatus') return jsonOutput_(updateOrderStatus(data.pass || '', data.orderId, data.status), '');
    return jsonOutput_({ ok: false, error: 'Unknown action' }, '');
  } catch (err) {
    return jsonOutput_({ ok: false, error: err && err.message ? err.message : 'Server error' }, '');
  }
}

function getSettingsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('الإعدادات');
  if (!sh) {
    sh = ss.insertSheet('الإعدادات');
    sh.appendRow(['المفتاح', 'القيمة']);
    sh.appendRow(['showPrices', 'false']);
    sh.appendRow(['defaultCountry', 'السعودية']);
    sh.appendRow(['whatsappNumber', '966500000000']);
  }
  return sh;
}

function getAppConfig() {
  const sh = getSettingsSheet_();
  const rows = sh.getDataRange().getValues();
  const cfg = {
    showPrices: false,
    defaultCountry: 'السعودية',
    whatsappNumber: '966500000000',
    countries: COUNTRY_CONFIG,
    categories: [
      'ألبان ومونة > قشطة وقيمر', 'ألبان ومونة > أجبان', 'ألبان ومونة > لبنة',
      'ألبان ومونة > جميد وكشك', 'ألبان ومونة > سمن وزبدة',
      'مونة > مقدوس ومخللات', 'مونة > دبس ومربيات', 'مونة > بهارات وزعتر',
      'مونة > حبوب وتمور', 'مونة > زيوت وبهارات', 'مونة > محاشي وخضار',
      'أطباق رئيسية > كبة ومقالي', 'أطباق رئيسية > شيشبرك وباشا وعساكره',
      'أطباق رئيسية > يخاني وحبوب', 'أطباق رئيسية > أرز ومناسبات',
      'أطباق رئيسية > مشويات وحنيذ ومندي', 'أطباق رئيسية > مقالي ومقبلات ساخنة',
      'أطباق رئيسية > فول وحمص ومقبلات', 'أطباق رئيسية > بحريات ومأكولات بحرية',
      'أطباق رئيسية > أطباق إقليمية', 'مقبلات وسلطات > باردة وساخنة',
      'حلويات > شرقية ومونة', 'حلويات > حليب ومونة', 'حلويات > تراثية ومونة',
      'مخبوزات > تقليدية ومونة', 'مخبوزات > تميس وفطائر', 'مخبوزات > معجنات وفطائر',
      'مشروبات > مركبات ومونة'
    ]
  };
  for (let i = 1; i < rows.length; i++) {
    const k = String(rows[i][0] || '').trim();
    const v = String(rows[i][1] || '').trim();
    if (k === 'showPrices') cfg.showPrices = (v.toLowerCase() === 'true');
    if (k === 'defaultCountry' && v) cfg.defaultCountry = v;
    if (k === 'whatsappNumber' && v) cfg.whatsappNumber = v.replace(/\D/g, '');
  }
  return cfg;
}

function setShowPrices(pass, showPrices) {
  if (!verifyAdmin(pass)) throw new Error('كلمة مرور الإدارة غير صحيحة');
  const sh = getSettingsSheet_();
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === 'showPrices') {
      sh.getRange(i + 1, 2).setValue(Boolean(showPrices) ? 'true' : 'false');
      return { ok: true, showPrices: Boolean(showPrices) };
    }
  }
  sh.appendRow(['showPrices', Boolean(showPrices) ? 'true' : 'false']);
  return { ok: true, showPrices: Boolean(showPrices) };
}

function setWhatsappNumber(pass, whatsappNumber) {
  if (!verifyAdmin(pass)) throw new Error('كلمة مرور الإدارة غير صحيحة');
  const cleaned = String(whatsappNumber || '').replace(/\D/g, '');
  if (cleaned.length < 8) throw new Error('رقم الواتساب غير صحيح');
  const sh = getSettingsSheet_();
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === 'whatsappNumber') {
      sh.getRange(i + 1, 2).setValue(cleaned);
      return { ok: true, whatsappNumber: cleaned };
    }
  }
  sh.appendRow(['whatsappNumber', cleaned]);
  return { ok: true, whatsappNumber: cleaned };
}

function buildCatalogRows_() {
  const countries = [
    'سوريا', 'لبنان', 'فلسطين', 'الأردن', 'مصر', 'العراق', 'السعودية',
    'الإمارات', 'الكويت', 'قطر', 'البحرين', 'عُمان', 'اليمن', 'المغرب',
    'تونس', 'الجزائر', 'ليبيا', 'السودان', 'موريتانيا', 'الصومال', 'جيبوتي', 'جزر القمر'
  ];
  const templates = [
    ['DA', 'ألبان ومونة > قشطة وقيمر', 'قشطة بلدية طازجة', '500 غ', 6, 36, 20, 'متوفر', 20, 'قشطة كثيفة للحلويات والفطور', 'حليب كامل الدسم 4 لتر، نشا 20 غ', '1. غلي الحليب بهدوء وكشط القشطة.\n2. تبريدها عدة ساعات.', 'مبردة 3-5 أيام.'],
    ['DA', 'ألبان ومونة > أجبان', 'جبنة بيضاء بلدية محفوظة', '1 كغ', 6, 44, 26, 'متوفر', 25, 'تُحفظ بالمحلول الملحي', 'حليب 6 لتر، منفحة، ملح 60 غ', '1. تجبين الحليب.\n2. تصفية الخثرة.\n3. غمرها بالمحلول.', 'حتى 6 أشهر مبردة.'],
    ['DA', 'ألبان ومونة > لبنة', 'لبنة مكبسة بزيت الزيتون', '750 غ', 6, 40, 24, 'متوفر', 22, 'مصفاة ومكورة بالزيت', 'لبن راعي 3.5 كغ، زيت زيتون 250 مل', '1. تصفية اللبن 24-48 ساعة.\n2. تكويره وغمره بالزيت.', '6-9 أشهر في الزيت.'],
    ['DA', 'ألبان ومونة > جميد وكشك', 'كشك بلدي مطحون', '500 غ', 8, 29, 16, 'متوفر', 22, 'برغل مخمر باللبن للشوربات', 'برغل ناعم 500 غ، لبن 1.5 كغ', '1. تخمير البرغل باللبن.\n2. تجفيفه وطحنه.', 'حتى 12 شهراً.'],
    ['DA', 'ألبان ومونة > سمن وزبدة', 'سمن عربي حيواني صافي', '1 كغ', 10, 78, 50, 'متوفر', 16, 'مصفى على نار هادئة', 'زبدة بلدية 1.3 كغ، ملح خفيف', '1. إذابة الزبدة.\n2. إزالة الرغوة وتصفيتها.', 'حتى 18 شهراً.'],
    ['MN', 'مونة > مقدوس ومخللات', 'مكدوس ومخللات موسمية', '1 كغ', 6, 42, 24, 'موسمي', 25, 'مونة شتوية تقليدية', 'خضار بلدية، ثوم، فليفلة، زيت', '1. سلق أو تمليح.\n2. تعبئة وغمر بالزيت.', 'حتى 12 شهراً.'],
    ['MN', 'مونة > دبس ومربيات', 'دبس ومربى تقليدي', '750 غ', 8, 34, 18, 'متوفر', 30, 'محضر بدون مواد حافظة', 'ثمار موسمية، سكر أو عصير طبيعي', '1. عصر أو تنقيع.\n2. غلي وتكثيف وتعبئة.', 'حتى 18 شهراً.'],
    ['MN', 'مونة > بهارات وزعتر', 'خلطة بهارات وتوابل محلية', '500 غ', 10, 30, 16, 'متوفر', 35, 'محمصة ومطحونة طازجة', 'بذور وتوابل مجففة متنوعة', '1. تنظيف وتحميص خفيف.\n2. طحن وحفظ محكم.', 'حتى 12 شهراً.'],
    ['FD', 'أطباق رئيسية > أرز ومناسبات', 'طبق شعبي عائلي', 'قدر عائلي', 6, 98, 56, 'حسب الطلب', 12, 'يُقدم ساخناً للضيافة', 'لحم أو دجاج، حبوب/أرز، توابل', '1. تتبيل وسلق.\n2. طبخ وتقديم.', 'مبردة 2-3 أيام.'],
    ['SW', 'حلويات > شرقية ومونة', 'حلوى شرقية تقليدية', '1 كغ', 8, 68, 38, 'متوفر', 18, 'بالسمن والمكسرات أو القطر', 'سميد أو دقيق، سمن، مكسرات', '1. عجن وحشو.\n2. خبز أو قلي وتسقية.', 'حتى 3-4 أسابيع.'],
    ['BK', 'مخبوزات > تقليدية ومونة', 'مخبوزات تنور وصاج', '1 كغ', 6, 32, 16, 'حسب الطلب', 24, 'مناسبة للفطور والشاي', 'دقيق، ماء، ملح، دهن طبيعي', '1. عجن وتخمير.\n2. خبز على الصاج أو الفرن.', 'مجمدة حتى شهرين.'],
    ['DR', 'مشروبات > مركبات ومونة', 'مشروب ضيافة ومونة مركز', '1 لتر', 10, 34, 17, 'متوفر', 26, 'يُخفف أو يُغلى حسب النوع', 'أعشاب أو ثمار مجففة، سكر/عسل', '1. نقع أو تحميص.\n2. تصفية وتعبئة.', 'حتى 6-9 أشهر.']
  ];
  const rows = [];
  countries.forEach((country, cIdx) => {
    const code = String(cIdx + 1).padStart(2, '0');
    templates.forEach((t, tIdx) => {
      const id = `${t[0]}-${code}-${String(tIdx + 1).padStart(2, '0')}`;
      const name = `${t[2]} — ${country}`;
      rows.push([id, country, t[1], name, t[3], t[4], t[5], t[6], t[7], t[8], makeRichFoodSvg_(name, country, t[1]), t[9], t[10], t[11], t[12]]);
    });
  });
  return rows;
}

function seedExtraCore_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName('الأصناف');
  if (!sheet || sheet.getLastRow() <= 1) return resetAndSeedMenu();
  const existingIds = new Set(sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().map(r => String(r[0]).trim()));
  const extra = [
    ['SP-DA-01', 'السعودية', 'ألبان ومونة > أجبان', 'جبنة سائلة كريمية (برطمان)', '500 غ', 6, 22, 12, 'متوفر', 40, 'قوام ناعم قابل للدهن', 'حليب، زبدة، ملح', '1. مزج وطهي.\n2. تبريد.', 'مبردة 14 يوماً.'],
    ['SP-DA-02', 'مصر', 'ألبان ومونة > أجبان', 'جبن مثلثات مطبوخ', '24 قطعة', 6, 18, 10, 'متوفر', 50, 'للسندويشات والرحلات', 'جبن، زبدة، حليب مجفف', '1. فرم وطبخ.\n2. تشكيل.', 'مبردة.'],
    ['SP-MN-01', 'سوريا', 'مونة > دبس ومربيات', 'مربى مشمش بلدي قطع', '750 غ', 8, 28, 15, 'موسمي', 30, 'قطع مشمش طبيعية', 'مشمش، سكر، ليمون', '1. نقع وغلي.\n2. تعبئة.', '12 شهراً.'],
    ['SP-MN-02', 'لبنان', 'مونة > دبس ومربيات', 'مربى كرز أحمر كامل', '750 غ', 8, 36, 20, 'موسمي', 22, 'كرز كامل', 'كرز، سكر، ليمون', '1. غلي وتكثيف.\n2. تعبئة.', '12 شهراً.'],
    ['SP-MN-03', 'سوريا', 'مونة > دبس ومربيات', 'مربى تفاح بالقرفة والقرنفل', '750 غ', 8, 26, 14, 'متوفر', 28, 'نكهة دافئة', 'تفاح، سكر، قرفة، قرنفل', '1. طهي.\n2. تعبئة.', '12 شهراً.'],
    ['MD-KB-01', 'سوريا', 'أطباق رئيسية > كبة ومقالي', 'كبة مقلية محشوة لحم وصنوبر', '12 قطعة', 6, 78, 45, 'حسب الطلب', 20, 'مقرمشة ذهبية', 'برغل، لحم، صنوبر', '1. تشكيل.\n2. قلي.', 'مبردة 3 أيام.'],
    ['MD-SH-01', 'سوريا', 'أطباق رئيسية > شيشبرك وباشا وعساكره', 'شيشبرك (عساكره) باللبن والثوم', 'قدر عائلي', 6, 96, 55, 'حسب الطلب', 14, 'عجين محشو باللبن', 'عجين، لحم، لبن، ثوم', '1. خبز العجين.\n2. طبخ باللبن.', 'مبردة يومين.'],
    ['V5-YE-01', 'اليمن', 'أطباق رئيسية > أطباق إقليمية', 'السلتة اليمنية بالحلبة والمرق', 'مقلى عائلي', 4, 58, 30, 'حسب الطلب', 20, 'في المقلى الحجري', 'مرق، خضار، حلبة', '1. خفق الحلبة.\n2. سكبها ساخنة.', 'تُقدّم فوراً.'],
    ['V5-YE-02', 'اليمن', 'أطباق رئيسية > أطباق إقليمية', 'الفحسة اليمنية باللحم المفتت والحلبة', 'مقلى عائلي', 4, 72, 40, 'حسب الطلب', 18, 'لحم مفتت مع الحلبة', 'لحم، حوايج، حلبة', '1. تفتيت اللحم.\n2. تغطيته بالحلبة.', 'تُقدّم فوراً.']
  ];
  const rowsToAdd = extra.filter(r => !existingIds.has(String(r[0]).trim())).map(r => [r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], makeRichFoodSvg_(r[3], r[1], r[2]), r[10], r[11], r[12], r[13]]);
  if (rowsToAdd.length) sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAdd.length, rowsToAdd[0].length).setValues(rowsToAdd);
  return { ok: true, added: rowsToAdd.length, total: sheet.getLastRow() - 1 };
}

function resetAndSeedMenu() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  getSettingsSheet_();
  getLicensesSheet_();
  let itemsSheet = ss.getSheetByName('الأصناف') || ss.insertSheet('الأصناف');
  itemsSheet.clearContents();
  const headers = ['ID', 'الدولة', 'القسم', 'اسم الصنف', 'الوحدة/الوزن', 'حصة الأساس (أشخاص)', 'سعر الأساس (ر.س)', 'التكلفة (إدارة)', 'الموسم/الحالة', 'المخزون', 'رابط الصورة', 'وصف وملاحظات', 'المقادير', 'طريقة التحضير', 'مدة وشروط التخزين'];
  const rows = buildCatalogRows_();
  itemsSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100);
    itemsSheet.getRange(i + 2, 1, chunk.length, headers.length).setValues(chunk);
  }
  const extraRes = seedExtraCore_();
  let ordersSheet = ss.getSheetByName('الطلبات');
  if (!ordersSheet) {
    ordersSheet = ss.insertSheet('الطلبات');
    ordersSheet.appendRow(['رقم الطلب', 'التاريخ', 'الدولة', 'العملة', 'اسم العميل', 'الجوال', 'العنوان', 'تفاصيل الأصناف', 'الإجمالي', 'ملاحظات', 'الحالة']);
  }
  return { ok: true, count: rows.length + (extraRes.added || 0) };
}

function seedFromAdmin(pass) {
  if (!verifyAdmin(pass)) throw new Error('كلمة مرور الإدارة غير صحيحة');
  return resetAndSeedMenu();
}

function getItems(isAdmin) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('الأصناف');
  if (!sheet || sheet.getLastRow() <= 1) return [];
  const data = sheet.getDataRange().getValues();
  const items = [];
  for (let i = 1; i < data.length; i++) {
    const r = data[i];
    if (!r[0]) continue;
    const country = String(r[1] || 'عام'), category = String(r[2] || 'ألبان ومونة'), name = String(r[3] || '');
    items.push({
      id: String(r[0]), country, category, name, unit: String(r[4] || ''), servings: Number(r[5]) || 4,
      price: Number(r[6]) || 0, cost: isAdmin ? (Number(r[7]) || 0) : null, status: String(r[8] || 'متوفر'),
      stock: Number(r[9]) || 0, imageUrl: normalizeImageUrl_(r[10], name, country, category),
      notes: String(r[11] || ''), ingredients: String(r[12] || ''), recipe: String(r[13] || ''), storage: String(r[14] || '')
    });
  }
  return items;
}

function verifyAdmin(pass) { return String(pass) === ADMIN_PASS; }

function saveOrder(order) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('الطلبات');
  if (!sheet) throw new Error('ورقة الطلبات غير موجودة.');
  const orderId = 'ORD-' + Utilities.formatDate(new Date(), 'Asia/Riyadh', 'yyyyMMdd-HHmmss');
  const details = (order.items || []).map(it => `${it.name} × ${it.qty} = ${it.qty * it.unitPrice}`).join(' | ');
  sheet.appendRow([orderId, new Date(), order.country || 'السعودية', order.currency || 'ر.س', order.customerName, order.phone, order.address || '', details, order.total, order.notes || '', 'جديد']);
  return { ok: true, orderId };
}

function addOrUpdateItem(pass, item) {
  if (!verifyAdmin(pass)) throw new Error('كلمة مرور الإدارة غير صحيحة');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('الأصناف');
  const data = sheet.getDataRange().getValues();
  const imgUrl = normalizeImageUrl_(item.imageUrl, item.name, item.country, item.category);
  const rowVals = [item.country || 'عام', item.category, item.name, item.unit, Number(item.servings) || 4, Number(item.price) || 0, Number(item.cost || 0), item.status || 'متوفر', Number(item.stock || 0), imgUrl, item.notes || '', item.ingredients || '', item.recipe || '', item.storage || ''];
  if (item.id) {
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(item.id)) {
        sheet.getRange(i + 1, 2, 1, 14).setValues([rowVals]);
        return { ok: true, updated: true };
      }
    }
  }
  const newId = 'AR-' + String(data.length).padStart(2, '0') + Math.floor(Math.random() * 90 + 10);
  sheet.appendRow([newId, ...rowVals]);
  return { ok: true, id: newId };
}

function getOrders(pass) {
  if (!verifyAdmin(pass)) throw new Error('كلمة مرور الإدارة غير صحيحة');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('الطلبات');
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  const orders = [];
  for (let i = data.length - 1; i >= 1; i--) {
    const r = data[i];
    if (!r[0]) continue;
    orders.push({ orderId: String(r[0]), date: String(r[1] || ''), country: String(r[2] || ''), currency: String(r[3] || ''), customerName: String(r[4] || ''), phone: String(r[5] || ''), address: String(r[6] || ''), details: String(r[7] || ''), total: Number(r[8]) || 0, notes: String(r[9] || ''), status: String(r[10] || 'جديد') });
  }
  return orders;
}

function updateOrderStatus(pass, orderId, status) {
  if (!verifyAdmin(pass)) throw new Error('كلمة مرور الإدارة غير صحيحة');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('الطلبات');
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(orderId)) {
      sheet.getRange(i + 1, 11).setValue(status);
      return { ok: true };
    }
  }
  throw new Error('لم يتم العثور على الطلب');
}
