/* مَرفَق — الغلاف العام: التوجيه، الدليل العام (بحث/أقرب/طوارئ)، وربط واجهات الأدوار. */
(() => {
  'use strict';

  const ST = window.MARFAQStore;
  const SERVICE_FIELDS = [
    ['Emergency Department', 'قسم الطوارئ'], ['ICU', 'العناية المركزة'], ['Operating Rooms', 'غرف العمليات'],
    ['Anesthesia Services', 'خدمات التخدير'], ['Internal Medicine', 'الباطنية'], ['General Surgery', 'الجراحة العامة'],
    ['Obstetrics & Gynecology', 'النسائية والتوليد'], ['Pediatrics', 'الأطفال'], ['Cardiology', 'القلب'],
    ['Laboratory', 'المختبر'], ['Blood Transfusion/Blood Bank', 'نقل الدم / مصرف الدم'], ['Pharmacy', 'الصيدلية']
  ];

  const state = {
    db: null, route: 'home', userLatitude: null, userLongitude: null, locationStatus: 'unknown',
    search: '', filters: { governorate: '', city: '', type: '', emergency: '' },
    favorites: loadFavorites(), lastError: '', showDemo: loadShowDemo(), quick: '', limit: 12
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const icons = {
    home:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></svg>',
    search:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    location:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 21s7-6.1 7-12A7 7 0 0 0 5 9c0 5.9 7 12 7 12Z"/><circle cx="12" cy="9" r="2.2"/></svg>',
    emergency:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3v18M3 12h18"/></svg>',
    more:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
    arrow:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>',
    phone:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.7 19.7 0 0 1 3.1 5.2 2 2 0 0 1 5 3h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.8 2.8a2 2 0 0 1-.4 2.1L9.1 10.9a16 16 0 0 0 4 4l1.3-1.3a2 2 0 0 1 2.1-.4c.9.4 1.8.7 2.8.8A2 2 0 0 1 22 16.9Z"/></svg>',
    directions:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3 3 12l9 9 9-9-9-9Z"/><path d="M8.5 12h7"/><path d="m13 9 3 3-3 3"/></svg>',
    heart:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.8 8.8c0 5-8.8 10.2-8.8 10.2S3.2 13.8 3.2 8.8A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.8 2.8Z"/></svg>',
    check:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 4 4L19 6"/></svg>',
    close:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    share:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 13.5 6.6 4M15.3 6.5 8.7 10.5"/></svg>',
    info:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 8h.01"/></svg>',

    user: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    bell: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
    map: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="m9 4 6 2 6-2v14l-6 2-6-2-6 2V6l6-2Z"/><path d="M9 4v14M15 6v14"/></svg>'
  };

  /* ---------- أدوات ---------- */
  function loadFavorites() { try { return new Set(JSON.parse(localStorage.getItem('marfaq_favorites') || '[]')); } catch { return new Set(); } }
  function saveFavorites() { try { localStorage.setItem('marfaq_favorites', JSON.stringify([...state.favorites])); } catch { /* ignore */ } }
  function loadShowDemo() { try { return localStorage.getItem('marfaq_show_demo') === '1'; } catch { return false; } }
  function setShowDemo(v) { state.showDemo = v; try { localStorage.setItem('marfaq_show_demo', v ? '1' : '0'); } catch { /* ignore */ } }
  function escapeHtml(value = '') { return String(value).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c])); }
  const isValidCoordinate = (v) => typeof v === 'number' && Number.isFinite(v);
  function hasCoordinates(item) {
    return isValidCoordinate(item?.Latitude) && isValidCoordinate(item?.Longitude) && item.Latitude >= -90 && item.Latitude <= 90 && item.Longitude >= -180 && item.Longitude <= 180;
  }
  const toRadians = (n) => n * Math.PI / 180;
  function calculateDistance(lat1, lon1, lat2, lon2) {
    if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return null;
    const R = 6371, dLat = toRadians(lat2 - lat1), dLon = toRadians(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function itemDistance(item) {
    if (state.locationStatus !== 'granted' || !hasCoordinates(item)) return null;
    return calculateDistance(state.userLatitude, state.userLongitude, item.Latitude, item.Longitude);
  }
  function fmtDistance(d) { return d == null ? '' : d < 1 ? `${Math.max(0.1, Math.round(d * 10) / 10)} كم` : `${Math.round(d * 10) / 10} كم`; }
  const typeLabel = (type) => type || 'نوع غير محدد';
  const displayName = (h) => h['Hospital Name'] || h['Hospital Name (English)'] || `سجل بلا اسم في المصدر (${h['Hospital ID']})`;
  const displayEnglish = (h) => (h['Hospital Name'] && h['Hospital Name (English)'] && h['Hospital Name'] !== h['Hospital Name (English)']) ? h['Hospital Name (English)'] : '';
  const demoBadge = (h) => h && h['Is Demo'] ? '<span class="badge demo" title="سجل وهمي لأغراض العرض">بيانات تجريبية</span>' : '';
  const emergencyBadge = (h) => h['Emergency Department'] === 'YES' ? '<span class="badge emergency">طوارئ متوفرة حسب البيانات</span>' : '';
  const flagBadges = (h) => (h['Possible Duplicate Of'] ? '<span class="badge review" title="قد يكون مكررًا لسجل آخر">قد يكون مكررًا</span>' : '') + (h['Needs Review'] ? '<span class="badge review">يحتاج مراجعة</span>' : '');
  const verifiedBadge = (h) => h['Verification Status'] && !h['Is Demo'] ? `<span class="badge verified">${escapeHtml(h['Verification Status'])}</span>` : '';

  const visibleHospitals = () => state.db.hospitals.filter(h => !h['Duplicate Of'] && (state.showDemo || !h['Is Demo']));
  const realHospitals = () => state.db.hospitals.filter(h => !h['Is Demo'] && !h['Duplicate Of']);
  const demoCount = () => state.db.hospitals.filter(h => h['Is Demo']).length;

  /* ---------- تحميل البيانات ---------- */
  async function loadDatabase() {
    showLoading();
    try {
      const response = await fetch('./data/database.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data || !Array.isArray(data.hospitals) || !Array.isArray(data.facilities)) throw new Error('Invalid database shape');
      state.db = data; state.lastError = '';
      ST.setDb(data);
    } catch (err) {
      console.error('MARFAQ database load failed:', err);
      state.lastError = 'تعذر تحميل بيانات المستشفيات.'; state.db = null;
    }
    render();
  }
  function showLoading() {
    document.getElementById('app').innerHTML = `<header class="topbar"><div class="topbar-inner"><div class="brand"><img class="brand-logo" src="./assets/brand/marfaq-logo-horizontal.svg" alt="مَرفَق MARFAQ"></div></div></header>
      <main class="container"><section class="hero"><div class="skeleton" style="height:14px;width:120px"></div><div class="skeleton" style="height:56px;width:72%;margin-top:16px"></div><div class="skeleton" style="height:18px;width:86%;margin-top:14px"></div></section></main>`;
  }

  /* ---------- التوجيه ---------- */
  function routeFromHash() {
    const raw = (location.hash || '#home').replace(/^#/, '');
    if (raw.startsWith('hospital/')) return { name: 'hospital', id: decodeURIComponent(raw.slice(9)) };
    if (raw.startsWith('app/')) return { name: 'app', page: raw.slice(4) };
    const allowed = ['home', 'search', 'nearest', 'map', 'emergency', 'more', 'favorites', 'login'];
    return { name: allowed.includes(raw) ? raw : 'home' };
  }
  function navigate(route) { location.hash = route.startsWith('#') ? route : `#${route}`; }
  window.addEventListener('hashchange', () => { window.scrollTo(0, 0); render(); });

  function render() {
    const app = document.getElementById('app');
    const r = routeFromHash(); state.route = r.name;
    if (!state.db) {
      app.innerHTML = layout(`<div class="error-card"><strong>${escapeHtml(state.lastError || 'تعذر تحميل بيانات مَرفَق.')}</strong><div>افتح المشروع عبر خادم محلي أو GitHub Pages بدل فتحه مباشرة من <code>file://</code>.</div><button class="btn btn-primary" id="retryData">إعادة المحاولة</button></div>`, 'home');
      $('#retryData')?.addEventListener('click', loadDatabase); return;
    }
    const user = ST.user();
    if (r.name === 'app' && !user) { location.hash = '#login'; return; }
    if (r.name === 'login' && user) { location.hash = '#app/home'; return; }
    let content = '';
    if (r.name === 'home') content = homePage();
    else if (r.name === 'search') content = searchPage();
    else if (r.name === 'nearest') content = nearestPage();
    else if (r.name === 'map') content = window.MARFAQMap.page();
    else if (r.name === 'emergency') content = emergencyPage();
    else if (r.name === 'favorites') content = favoritesPage();
    else if (r.name === 'more') content = morePage();
    else if (r.name === 'hospital') content = hospitalPage(r.id);
    else if (r.name === 'login') content = window.MARFAQApp.loginPage();
    else if (r.name === 'app') content = window.MARFAQApp.page(r.page);
    const keepModal = document.getElementById('modalRoot')?.innerHTML || '';
    const keepToast = document.getElementById('toastRoot')?.innerHTML || '';
    app.innerHTML = layout(content, r.name === 'app' ? 'app/' + r.page : r.name);
    if (keepModal) { const mr = document.getElementById('modalRoot'); if (mr) { mr.innerHTML = keepModal; rebindModal(); } }
    if (keepToast) { const tr = document.getElementById('toastRoot'); if (tr) tr.innerHTML = keepToast; }
    bindEvents();
    window.MARFAQMap.mount(r.name === 'map');
    window.MARFAQApp.mount(r.name, r.page);
  }

  function layout(content, active) {
    const App = window.MARFAQApp;
    const nav = App.navItems(active);
    return `
      <a class="skip-link" href="#main">تخطَّ إلى المحتوى</a>
      <header class="topbar"><div class="topbar-inner">
        <button class="brand" data-route="home" aria-label="مَرفَق — العودة إلى الصفحة الرئيسية"><img class="brand-logo" src="./assets/brand/marfaq-logo-horizontal.svg" alt="مَرفَق MARFAQ"></button>
        <nav class="desktop-nav" aria-label="التنقل الرئيسي">${nav.desktop.map(([id, l]) => `<button class="${active === id ? 'active' : ''}" data-route="${id}">${l}</button>`).join('')}</nav>
        <div class="top-actions">
          <button class="icon-btn" data-route="search" aria-label="البحث">${icons.search}</button>
          ${App.accountChip()}
        </div>
      </div></header>
      <main class="container" id="main" tabindex="-1">${content}</main>
      <footer class="footer">
        <div class="foot-alert">
          <span class="foot-alert-icon">${icons.emergency}</span>
          <div><strong>في حالة طارئة حقيقية، لا تنتظر هذا الموقع.</strong>
          <span>اتصل بجهات الطوارئ الرسمية مباشرة. مَرفَق أداة مساعدة للبحث والتنسيق، ولا يضمن توفّر سرير أو خدمة.</span></div>
        </div>
        <div class="footer-grid">
          <div class="foot-brand">
            <img class="foot-logo" src="./assets/brand/marfaq-logo-horizontal-inverse.svg" alt="مَرفَق MARFAQ">
            <p>منصة عراقية واحدة تجمع دليل المنشآت الصحية، وتنسيق الإسعاف، وشبكة مصارف الدم. النطاق الحالي: بغداد.</p>
            <div class="foot-badges"><span class="fb">نموذج أولي</span><span class="fb">v0.7</span><span class="fb">مفتوح للتجربة</span></div>
          </div>
          <div class="foot-col"><h4>الخدمات</h4>
            <a href="#search">دليل المستشفيات</a><a href="#nearest">الأقرب إليك</a><a href="#map">الخريطة الحية</a><a href="#emergency">مستشفيات الطوارئ</a><a href="#favorites">المفضلة</a></div>
          <div class="foot-col"><h4>الحساب</h4>
            <a href="#login">تسجيل الدخول</a><a href="#app/ambulance">طلب إسعاف</a><a href="#app/blood">طلب دم</a><a href="#more">عن المنصة</a></div>
          <div class="foot-col foot-data"><h4>عن البيانات</h4>
            <p>${escapeHtml(state.db?.meta?.dataStatusArabic || '')}</p>
            <p>السجلات التجريبية موسومة دائمًا بكلمة «تجريبي». الحقول غير المسجّلة في المصدر تبقى «غير محدد» ولا تُخمَّن.</p>
            <div class="foot-stats"><span><b>${realHospitals().length}</b> سجل حقيقي</span><span><b>${demoCount()}</b> تجريبي</span></div>
          </div>
        </div>
        <div class="foot-bottom">
          <span>© 2026 مَرفَق — مشروع تعليمي غير ربحي. ليس جهة حكومية ولا تابعًا لوزارة الصحة.</span>
          <span>الخرائط: OpenStreetMap · المسارات: OSRM</span>
        </div>
      </footer>
      <nav class="bottom-nav" aria-label="التنقل السفلي">${nav.bottom.map(([id, label, icon]) => `<button class="nav-item ${active === id ? 'active' : ''}" data-route="${id}" aria-label="${label}">${icons[icon] || icons.home}<span>${label}</span></button>`).join('')}</nav>
      <div id="modalRoot"></div><div id="toastRoot" aria-live="polite"></div>`;
  }

  /* ---------- الصفحة الرئيسية ---------- */
  function homePage() {
    const App = window.MARFAQApp, s = ST.get();
    const hospitals = sortedHospitals(visibleHospitals()).slice(0, 6);
    const hasLocation = state.locationStatus === 'granted';
    const activeInc = s.incidents.filter(ST.isActive).length;
    return `
      <section class="page">
        <section class="hero hero-v2">
          <div class="hero-copy">
            <div class="eyebrow">${icons.emergency} منصة صحية موحّدة للعراق</div>
            <h1>الرعاية الصحية الطارئة، <span class="grad">في مكان واحد.</span></h1>
            <p>ابحث عن المستشفى المناسب، اطلب إسعافًا وتتبّعه لحظة بلحظة، وأدر طلبات الدم بين المريض والمستشفى والمصرف — كل ذلك مترابط بحسابات الأدوار.</p>
            <div class="hero-actions">
              <button class="btn btn-primary btn-lg" data-route="login">جرّب المنصة بحساب تجريبي</button>
              <button class="btn btn-secondary btn-lg" data-route="map">${icons.map} الخريطة الحية</button>
              <button class="btn btn-ghost btn-lg" data-route="search">${icons.search} دليل المستشفيات</button>
            </div>
            <div class="status-strip"><span class="pill"><span class="pill-dot ${hasLocation ? 'good' : ''}"></span>${hasLocation ? 'تم تحديد موقعك' : 'الموقع غير محدد'}</span><span class="pill">${icons.info} الدليل: بيانات مجمّعة غير موثقة · المحاكاة: بيانات تجريبية</span></div>
          </div>
          <div class="hero-art" aria-hidden="true">
            <div class="hero-card hc-1"><span class="dot busy"></span><div><b>وحدة الكرخ</b><small>في الطريق · 6 دقائق</small></div></div>
            <div class="hero-card hc-2"><div class="mini-blood">O−</div><div><b>طلب دم</b><small>تمت الموافقة</small></div></div>
            <div class="hero-card hc-3"><div class="mini-h">H</div><div><b>مستشفى الأمل</b><small>12 سرير طوارئ</small></div></div>
            <svg class="pulse" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 70h110l22-42 34 80 26-60 20 22h188" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </div>
        </section>

        <section class="stats-row">
          <div class="stat-tile"><strong>${realHospitals().length}</strong><span>سجل مستشفى حقيقي (غير موثق)</span></div>
          <div class="stat-tile"><strong>${demoCount()}</strong><span>مستشفى تجريبي للمحاكاة</span></div>
          <div class="stat-tile"><strong>${s.units.length}</strong><span>وحدات إسعاف تجريبية</span></div>
          <div class="stat-tile"><strong>${activeInc}</strong><span>حالات نشطة الآن</span></div>
        </section>

        <section class="section"><div class="section-head"><div><h2>كل دور له واجهته</h2><p>سجّل الدخول بحساب تجريبي بنقرة واحدة وشاهد كيف تترابط الأدوار.</p></div></div>
          <div class="role-grid">${App.roleCards()}</div></section>

        <section class="section"><div class="section-head"><div><h2>كيف تعمل المنصة</h2></div></div>
          <div class="steps">
            <div class="step"><span>1</span><b>المريض يطلب</b><p>إسعاف بموقعه الدقيق أو دم من أقرب مصرف.</p></div>
            <div class="step"><span>2</span><b>المسعف يستجيب</b><p>يقبل البلاغ، ويصل، وينقل المريض إلى أقرب مستشفى طوارئ بسعة.</p></div>
            <div class="step"><span>3</span><b>المستشفى يستعد</b><p>يرى الحالة القادمة ووقت الوصول ويحدّث سعته وخدماته.</p></div>
            <div class="step"><span>4</span><b>المصرف يوفّر</b><p>يراجع الطلبات ويحجز الوحدات أو يطلق نداء للمتبرعين.</p></div>
          </div></section>

        <section class="section"><div class="section-head"><div><h2>${hasLocation ? 'الأقرب إليك' : 'دليل المستشفيات'}</h2><p>${hasLocation ? 'مرتبة حسب المسافة بخط مستقيم.' : 'سجلات حقيقية من ملف الجمع. الخدمات والإحداثيات لم تُوثّق بعد.'}</p></div><button class="link" data-route="search">عرض الكل ${icons.arrow}</button></div>
          ${hospitals.length ? `<div class="dir-list">${hospitals.map((h, i) => dirCard(h, hasLocation ? i + 1 : 0)).join('')}</div>` : emptyState('لا توجد سجلات لعرضها.', null, null)}</section>

        <section class="section"><div class="notice"><strong>تنبيه:</strong> ${escapeHtml(state.db.meta.disclaimer || '')}</div></section>
      </section>`;
  }

  /* ---------- البحث والأقرب والطوارئ ---------- */
  function demoToggle() {
    return `<label class="check demo-toggle"><input type="checkbox" id="demoToggle" ${state.showDemo ? 'checked' : ''}> إظهار السجلات التجريبية (${demoCount()})</label>`;
  }
  function searchPage() {
    const list = visibleHospitals();
    const govs = [...new Set(list.map(h => h.Governorate).filter(Boolean))].sort();
    const cities = [...new Set(list.map(h => h.City).filter(Boolean))].sort();
    const types = [...new Set(list.map(h => h.Type).filter(Boolean))].sort();
    const results = sortedHospitals(applyFilters(list));
    const shown = results.slice(0, state.limit);
    const hasLoc = state.locationStatus === 'granted';
    const count = (fn) => list.filter(fn).length;
    const CHIPS = [
      ['', 'الكل', list.length],
      ['er', 'طوارئ 24 ساعة', count(h => h['Emergency Department'] === 'YES')],
      ['gov', 'حكومي', count(h => h.Type === 'حكومي')],
      ['prv', 'أهلي / خاص', count(h => h.Type === 'أهلي/خاص')],
      ['phone', 'له رقم هاتف', count(h => !!h.Phone)]
    ];
    const activeFilters = [state.filters.governorate, state.filters.city, state.filters.type, state.filters.emergency].filter(Boolean).length;
    return `<section class="page dir-page">

      <div class="dir-hero">
        <div class="dir-hero-top">
          <div><h1>أي مستشفى تحتاج الآن؟</h1><p>اكتب اسم المستشفى أو منطقتك، أو اختر من الأزرار.</p></div>
          <button class="btn ${hasLoc ? 'btn-secondary' : 'btn-primary'}" id="searchLocation">${icons.location} ${hasLoc ? 'تحديث موقعي' : 'رتّب حسب الأقرب لي'}</button>
        </div>
        <div class="search-shell big"><span class="si">${icons.search}</span>
          <input id="searchInput" type="search" aria-label="ابحث عن مستشفى أو منطقة" placeholder="اسم المستشفى أو المنطقة…" value="${escapeHtml(state.search)}">
          ${state.search ? '<button class="btn btn-secondary" id="clearSearch">مسح</button>' : ''}
        </div>
        <div class="chips-row" role="group" aria-label="تصفية سريعة">
          ${CHIPS.map(([k, l, n]) => `<button class="chip ${state.quick === k ? 'active' : ''}${n ? '' : ' chip-off'}" ${n ? '' : 'disabled title="لا توجد بيانات موثقة لهذا الفلتر بعد"'} data-quick="${k}">${l} <b>${n}</b></button>`).join('')}
        </div>
      </div>

      <details class="adv" ${activeFilters ? 'open' : ''}>
        <summary>فلاتر متقدمة${activeFilters ? ` <span class="adv-n">${activeFilters}</span>` : ''}</summary>
        <div class="filters">
          <div class="field"><label for="govFilter">المحافظة</label><select id="govFilter"><option value="">كل المحافظات</option>${govs.map(v => `<option ${state.filters.governorate === v ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}</select></div>
          <div class="field"><label for="cityFilter">المدينة</label><select id="cityFilter"><option value="">كل المدن</option>${cities.map(v => `<option ${state.filters.city === v ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}</select></div>
          <div class="field"><label for="typeFilter">النوع</label><select id="typeFilter"><option value="">كل الأنواع</option>${types.map(v => `<option ${state.filters.type === v ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}</select></div>
          <div class="field"><label for="emergencyFilter">الطوارئ</label><select id="emergencyFilter"><option value="">كل الحالات</option><option value="YES" ${state.filters.emergency === 'YES' ? 'selected' : ''}>يوجد طوارئ</option><option value="NO" ${state.filters.emergency === 'NO' ? 'selected' : ''}>لا يوجد</option><option value="UNKNOWN" ${state.filters.emergency === 'UNKNOWN' ? 'selected' : ''}>غير محدد</option></select></div>
        </div>
        <div class="adv-foot">${demoToggle()}<button class="link" id="clearFilters">مسح كل الفلاتر</button></div>
      </details>

      <div class="dir-count">
        <strong>${results.length}</strong> مستشفى${hasLoc ? ' · مرتبة من الأقرب إليك' : ''}
        ${!hasLoc ? '<span class="dir-hint">فعّل موقعك ليرتّبها حسب القرب</span>' : ''}
      </div>

      ${results.length ? `<div class="dir-list">${shown.map((h, i) => dirCard(h, hasLoc ? i + 1 : 0)).join('')}</div>
        ${results.length > shown.length ? `<button class="btn btn-secondary btn-lg more-btn" id="showMore">عرض ${Math.min(12, results.length - shown.length)} مستشفى إضافية (بقي ${results.length - shown.length})</button>` : ''}`
        : `<div class="empty">
            <strong>${state.quick === 'er' ? 'لا توجد بيانات طوارئ موثقة في السجلات الحقيقية بعد.' : 'لم نجد مستشفى مطابقًا. جرّب كلمة أقصر أو امسح الفلاتر.'}</strong>
            ${state.quick === 'er' ? '<p class="source-note">حقل الطوارئ غير مسجّل في ملف الجمع لأي مستشفى حقيقي. فعّل «إظهار السجلات التجريبية» من الفلاتر المتقدمة لتجربة هذه الميزة.</p>' : ''}
            <button class="btn btn-secondary" id="clearFilters">مسح الكل</button></div>`}
    </section>`;
  }

  // بطاقة الدليل — ما يحتاجه مريض مستعجل فقط: الاسم، أين، هل فيه طوارئ، وزرّان
  function dirCard(h, rank) {
    const id = h['Hospital ID'], fav = state.favorites.has(id), d = itemDistance(h);
    const phone = h.Phone ? h.Phone.split(',')[0].trim() : '';
    const er = h['Emergency Department'] === 'YES';
    const where = [h.Area, h.City].filter(Boolean).join(' — ');
    return `<article class="dir-card${er ? ' has-er' : ''}">
      <div class="dir-main">
        <div class="dir-id">
          ${rank ? `<span class="dir-rank">${rank}</span>` : ''}
          <div class="dir-txt">
            <h3>${escapeHtml(displayName(h))}</h3>
            <div class="dir-sub">${icons.location}<span>${escapeHtml(where || 'المنطقة غير مسجّلة')}</span>${d != null ? `<span class="dir-dist">${fmtDistance(d)}</span>` : ''}</div>
          </div>
        </div>
        <div class="dir-tags">
          ${er ? '<span class="tag er">طوارئ</span>' : ''}
          <span class="tag">${escapeHtml(typeLabel(h.Type))}</span>
          ${h['Is Demo'] ? '<span class="tag demo">تجريبي</span>' : ''}
          ${h['Possible Duplicate Of'] ? '<span class="tag warn">قد يكون مكررًا</span>' : ''}
          ${h['Needs Review'] ? '<span class="tag warn">يحتاج مراجعة</span>' : ''}
        </div>
      </div>
      <div class="dir-acts">
        ${phone ? `<a class="btn btn-primary" href="tel:${escapeHtml(phone.replace(/[^0-9+]/g, ''))}">${icons.phone} اتصال</a>` : ''}
        <button class="btn ${phone ? 'btn-secondary' : 'btn-primary'}" data-directions="${escapeHtml(id)}">${icons.directions} الطريق</button>
        <button class="btn btn-ghost" data-route="hospital/${escapeHtml(id)}">التفاصيل</button>
        <button class="fav-btn ${fav ? 'active' : ''}" data-favorite="${escapeHtml(id)}" aria-label="${fav ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}">${icons.heart}</button>
      </div>
    </article>`;
  }

  function nearestPage() {
    const valid = visibleHospitals().filter(hasCoordinates);
    const head = `<div class="page-head"><div><h1>الأقرب إليك</h1><div class="source-note">المسافة تقريبية بخط مستقيم وليست مسافة قيادة.</div></div>${demoToggle()}</div>`;
    if (state.locationStatus !== 'granted') return `<section class="page">${head}<div class="location-card"><div class="location-copy"><div class="location-icon">${icons.location}</div><div><strong>فعّل الموقع</strong><span>لحساب المسافة إلى المستشفيات التي لها إحداثيات.</span></div></div><button class="btn btn-primary" id="nearestLocation">تحديد موقعي</button></div><section class="section">${emptyState(valid.length ? 'فعّل موقعك لعرض الأقرب.' : 'لا توجد سجلات بإحداثيات في الدليل الحقيقي بعد. فعّل «إظهار السجلات التجريبية» لتجربة الميزة.', null, null)}</section></section>`;
    const nearby = visibleHospitals().filter(h => itemDistance(h) != null).sort((a, b) => itemDistance(a) - itemDistance(b));
    return `<section class="page">${head}<div class="section-head"><div></div><button class="btn btn-secondary" id="nearestLocation">تحديث الموقع</button></div>${nearby.length ? `<div class="dir-list">${nearby.map((h, i) => dirCard(h, i + 1)).join('')}</div>` : emptyState('لا توجد مستشفيات بإحداثيات لحساب المسافة.', null, null)}</section>`;
  }
  function emergencyPage() {
    const u = ST.user();
    let er = visibleHospitals().filter(h => h['Emergency Department'] === 'YES');
    if (state.locationStatus === 'granted') er = er.filter(h => itemDistance(h) != null).sort((a, b) => itemDistance(a) - itemDistance(b));
    return `<section class="page"><div class="emergency-shell"><div class="eyebrow" style="color:var(--red)">${icons.emergency} الطوارئ</div><h2>الوصول السريع للطوارئ</h2><p>${escapeHtml(state.db.meta.emergencyDisclaimer || '')}</p>
      <p class="warn-line">في الحالات الحقيقية اتصل بجهات الطوارئ الرسمية؛ هذا النموذج لا يضمن توفر السعة.</p>
      ${u && u.role === 'patient' ? '<a class="btn btn-danger" href="#app/ambulance">طلب إسعاف (محاكاة)</a>' : ''}</div>
      <section class="section"><div class="section-head"><div><h2>مستشفيات بقسم طوارئ</h2><p>حسب الحقول المسجلة YES في قاعدة البيانات.</p></div><div class="row-gap">${demoToggle()}<button class="btn btn-secondary" id="emergencyLocation">${icons.location} ${state.locationStatus === 'granted' ? 'تحديث الموقع' : 'تحديد موقعي'}</button></div></div>
      ${er.length ? `<div class="dir-list">${er.map((h, i) => dirCard(h, i + 1)).join('')}</div>` : emptyState('لا توجد بيانات طوارئ موثقة في السجلات الحقيقية بعد. فعّل «إظهار السجلات التجريبية» لتجربة القائمة.', 'فتح الدليل', 'search')}</section></section>`;
  }
  function favoritesPage() {
    const fav = state.db.hospitals.filter(h => state.favorites.has(h['Hospital ID']));
    return `<section class="page"><div class="page-head"><div><h1>المفضلة</h1><div class="source-note">محفوظة على هذا الجهاز فقط.</div></div><button class="btn btn-secondary" data-route="search">إضافة مستشفى</button></div>${fav.length ? `<div class="dir-list">${sortedHospitals(fav).map(h => dirCard(h, 0)).join('')}</div>` : emptyState('لم تضف أي مستشفى إلى المفضلة بعد.', 'الانتقال إلى البحث', 'search')}</section>`;
  }
  function morePage() {
    const u = ST.user();
    return `<section class="page"><div class="page-head"><div><h1>المزيد</h1><div class="source-note">معلومات المنتج والثقة والبيانات.</div></div></div><div class="more-grid">
      <article class="panel more-card"><h3>عن مَرفَق</h3><p>منصة تجمع دليل المستشفيات مع تنسيق الإسعاف ومصارف الدم، بخمس واجهات مترابطة: المريض، المسعف، إدارة المستشفى، مصرف الدم، والباحث.</p><div class="notice">نموذج أولي: لا يوجد خادم، والمحاكاة تعمل داخل متصفحك.</div></article>
      <article class="panel more-card"><h3>الثقة والتحقق</h3><p>سجلات الدليل الحقيقية مأخوذة من ملف الجمع ولم تُوثّق. الحقول غير المذكورة في المصدر تظل «غير محدد» ولا تُخمَّن. السجلات التجريبية موسومة دائمًا.</p></article>
      <article class="panel more-card"><h3>الحساب</h3>${u ? `<p>مسجّل كـ <strong>${escapeHtml(u.name)}</strong> (${escapeHtml(u.title)}).</p><button class="btn btn-secondary" data-act="logout">تسجيل الخروج</button>` : '<p>جرّب الأدوار بحسابات تجريبية.</p><button class="btn btn-primary" data-route="login">تسجيل الدخول</button>'}</article>
      <article class="panel more-card"><h3>المفضلة</h3><p>احفظ المستشفيات محليًا دون حساب.</p><button class="btn btn-secondary" data-route="favorites">فتح المفضلة</button></article>
    </div><section class="section"><div class="panel"><h3>بيانات الملف الحالي</h3><p class="source-note">${escapeHtml(state.db.meta.sourceNote || '')}</p><p class="source-note">${escapeHtml(state.db.meta.normalisation || '')}</p>
      <div class="data-summary"><div class="summary-box"><strong>${realHospitals().length}</strong><span>مستشفى حقيقي</span></div><div class="summary-box"><strong>${demoCount()}</strong><span>مستشفى تجريبي</span></div><div class="summary-box"><strong>${state.db.facilities.length}</strong><span>مرفق (تجريبي)</span></div><div class="summary-box"><strong>${state.db.hospitals.filter(h => h['Duplicate Of']).length}</strong><span>مكرر مُخفى</span></div></div>
      <div style="margin-top:14px">${demoToggle()}</div></div></section></section>`;
  }

  /* ---------- مستشفى ---------- */
  function hospitalPage(id) {
    const h = state.db.hospitals.find(x => x['Hospital ID'] === id);
    if (!h) return `<section class="page">${emptyState('لم يتم العثور على سجل المستشفى.', 'العودة إلى البحث', 'search')}</section>`;
    const u = ST.user();
    const related = state.db.facilities.filter(f => f['Parent Hospital ID'] === id || (hasCoordinates(f) && hasCoordinates(h) && calculateDistance(f.Latitude, f.Longitude, h.Latitude, h.Longitude) < 3));
    const yes = SERVICE_FIELDS.filter(([k]) => h[k] === 'YES').length, unk = SERVICE_FIELDS.filter(([k]) => !h[k]).length;
    const cap = h['Is Demo'] ? ST.hosp(id) : null;
    const mine = u && u.role === 'hospital' && u.hospitalId === id;
    const phone = h.Phone ? h.Phone.split(',')[0].trim() : '';
    return `<section class="page"><div class="back-row"><button class="btn btn-secondary" data-back>${icons.arrow} رجوع</button><button class="fav-btn ${state.favorites.has(id) ? 'active' : ''}" data-favorite="${escapeHtml(id)}" aria-label="المفضلة">${icons.heart}</button></div>
      <section class="panel"><div class="profile-hero"><div><h1 class="profile-title">${escapeHtml(displayName(h))}</h1>${displayEnglish(h) ? `<div class="profile-en" dir="ltr">${escapeHtml(displayEnglish(h))}</div>` : ''}<div class="badge-row"><span class="badge">${escapeHtml(typeLabel(h.Type))}</span><span class="badge">${escapeHtml(h.Governorate || '')}</span>${emergencyBadge(h)}${demoBadge(h)}${verifiedBadge(h)}${flagBadges(h)}</div></div>
        <div class="profile-actions"><button class="btn btn-primary" data-directions="${escapeHtml(id)}">${icons.directions} الاتجاهات</button><button class="btn btn-secondary" data-share="${escapeHtml(id)}">${icons.share} مشاركة</button>${phone ? `<a class="btn btn-secondary" href="tel:${escapeHtml(phone.replace(/[^0-9+]/g, ''))}">${icons.phone} اتصال</a>` : ''}${mine ? '<a class="btn btn-secondary" href="#app/services">إدارة هذا المستشفى</a>' : ''}</div></div>
        <div class="meta-list">${profileMeta('المنطقة', h.Area)}${profileMeta('العنوان', h.Address)}${profileMeta('الهاتف', phone)}${profileMeta('آخر تحديث', h['Last Updated'])}${hasCoordinates(h) ? profileMeta('الموقع', `${h.Latitude.toFixed(4)}, ${h.Longitude.toFixed(4)}`) : ''}${itemDistance(h) != null ? profileMeta('المسافة', fmtDistance(itemDistance(h))) : ''}</div></section>
      ${cap ? `<section class="section"><div class="panel"><div class="section-head"><h3>السعة الحالية <span class="badge demo">محاكاة</span></h3></div><div class="cap-grid"><div class="cap"><b>${cap.erFree}</b><span>سرير طوارئ شاغر من ${cap.erTotal}</span></div><div class="cap"><b>${cap.icuFree}</b><span>عناية مركزة شاغرة من ${cap.icuTotal}</span></div><div class="cap"><b>${cap.admitted}</b><span>مرضى استُقبلوا عبر الإسعاف</span></div></div>${cap.divert ? '<div class="notice warn">المستشفى في وضع «تحويل الحالات».</div>' : ''}</div></section>` : ''}
      <section class="section"><div class="panel"><div class="section-head"><h3>الأقسام والخدمات</h3><span class="source-note">${yes} متوفرة · ${unk} غير محددة</span></div>
        ${unk === SERVICE_FIELDS.length ? `<div class="notice">لم تُسجَّل بيانات الخدمات لهذا المستشفى في المصدر. ${mine ? '' : 'إدارة المستشفى تستطيع تحديثها بعد تسجيل الدخول.'}</div>` : ''}
        <div class="service-grid">${SERVICE_FIELDS.map(([k, l]) => serviceItem(h, k, l)).join('')}</div></div></section>
      ${related.length ? `<section class="section"><div class="panel"><div class="section-head"><h3>مرافق مرتبطة</h3></div><div class="facility-list">${related.map(facilityCard).join('')}</div></div></section>` : ''}
      <section class="section"><div class="panel"><h3>هل هناك خطأ في هذه المعلومات؟</h3><p class="source-note">يُرسل بلاغك إلى الباحثين وإدارة المستشفى (داخل المحاكاة).</p><button class="btn btn-secondary" data-report="${escapeHtml(id)}">الإبلاغ عن هذا السجل</button></div></section>
    </section>`;
  }
  const profileMeta = (label, value) => value ? `<div class="meta-line"><strong>${escapeHtml(label)}</strong><span>${escapeHtml(value)}</span></div>` : '';
  function serviceItem(h, key, label) {
    const v = h[key] || '';
    return `<div class="service ${v === 'YES' ? 'yes' : v === 'NO' ? 'no' : 'unknown'}"><strong>${escapeHtml(label)}</strong><span class="service-state">${v === 'YES' ? 'نعم' : v === 'NO' ? 'لا' : 'غير محدد'}</span></div>`;
  }
  const facilityCard = (f) => `<div class="facility-card"><div><strong>${escapeHtml(f['Facility Name'] || 'مرفق')}</strong> ${demoBadge(f)}<div class="small">${escapeHtml(f.Type || '')} · ${escapeHtml(f.Area || '')}</div></div>${hasCoordinates(f) ? `<button class="btn btn-secondary" data-facility-directions="${escapeHtml(f['Facility ID'])}">${icons.directions} الاتجاهات</button>` : ''}</div>`;
  const emptyState = (title, action, id) => { const routes = ['home', 'search', 'nearest', 'emergency', 'more', 'favorites']; const attr = id ? (routes.includes(id) ? `data-route="${escapeHtml(id)}"` : `id="${escapeHtml(id)}"`) : ''; return `<div class="empty"><strong>${escapeHtml(title)}</strong>${action ? `<button class="btn btn-secondary" ${attr}>${escapeHtml(action)}</button>` : ''}</div>`; };

  function sortedHospitals(list) {
    const copy = [...list];
    if (state.locationStatus !== 'granted') return copy;
    return copy.sort((a, b) => { const da = itemDistance(a), db = itemDistance(b); if (da == null && db == null) return 0; if (da == null) return 1; if (db == null) return -1; return da - db; });
  }
  function applyFilters(list) {
    const q = state.search.trim().toLowerCase();
    const qk = state.quick;
    return list.filter(h => {
      if (qk === 'er' && h['Emergency Department'] !== 'YES') return false;
      if (qk === 'gov' && h.Type !== 'حكومي') return false;
      if (qk === 'prv' && h.Type !== 'أهلي/خاص') return false;
      if (qk === 'phone' && !h.Phone) return false;
      const hay = [h['Hospital Name'], h['Hospital Name (English)'], h.Area, h.City, h.Governorate, h.Type].filter(Boolean).join(' ').toLowerCase();
      const e = state.filters.emergency;
      return (!q || hay.includes(q)) && (!state.filters.governorate || h.Governorate === state.filters.governorate) && (!state.filters.city || h.City === state.filters.city) && (!state.filters.type || h.Type === state.filters.type)
        && (!e || (e === 'UNKNOWN' ? !['YES', 'NO'].includes(h['Emergency Department']) : h['Emergency Department'] === e));
    });
  }

  /* ---------- الأحداث ---------- */
  function bindEvents() {
    $$('[data-route]').forEach(el => el.addEventListener('click', () => navigate(el.dataset.route)));
    $$('[data-favorite]').forEach(el => el.addEventListener('click', () => toggleFavorite(el.dataset.favorite)));
    $$('[data-directions]').forEach(el => el.addEventListener('click', () => openDirections(el.dataset.directions)));
    $$('[data-share]').forEach(el => el.addEventListener('click', () => shareHospital(el.dataset.share)));
    $$('[data-report]').forEach(el => el.addEventListener('click', () => reportHospital(el.dataset.report)));
    $$('[data-facility-directions]').forEach(el => el.addEventListener('click', () => openFacilityDirections(el.dataset.facilityDirections)));
    $('[data-back]')?.addEventListener('click', () => history.back());
    ['searchLocation', 'nearestLocation', 'emergencyLocation'].forEach(id => $('#' + id)?.addEventListener('click', requestLocation));
    $('#clearSearch')?.addEventListener('click', () => { state.search = ''; state.limit = 12; render(); });
    $('#showMore')?.addEventListener('click', () => { state.limit += 12; render(); });
    $$('[data-quick]').forEach(el => el.addEventListener('click', () => { state.quick = el.dataset.quick; state.limit = 12; render(); }));
    $('#clearFilters')?.addEventListener('click', () => { state.search = ''; state.quick = ''; state.limit = 12; state.filters = { governorate: '', city: '', type: '', emergency: '' }; render(); });
    $('#searchInput')?.addEventListener('input', e => { state.search = e.target.value; state.limit = 12; const pos = e.target.selectionStart; render(); const i = $('#searchInput'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } });
    $('#govFilter')?.addEventListener('change', e => { state.filters.governorate = e.target.value; render(); });
    $('#cityFilter')?.addEventListener('change', e => { state.filters.city = e.target.value; render(); });
    $('#typeFilter')?.addEventListener('change', e => { state.filters.type = e.target.value; render(); });
    $('#emergencyFilter')?.addEventListener('change', e => { state.filters.emergency = e.target.value; render(); });
    $('#demoToggle')?.addEventListener('change', e => { setShowDemo(e.target.checked); render(); });
  }
  function toggleFavorite(id) { if (state.favorites.has(id)) state.favorites.delete(id); else state.favorites.add(id); saveFavorites(); render(); }
  const getHospital = (id) => state.db.hospitals.find(h => h['Hospital ID'] === id);
  function openDirections(id) {
    const h = getHospital(id); if (!h) return;
    if (h['Maps Link']) { window.open(h['Maps Link'], '_blank', 'noopener,noreferrer'); return; }
    if (hasCoordinates(h)) { window.open(`https://www.google.com/maps/dir/?api=1&destination=${h.Latitude},${h.Longitude}`, '_blank', 'noopener,noreferrer'); return; }
    modal('الاتجاهات', 'لا يوجد رابط خرائط ولا إحداثيات لهذا السجل.');
  }
  function openFacilityDirections(id) {
    const f = state.db.facilities.find(x => x['Facility ID'] === id); if (!f) return;
    if (hasCoordinates(f)) window.open(`https://www.google.com/maps/dir/?api=1&destination=${f.Latitude},${f.Longitude}`, '_blank', 'noopener,noreferrer');
  }
  async function shareHospital(id) {
    const h = getHospital(id); if (!h) return;
    const url = location.href, text = `${displayName(h)} — مَرفَق`;
    try { if (navigator.share) await navigator.share({ title: text, text, url }); else { await navigator.clipboard.writeText(url); toast('تم نسخ الرابط'); } }
    catch (err) { if (err?.name !== 'AbortError') { try { await navigator.clipboard.writeText(url); toast('تم نسخ الرابط'); } catch { modal('مشاركة الرابط', 'انسخ رابط الصفحة من شريط العنوان.'); } } }
  }
  function reportHospital(id) {
    const h = getHospital(id); if (!h) return;
    modal('الإبلاغ عن معلومات غير صحيحة', `<p class="source-note">${escapeHtml(displayName(h))} · ${escapeHtml(id)}</p>
      <label class="field-l" for="reportText">ما الخطأ؟</label><textarea id="reportText" rows="4" placeholder="مثال: رقم الهاتف أو الموقع غير صحيح…"></textarea>
      <div class="modal-actions"><button class="btn btn-primary" id="sendReport" data-hid="${escapeHtml(id)}">إرسال البلاغ</button></div>`);
    $('#sendReport')?.addEventListener('click', () => submitReport(id));
  }
  function submitReport(id) {
    const ta = $('#reportText'); if (!ta) return;
    const text = ta.value.trim(); if (text.length < 5) { toast('اكتب وصفًا أطول قليلًا'); return; }
    ST.addReport({ hospitalId: id, text, by: ST.user()?.id || 'guest' }); closeModal(); toast('تم إرسال البلاغ، شكرًا لك');
  }
  function requestLocation() {
    if (!('geolocation' in navigator)) { state.locationStatus = 'unsupported'; toast('المتصفح لا يدعم تحديد الموقع.'); render(); return; }
    state.locationStatus = 'loading'; render();
    navigator.geolocation.getCurrentPosition(
      pos => { state.userLatitude = pos.coords.latitude; state.userLongitude = pos.coords.longitude; state.locationStatus = 'granted'; toast('تم تحديد موقعك'); render(); },
      err => { state.locationStatus = err?.code === 1 ? 'denied' : 'error'; toast(err?.code === 1 ? 'لم يتم السماح بالوصول إلى موقعك.' : 'تعذر تحديد موقعك حاليًا.'); render(); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }
  function modal(title, body) {
    const root = document.getElementById('modalRoot'); if (!root) return;
    root.innerHTML = `<div class="modal-backdrop" id="modalBackdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><div class="modal-head"><h3 id="modalTitle">${escapeHtml(title)}</h3><button class="icon-btn" id="closeModal" aria-label="إغلاق">${icons.close}</button></div><div class="modal-body">${body}</div></div></div>`;
    $('#closeModal')?.addEventListener('click', closeModal);
    $('#modalBackdrop')?.addEventListener('click', e => { if (e.target.id === 'modalBackdrop') closeModal(); });
    $('#closeModal')?.focus();
  }
  function closeModal() { const r = document.getElementById('modalRoot'); if (r) r.innerHTML = ''; }
  function rebindModal() {
    $('#closeModal')?.addEventListener('click', closeModal);
    $('#modalBackdrop')?.addEventListener('click', e => { if (e.target.id === 'modalBackdrop') closeModal(); });
    const rep = $('#sendReport'); if (rep) rep.addEventListener('click', () => submitReport(rep.dataset.hid));
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  let toastTimer = null;
  function toast(message) {
    const root = document.getElementById('toastRoot'); if (!root) return;
    root.innerHTML = `<div class="toast" role="status">${escapeHtml(message)}</div>`; clearTimeout(toastTimer); toastTimer = setTimeout(() => { root.innerHTML = ''; }, 2600);
  }

  window.MARFAQ = {
    getDb: () => state.db, getLocation: () => state.locationStatus === 'granted' ? { lat: state.userLatitude, lng: state.userLongitude } : null,
    hasCoordinates, calculateDistance, displayName, displayEnglish, escapeHtml, navigate, toast, modal, closeModal, rebindModal, requestLocation, typeLabel, render,
    icons, SERVICE_FIELDS, setShowDemo
  };
  ST.subscribe((type) => { if (type === 'session' || (type === 'change' && state.route === 'hospital' && state.db)) render(); });
  ST.start();
  if (document.readyState === 'complete') loadDatabase(); else document.addEventListener('DOMContentLoaded', loadDatabase);
})();
