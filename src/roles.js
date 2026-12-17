/* مَرفَق — واجهات الأدوار الخمس + تسجيل الدخول + الإشعارات.
   كل الواجهات تقرأ وتكتب في نفس المخزن (MARFAQStore) فتتحدث معًا:
   طلب المريض ← المسعف ← المستشفى، وطلب الدم ← المصرف ← المريض/المستشفى، والباحث يرى كل شيء مجمّعًا. */
(() => {
  'use strict';
  const M = window.MARFAQ, ST = window.MARFAQStore, MP = window.MARFAQMap;
  if (!M || !ST || !MP) return;
  const esc = M.escapeHtml, I = M.icons;
  const $ = (s, r = document) => r.querySelector(s);
  const fmtMin = MP.fmtMin, fmtKm = MP.fmtKm;
  const hhmm = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const hospName = (id) => { const h = ST.hospitalById(id); return h ? M.displayName(h) : (id || '—'); };
  const bankName = (id) => ST.bankById(id)?.['Facility Name'] || id || '—';
  const bg = (g) => `<bdi dir="ltr">${esc(g)}</bdi>`;
  const sum = (o) => Object.values(o).reduce((a, c) => a + c, 0);

  const ROLE_PAGES = {
    patient: [['home', 'لوحتي', 'user'], ['ambulance', 'الإسعاف', 'emergency'], ['blood', 'الدم', 'heart']],
    paramedic: [['home', 'المهمة', 'emergency']],
    hospital: [['home', 'العمليات', 'emergency'], ['services', 'الخدمات', 'check'], ['blood', 'الدم', 'heart']],
    bank: [['home', 'المخزون', 'heart'], ['requests', 'الطلبات', 'emergency'], ['campaigns', 'الحملات', 'user']],
    researcher: [['home', 'نظرة عامة', 'info'], ['data', 'البيانات', 'db'], ['analytics', 'التحليلات', 'map']]
  };
  const ROLE_COLOR = { patient: '#2563eb', paramedic: '#d97706', hospital: '#2E7D6B', bank: '#b42318', researcher: '#6d28d9' };
  const PRI = ['حرجة', 'عاجلة', 'متوسطة'];
  const COMPLAINTS = ['ألم في الصدر', 'حادث سير', 'صعوبة في التنفس', 'فقدان وعي', 'نزيف', 'ولادة طارئة', 'أخرى'];
  const DEMO_POINTS = [
    ['الكرادة', 33.3010, 44.4300], ['المنصور', 33.3250, 44.3450], ['الكاظمية', 33.3790, 44.3380],
    ['الدورة', 33.2650, 44.4000], ['الأعظمية', 33.3650, 44.3750], ['مدينة الصدر', 33.3800, 44.4500]
  ];
  const BR_LABEL = { pending: 'قيد المراجعة', approved: 'تمت الموافقة', ready: 'جاهز للاستلام', rejected: 'مرفوض', needs_donors: 'بانتظار متبرعين', delivered: 'تم التسليم' };
  const inBaghdad = (lat, lng) => lat > 33.15 && lat < 33.50 && lng > 44.10 && lng < 44.70;

  let current = null;       // الصفحة المعروضة حاليًا
  let pick = null;          // موقع المريض المختار

  /* ---------- أدوات واجهة ---------- */
  function setLive(id, html) { const el = document.getElementById(id); if (el && el._h !== html) { el.innerHTML = html; el._h = html; } }
  const live = (id) => `<div id="${id}" class="live"></div>`;
  function shell(u, title, sub, body, extra) {
    return `<section class="page role-page r-${u.role}">
      <div class="role-head"><div class="role-id"><span class="avatar lg r-${u.role}">${esc(u.name.trim()[0])}</span>
        <div><div class="eyebrow-s">${esc(u.title)} · <span class="badge demo">حساب تجريبي</span></div><h1>${title}</h1>${sub ? `<p class="source-note">${sub}</p>` : ''}</div></div>${extra || ''}</div>${body}</section>`;
  }
  const kpi = (v, l, tone) => `<div class="kpi ${tone || ''}"><strong>${v}</strong><span>${l}</span></div>`;
  const bar = (pct, tone) => `<div class="pbar ${tone || ''}"><i style="width:${Math.max(0, Math.min(100, Math.round(pct)))}%"></i></div>`;
  const empty = (t) => `<div class="empty-sm">${t}</div>`;
  const statusPill = (st) => `<span class="spill s-${st}">${esc(ST.STATUS_LABEL[st] || st)}</span>`;
  const brPill = (st) => `<span class="spill b-${st}">${esc(BR_LABEL[st] || st)}</span>`;
  const timeline = (arr) => `<ol class="tl">${[...arr].reverse().map(x => `<li><time>${hhmm(x.t)}</time><span>${esc(x.txt)}</span></li>`).join('')}</ol>`;

  /* ---------- التنقل والحساب ---------- */
  function navItems() {
    const u = ST.user();
    if (!u) return {
      desktop: [['home', 'الرئيسية'], ['search', 'الدليل'], ['nearest', 'الأقرب'], ['map', 'الخريطة'], ['emergency', 'الطوارئ'], ['more', 'المزيد']],
      bottom: [['home', 'الرئيسية', 'home'], ['search', 'الدليل', 'search'], ['map', 'الخريطة', 'map'], ['emergency', 'الطوارئ', 'emergency'], ['more', 'المزيد', 'more']]
    };
    const pages = ROLE_PAGES[u.role];
    return {
      desktop: [...pages.map(p => ['app/' + p[0], p[1]]), ['map', 'الخريطة'], ['search', 'الدليل'], ['more', 'المزيد']],
      bottom: [...pages.slice(0, 3).map(p => ['app/' + p[0], p[1], p[2]]), ['map', 'الخريطة', 'map'], ['more', 'المزيد', 'more']]
    };
  }
  function accountChip() {
    const u = ST.user();
    if (!u) return '<button class="btn btn-primary btn-sm" data-route="login">تسجيل الدخول</button>';
    const n = ST.unreadCount(u);
    return `<button class="icon-btn bell" data-act="notifs" aria-label="الإشعارات">${I.bell}<span class="bell-count ${n ? '' : 'hidden'}" id="bellCount">${n}</span></button>
      <button class="acct" data-route="app/home" title="${esc(u.title)}"><span class="avatar r-${u.role}">${esc(u.name.trim()[0])}</span><span class="acct-text"><b>${esc(u.name)}</b><small>${esc(u.title)}</small></span></button>
      <button class="icon-btn" data-act="logout" aria-label="تسجيل الخروج" title="تسجيل الخروج"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5M5 12h11"/></svg></button>`;
  }
  function roleCards() {
    return ST.liveAccounts().map(a => `<article class="role-card r-${a.role}"><span class="avatar lg r-${a.role}">${esc(a.name.trim()[0])}</span><h3>${esc(a.title)}</h3><p>${esc(a.blurb)}</p>
      <button class="btn btn-secondary" data-act="demo-login" data-id="${a.id}">جرّب كـ ${esc(a.title)}</button></article>`).join('');
  }
  function loginPage() {
    return `<section class="page login-page"><div class="login-grid">
      <div class="login-copy"><img class="login-logo" src="./assets/brand/marfaq-logo-stacked.svg" alt="مَرفَق MARFAQ"><h1>اختر دورك وابدأ التجربة</h1>
        <p>خمس واجهات مترابطة تعمل على نفس البيانات. افتح تبويبين بدورين مختلفين (مثلًا مريض ومسعف) وشاهد طلب الإسعاف ينتقل بينهما مباشرة.</p>
        <div class="notice">كل الحسابات والبيانات هنا <strong>تجريبية</strong> ولا تمثل أشخاصًا أو منشآت حقيقية. كلمة المرور لكل الحسابات: <code>demo123</code></div></div>
      <div class="login-panel"><h3>حسابات تجريبية بنقرة واحدة</h3>
        <div class="demo-list">${ST.liveAccounts().map(a => `<button class="demo-acct r-${a.role}" data-act="demo-login" data-id="${a.id}"><span class="avatar r-${a.role}">${esc(a.name.trim()[0])}</span><span class="da-text"><b>${esc(a.title)}</b><small>${esc(a.blurb)}</small></span><span class="da-user" dir="ltr">${esc(a.username)}</span></button>`).join('')}</div>
        <div class="or"><span>أو</span></div>
        <form data-form="login" class="login-form"><div class="field"><label for="lgUser">اسم المستخدم</label><input id="lgUser" name="u" dir="ltr" autocomplete="username" placeholder="patient"></div>
          <div class="field"><label for="lgPass">كلمة المرور</label><input id="lgPass" name="p" type="password" dir="ltr" autocomplete="current-password" placeholder="demo123"></div>
          <div id="lgErr" class="form-err" role="alert"></div><button class="btn btn-primary" type="submit">دخول</button></form>
        <button class="link" data-route="home">المتابعة كزائر ${I.arrow}</button></div></div></section>`;
  }

  /* ---------- الإشعارات ---------- */
  function openNotifs() {
    const u = ST.user(); if (!u) return;
    const list = ST.myNotifications(u).slice(0, 40);
    M.modal('الإشعارات', list.length ? `<div class="notif-list">${list.map(n => `<button class="notif ${n.readBy.includes(u.id) ? '' : 'unread'}" data-act="goto" data-link="${esc(n.link)}"><b>${esc(n.title)}</b><span>${esc(n.body)}</span><time>${hhmm(n.ts)}</time></button>`).join('')}</div>` : '<div class="empty-sm">لا توجد إشعارات بعد. ستظهر هنا أحداث دورك (بلاغات، طلبات دم، وصول مرضى…).</div>');
    ST.markAllRead(u);
  }

  /* ---------- قطع مشتركة ---------- */
  const STEPS = [['assigned', 'تخصيص وحدة'], ['en_route', 'في الطريق'], ['on_scene', 'عند المريض'], ['transporting', 'النقل'], ['arrived', 'الوصول']];
  function stepper(st) {
    const idx = Math.max(0, STEPS.findIndex(s => s[0] === (st === 'requested' ? 'assigned' : st === 'closed' ? 'arrived' : st)));
    return `<ol class="stepper">${STEPS.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}"><i></i><span>${s[1]}</span></li>`).join('')}</ol>`;
  }
  function etaBlock(inc, forWho) {
    const v = ST.incView(inc);
    let big = '', small = '';
    if (['assigned', 'requested'].includes(inc.status)) { big = fmtMin(v.etaSec); small = forWho === 'patient' ? 'وقت الوصول المتوقع إليك' : 'الزمن المتوقع للوصول إلى المريض'; }
    else if (inc.status === 'en_route') { big = fmtMin(v.etaSec); small = forWho === 'patient' ? 'الإسعاف يصل إليك خلال' : 'الوصول إلى المريض خلال'; }
    else if (inc.status === 'on_scene') { big = 'عند المريض'; small = 'يجري التقييم والتثبيت الأولي'; }
    else if (inc.status === 'transporting') { big = fmtMin(v.etaHospitalSec); small = 'الوصول إلى المستشفى خلال'; }
    else { big = 'تم الوصول'; small = hospName(inc.hospitalId); }
    return `<div class="eta"><strong>${esc(big)}</strong><span>${esc(small)}</span></div>${bar(v.totalFrac * 100, ['transporting', 'on_scene'].includes(inc.status) ? 'red' : '')}
      <div class="eta-meta"><span>المسافة المتبقية: <b>${v.remainM ? fmtKm(v.remainM) : '—'}</b></span><span>الوحدة: <b>${esc(inc.unitId)}</b></span><span>المستشفى: <b>${esc(hospName(inc.hospitalId))}</b></span></div>
      <div class="src-note">${inc.routeSource === 'osrm' ? 'المسار: طرق فعلية (OSRM)' : 'المسار: تقدير تقريبي (خدمة الطرق غير متاحة الآن)'} · سرعة المحاكاة ×${inc.speed}</div>`;
  }
  const myActive = (u) => ST.get().incidents.find(i => i.createdBy === u.id && ST.isActive(i));
  function bankOptions(group, sel) {
    return ST.banks().map(b => { const n = ST.ensureBank(b['Facility ID'])[group] || 0; return `<option value="${esc(b['Facility ID'])}" ${sel === b['Facility ID'] ? 'selected' : ''}>${esc(b['Facility Name'])} — متوفر ${n}</option>`; }).join('');
  }
  function bloodForm(u, withHospital) {
    const g = 'O+';
    return `<form data-form="blood" class="panel form-grid"><h3>طلب دم جديد</h3>
      ${withHospital ? '' : `<div class="field"><label for="bHosp">المستشفى (اختياري)</label><select id="bHosp" name="hospitalId"><option value="">بدون / سأستلم بنفسي</option>${ST.demoHospitals().map(h => `<option value="${esc(h['Hospital ID'])}">${esc(M.displayName(h))}</option>`).join('')}</select></div>`}
      <div class="field"><label for="bProduct">مكوّن الدم المطلوب</label><select id="bProduct" name="product">${ST.BLOOD_PRODUCTS.map(x => `<option>${x}</option>`).join('')}</select></div>
      <div class="row2"><div class="field"><label for="bGroup">فصيلة الدم</label><select id="bGroup" name="group" data-bank-sync>${ST.BLOODS.map(b => `<option ${b === g ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
        <div class="field"><label for="bUnits">عدد الوحدات</label><input id="bUnits" name="units" type="number" min="1" max="10" value="2"></div></div>
      <div class="field"><label for="bBank">المصرف</label><select id="bBank" name="bankId">${bankOptions(g)}</select></div>
      <div class="row2"><div class="field"><label for="bPri">الأولوية</label><select id="bPri" name="priority">${PRI.map(p => `<option ${p === 'عاجلة' ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
        <div class="field"><label for="bName">اسم المريض</label><input id="bName" name="patientName" value="${u.role === 'patient' ? esc(u.name) : ''}" placeholder="اختياري"></div></div>
      <div class="field"><label for="bNote">ملاحظة</label><input id="bNote" name="note" placeholder="مثال: عملية جراحية صباح الغد"></div>
      <div class="field"><label for="bReceipt">صورة الوصل / الإحالة</label>
        <input id="bReceipt" name="receiptFile" type="file" accept="image/*" data-act-change="receipt" class="file-in">
        <div id="receiptPrev" class="receipt-prev empty-sm">لم تُرفق صورة بعد — اختياري، لكنه يسرّع الموافقة.</div></div>
      <button class="btn btn-primary" type="submit">إرسال الطلب إلى المصرف</button></form>`;
  }
  function bloodRequestCard(r, withActions) {
    const stock = ST.ensureBank(r.bankId)[r.group] || 0;
    let actions = '';
    if (withActions) {
      if (r.status === 'pending') actions = `<button class="btn btn-primary btn-sm" data-act="bank" data-a="approve" data-id="${r.id}">موافقة وحجز</button><button class="btn btn-secondary btn-sm" data-act="bank" data-a="needs_donors" data-id="${r.id}">نحتاج متبرعين</button><button class="btn btn-ghost btn-sm" data-act="bank" data-a="reject" data-id="${r.id}">رفض</button>`;
      else if (r.status === 'approved') actions = `<button class="btn btn-primary btn-sm" data-act="bank" data-a="ready" data-id="${r.id}">جاهز للاستلام</button>`;
      else if (r.status === 'ready') actions = `<button class="btn btn-primary btn-sm" data-act="bank" data-a="delivered" data-id="${r.id}">تم التسليم</button>`;
    }
    return `<article class="req"><div class="req-top"><div><b>${esc(r.id)} · ${bg(r.group)} × ${r.units}</b><small>${esc(r.product || 'دم كامل')} · ${esc(r.patientName)} · ${esc(r.priority)}${r.hospitalId ? ' · ' + esc(hospName(r.hospitalId)) : ''}</small></div>${brPill(r.status)}</div>
      <div class="req-meta"><span>${esc(bankName(r.bankId))}</span>${withActions ? `<span>مخزون ${bg(r.group)}: <b class="${ST.stockLevel(stock)}">${stock}</b></span>` : ''}</div>
      ${r.receipt ? `<button class="receipt-chip" data-act="view-receipt" data-id="${r.id}">${I.info} عرض الوصل المرفق</button>` : ''}
      ${actions ? `<div class="req-actions">${actions}</div>` : ''}<details><summary>سجل الطلب</summary>${timeline(r.timeline)}</details></article>`;
  }

  /* ---------- واجهة المريض ---------- */
  const patient = {
    home(u) {
      const p = ST.profile(u.id);
      const f = (id, label, name, val, type) => `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${name}" ${type || ''} value="${esc(val == null ? '' : String(val))}"></div>`;
      return shell(u, `أهلًا ${esc((p.fullName || u.name).split(' ')[0])}`, 'اطلب إسعافًا، وتابع حالتك، وحافظ على معلوماتك محدّثة.', `
        <div class="sos-card"><div><h2>حالة طارئة؟</h2><p>اطلب أقرب وحدة إسعاف متاحة وسيُختار لك أقرب مستشفى طوارئ بسعة.</p></div><button class="btn btn-danger btn-lg" data-act="sos">${I.emergency} طلب إسعاف الآن</button></div>
        ${live('lv-pa')}
        <form data-form="profile" class="panel info-card">
          <div class="row-between"><h3>${I.user} معلوماتي</h3><span class="badge demo">تُرسل للمسعف عند الطوارئ</span></div>
          <p class="source-note">هذه البيانات هي أول ما يراه المسعف. حافظ عليها صحيحة ومحدّثة.</p>
          <div class="info-grid">
            ${f('pFull', 'الاسم الثلاثي', 'fullName', p.fullName)}
            ${f('pMother', 'اسم الأم', 'motherName', p.motherName)}
            ${f('pAge', 'العمر', 'age', p.age, 'type="number" min="0" max="120"')}
            <div class="field"><label for="pBlood">فصيلة الدم</label><select id="pBlood" name="bloodGroup"><option value="">غير معروفة</option>${ST.BLOODS.map(b => `<option ${p.bloodGroup === b ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
            ${f('pId', 'رقم الهوية', 'idNumber', p.idNumber)}
          </div>
          <div class="field"><label for="pCond">الأمراض المزمنة</label><input id="pCond" name="conditions" value="${esc(p.conditions || '')}" placeholder="مثال: ربو · سكري"></div>
          <div class="field"><label for="pMeds">الأدوية الحالية</label><input id="pMeds" name="medications" value="${esc(p.medications || '')}" placeholder="اسم الدواء والجرعة"></div>
          <div class="field"><label for="pAllergy">الحساسية</label><input id="pAllergy" name="allergies" value="${esc(p.allergies || '')}" placeholder="مثال: حساسية من البنسلين"></div>
          <div class="info-actions">
            <button class="btn btn-primary" type="submit">حفظ التعديلات</button>
            <button class="btn btn-secondary" type="button" data-act="view-record">${I.info} السجل الطبي والتاريخ المرضي</button>
          </div>
          <p class="src-note">رقم الهوية هنا تجريبي ولا يمثل رقمًا حقيقيًا. السجل الطبي غير قابل للتعديل مباشرة — يُحدَّث من الجهة الطبية.</p>
        </form>`);
    },
    homeLive(u) {
      const a = myActive(u);
      setLive('lv-pa', a ? `<article class="panel urgent"><div class="row-between"><h3>${I.emergency} إسعافي — ${esc(a.id)}</h3>${statusPill(a.status)}</div>${stepper(a.status)}${etaBlock(a, 'patient')}<a class="btn btn-danger" href="#app/ambulance">فتح شاشة التتبّع ${I.arrow}</a></article>` : '');
    },
    ambulance(u) {
      const a = myActive(u);
      if (a) return shell(u, 'تتبّع الإسعاف', `رقم الحالة ${esc(a.id)} · ${esc(a.complaint || '')}`, `<div class="track-grid"><div class="map-box"><div id="roleMap" class="map-el tall"></div></div><div>${live('lv-track')}</div></div>`);
      const p = ST.profile(u.id);
      return shell(u, 'طلب إسعاف', 'حدّد موقع المريض ثم أرسل الطلب. ما تكتبه هنا يصل للمسعف فورًا.', `
        <div class="track-grid"><div class="map-box"><div id="roleMap" class="map-el tall"></div><p class="source-note">اضغط على الخريطة أو اسحب العلامة لتحديد الموقع. المنطقة المدعومة: بغداد.</p></div>
        <form data-form="ambulance" class="panel form-grid"><h3>بيانات الطلب</h3>

          <label class="check self-check"><input type="checkbox" name="forSelf" id="aSelf" data-act-change="self" checked> الحالة لي أنا (تُملأ بياناتي تلقائيًا)</label>

          <div class="field"><label for="aName">اسم المريض الثلاثي</label>
            <div class="with-btn"><input id="aName" name="fullName" value="${esc(p.fullName || u.name)}" placeholder="الاسم الثلاثي للمطابقة">
            <button type="button" class="btn btn-secondary btn-sm" data-act="fill" data-k="fullName" data-t="aName">بياناتي</button></div></div>

          <div class="field"><label for="aMother">اسم الأم</label>
            <div class="with-btn"><input id="aMother" name="motherName" value="${esc(p.motherName || '')}" placeholder="يُستخدم للمطابقة في المستشفى">
            <button type="button" class="btn btn-secondary btn-sm" data-act="fill" data-k="motherName" data-t="aMother">بياناتي</button></div></div>

          <div class="field"><label for="aComp">الشكوى</label><select id="aComp" name="complaint" data-act-change="complaint">${COMPLAINTS.map(c => `<option>${c}</option>`).join('')}</select></div>
          <div class="field hidden" id="otherWrap"><label for="aOther">صف الحالة بكلماتك</label><input id="aOther" name="complaintOther" placeholder="مثال: سقوط من ارتفاع مع ألم في الظهر"></div>

          <div class="field"><label for="aPri">الأولوية</label><select id="aPri" name="priority">${PRI.map(x => `<option ${x === 'عاجلة' ? 'selected' : ''}>${x}</option>`).join('')}</select></div>

          <label class="check attach-check"><input type="checkbox" name="attachRecord" id="aAttach" checked> ${I.info} إرفاق سجلي الطبي تلقائيًا (أمراض، أدوية، حساسية، فصيلة الدم)</label>
          <div id="attachPreview" class="attach-box">${medPreview(ST.medSummary(u.id))}</div>

          <div class="field"><label>موقع المريض</label><div id="pickStatus" class="pick-status">لم يُحدَّد بعد</div>
            <div class="btn-row"><button type="button" class="btn btn-secondary btn-sm" data-act="gps">${I.location} موقعي (GPS)</button>
              <select id="demoPoint" class="chip-select" aria-label="موقع تجريبي"><option value="">موقع تجريبي…</option>${DEMO_POINTS.map((x, i) => `<option value="${i}">${x[0]}</option>`).join('')}</select></div></div>

          <button class="btn btn-danger btn-lg" type="submit">${I.emergency} إرسال طلب الإسعاف</button>
          <div class="source-note">${live('lv-avail')}</div></form></div>`);
    },
    ambulanceMode(u) { const a = myActive(u); return a ? 'track:' + a.id : 'form'; },
    ambulanceMount(u, cur) {
      const a = myActive(u);
      if (a) {
        cur.mapCtl = MP.create($('#roleMap'), { incidentFilter: (i) => i.id === a.id, anonymize: false });
        cur.mapCtl.fitIncident(a);
        cur.live.push(() => {
          const x = ST.get().incidents.find(i => i.id === a.id); if (!x) return;
          setLive('lv-track', `<article class="panel"><div class="row-between"><h3>الحالة ${esc(x.id)}</h3>${statusPill(x.status)}</div>${stepper(x.status)}${etaBlock(x, 'patient')}
            ${['assigned', 'en_route'].includes(x.status) ? `<button class="btn btn-ghost" data-act="cancel-inc" data-id="${x.id}">إلغاء الطلب</button>` : ''}
            ${x.status === 'assigned' ? `<p class="source-note">${ST.get().settings.autoAccept ? 'وضع العرض: سيقبل النظام البلاغ تلقائيًا بعد ثوانٍ، أو افتح حساب المسعف لقبوله بنفسك.' : 'بانتظار قبول المسعف.'}</p>` : ''}
            ${['arrived', 'closed'].includes(x.status) ? `<div class="notice">وصلت إلى ${esc(hospName(x.hospitalId))}. يمكنك طلب دم لحالتك من <a href="#app/blood">صفحة الدم</a>.</div>` : ''}
            <details open><summary>السجل الزمني</summary>${timeline(x.timeline)}</details></article>`);
        });
      } else {
        pick = null;
        cur.mapCtl = MP.create($('#roleMap'), { incidentFilter: () => false, onPick: (la, ln, why) => setPick(cur, la, ln, why) });
        cur.live.push(() => setLive('lv-avail', `الوحدات المتاحة الآن: <b>${ST.get().units.filter(x => x.status === 'free').length}</b> من ${ST.get().units.length}`));
      }
    },
    blood(u) {
      return shell(u, 'طلب دم', 'اختر المكوّن والمصرف حسب المخزون المتوفر. المصرف يراجع الطلب وتصلك الإشعارات.', `<div class="split"><div>${bloodForm(u, false)}</div><div>${live('lv-br')}</div></div>`);
    },
    bloodLive(u) {
      const rq = ST.get().bloodRequests.filter(r => r.createdBy === u.id);
      setLive('lv-br', `<article class="panel"><h3>طلباتي</h3>${rq.length ? rq.map(r => bloodRequestCard(r, false)).join('') : empty('لا توجد طلبات دم بعد.')}</article>`);
    }
  };

  function medPreview(m) {
    const row = (l, v) => v ? `<div><span>${l}</span><b>${esc(String(v))}</b></div>` : '';
    return `<div class="med-prev">${row('الاسم', m.fullName)}${row('العمر', m.age)}${row('فصيلة الدم', m.bloodGroup)}${row('الأمراض', m.conditions)}${row('الأدوية', m.medications)}${row('الحساسية', m.allergies)}${m.lastVisits && m.lastVisits.length ? `<div><span>آخر مراجعة</span><b>${esc(m.lastVisits[0])}</b></div>` : ''}</div>`;
  }

  function setPick(cur, lat, lng, why) {
    if (!inBaghdad(lat, lng)) { M.toast('الموقع خارج نطاق محاكاة بغداد. اختر نقطة داخل بغداد.'); return; }
    pick = { lat, lng, why };
    cur.mapCtl.setPick(lat, lng, 'موقع المريض');
    const el = $('#pickStatus'); if (el) el.textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)} · ${why}`;
  }

  /* ---------- واجهة المسعف ---------- */
  const paramedic = {
    unitId(u) { return $('#unitSel')?.value || current?.unit || u.unit; },
    home(u) {
      current.unit = current.unit || u.unit;
      return shell(u, 'مهمة الوحدة', 'استقبل البلاغ، تحرّك، وحدّث الحالة. المسار من موقع الوحدة إلى المريض ثم إلى المستشفى.', `
        <div class="unit-pick"><label for="unitSel">الوحدة</label><select id="unitSel" data-act-change="unit">${ST.get().units.map(x => `<option value="${x.id}" ${x.id === current.unit ? 'selected' : ''}>${esc(x.name)} (${x.id})</option>`).join('')}</select></div>
        <div class="track-grid"><div class="map-box"><div id="roleMap" class="map-el tall"></div></div><div>${live('lv-job')}</div></div>`);
    },
    mode(u) { const un = current?.unit || u.unit; const x = ST.get().units.find(q => q.id === un); return un + ':' + (x && x.incidentId || ''); },
    mount(u, cur) {
      const un = cur.unit || u.unit;
      const inc0 = ST.get().incidents.find(i => i.unitId === un && ST.isActive(i));
      cur.mapCtl = MP.create($('#roleMap'), { incidentFilter: (i) => i.unitId === un, anonymize: false });
      if (inc0) cur.mapCtl.fitIncident(inc0);
      cur.live.push(() => {
        const unit = ST.get().units.find(q => q.id === un);
        const inc = ST.get().incidents.find(i => i.unitId === un && ST.isActive(i));
        if (!inc) { setLive('lv-job', `<article class="panel"><h3>${esc(unit.name)}</h3><p>${statusPill('closed').replace('اكتملت الحالة', 'متاحة')}</p>${empty('لا توجد مهمة حاليًا. الوحدة متاحة وفي انتظار البلاغات.')}<button class="btn btn-secondary" data-act="demo-incident">إنشاء بلاغ تجريبي لهذه الوحدة</button><p class="source-note">أو افتح تبويبًا آخر بحساب المريض وأرسل طلب إسعاف.</p></article>`); return; }
        const v = ST.incView(inc), h = ST.hospitalById(inc.hospitalId), cap = ST.hosp(inc.hospitalId);
        const near = inc.status === 'en_route' && v.remainM < 250;
        const act = inc.status === 'assigned' ? '<button class="btn btn-primary btn-lg" data-act="accept" data-id="' + inc.id + '">قبول البلاغ والانطلاق</button>'
          : inc.status === 'en_route' ? `<button class="btn btn-primary btn-lg" data-act="onscene" data-id="${inc.id}" ${near ? '' : 'disabled'}>وصلت إلى الموقع</button>${near ? '' : '<p class="source-note">يُفعَّل الزر عند الاقتراب من موقع المريض (أقل من 250 م) أو يتحول تلقائيًا عند الوصول.</p>'}`
          : inc.status === 'on_scene' ? `<button class="btn btn-danger btn-lg" data-act="transport" data-id="${inc.id}">بدء نقل المريض إلى المستشفى</button>` : '';
        setLive('lv-job', `<article class="panel"><div class="row-between"><h3>${esc(inc.id)} · ${esc(inc.priority)}</h3>${statusPill(inc.status)}</div>
          <div class="pt-card"><b>${esc(inc.patient.name || 'مريض')}</b><span>${esc(inc.complaint || 'بدون وصف')}</span>${inc.patient.motherName ? `<span>اسم الأم: ${esc(inc.patient.motherName)}</span>` : ''}</div>
          ${inc.med ? `<details class="med-att" open><summary>${I.info} سجل طبي مرفق من المريض</summary>${medPreview(inc.med)}</details>` : '<div class="src-note">لم يُرفق سجل طبي مع هذا البلاغ.</div>'}
          ${stepper(inc.status)}${etaBlock(inc, 'paramedic')}
          <div class="dest"><b>الوجهة:</b> ${esc(hospName(inc.hospitalId))} <small>أسرّة الطوارئ ${cap.erFree}/${cap.erTotal}${cap.divert ? ' · تحويل' : ''}</small></div>
          <div class="btn-row"><a class="btn btn-secondary btn-sm" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&destination=${inc.patient.lat},${inc.patient.lng}">${I.directions} الملاحة إلى المريض</a>${h ? `<a class="btn btn-secondary btn-sm" href="#hospital/${esc(inc.hospitalId)}">ملف المستشفى</a>` : ''}</div>
          <div class="act-zone">${act}</div><details><summary>السجل الزمني</summary>${timeline(inc.timeline)}</details></article>`);
      });
    }
  };

  /* ---------- واجهة إدارة المستشفى ---------- */
  const hospital = {
    home(u) {
      return shell(u, esc(hospName(u.hospitalId)), 'الحالات القادمة، السعة الحالية، وطلبات الدم.', `
        <div class="track-grid"><div>${live('lv-cap')}${live('lv-in')}</div><div class="map-box"><div id="roleMap" class="map-el tall"></div></div></div>`);
    },
    mount(u, cur) {
      const id = u.hospitalId;
      cur.mapCtl = MP.create($('#roleMap'), { incidentFilter: (i) => i.hospitalId === id, anonymize: true });
      const inc0 = ST.get().incidents.find(i => i.hospitalId === id && ST.isActive(i));
      if (inc0) cur.mapCtl.fitIncident(inc0); else setTimeout(() => { if (cur.mapCtl) cur.mapCtl.flyToHospital(id); }, 120);
      cur.live.push(() => {
        const c = ST.hosp(id), s = ST.get();
        const row = (k, label, free, total) => `<div class="cap-row"><div><b>${label}</b><small>${free} شاغر من ${total}</small></div><div class="stepper-n"><button class="icon-btn sm" data-act="bed" data-k="${k}" data-d="-1" aria-label="إنقاص ${label}">−</button><strong>${free}</strong><button class="icon-btn sm" data-act="bed" data-k="${k}" data-d="1" aria-label="زيادة ${label}">+</button></div>${bar((total - free) / total * 100, (total - free) / total > .85 ? 'red' : '')}</div>`;
        setLive('lv-cap', `<article class="panel"><div class="row-between"><h3>السعة الحالية</h3><span class="badge demo">محاكاة</span></div>${row('er', 'أسرّة الطوارئ', c.erFree, c.erTotal)}${row('icu', 'العناية المركزة', c.icuFree, c.icuTotal)}
          <label class="switch"><input type="checkbox" data-act-change="divert" ${c.divert ? 'checked' : ''}><span>تحويل الحالات (إيقاف الاستقبال مؤقتًا)</span></label>
          <p class="source-note">مرضى استُقبلوا عبر الإسعاف: <b>${c.admitted}</b>. عند وصول مريض ينقص سرير طوارئ تلقائيًا.</p></article>`);
        const inc = s.incidents.filter(i => i.hospitalId === id && ST.isActive(i));
        setLive('lv-in', `<article class="panel"><h3>الإسعاف القادم (${inc.length})</h3>${inc.length ? inc.map(i => { const v = ST.incView(i); return `<div class="req"><div class="req-top"><div><b>${esc(i.id)} · ${esc(i.priority)}</b><small>${esc(i.complaint || '')} · الوحدة ${esc(i.unitId)}</small></div>${statusPill(i.status)}</div>
          <div class="req-meta"><span>الوصول المتوقع: <b>${['arrived', 'closed'].includes(i.status) ? 'وصل' : fmtMin(v.etaHospitalSec)}</b></span></div>${bar(v.totalFrac * 100, 'red')}</div>`; }).join('') : empty('لا توجد حالات متجهة إلى المستشفى الآن.')}</article>`);
      });
    },
    services(u) {
      return shell(u, 'الخدمات والأقسام', 'ما تحدده هنا يظهر فورًا في ملف المستشفى بدليل المستشفيات العام.', `<div class="split"><div>${live('lv-svc')}</div><div>${live('lv-rep')}</div></div>`);
    },
    servicesLive(u) {
      const h = ST.hospitalById(u.hospitalId); if (!h) return;
      setLive('lv-svc', `<article class="panel"><div class="row-between"><h3>12 خدمة</h3><a class="link" href="#hospital/${esc(u.hospitalId)}">عرض الملف العام ${I.arrow}</a></div><div class="svc-list">${M.SERVICE_FIELDS.map(([k, l]) => {
        const v = h[k] || '';
        return `<div class="svc-row"><b>${l}</b><div class="seg" role="group" aria-label="${esc(l)}">${[['YES', 'نعم'], ['NO', 'لا'], ['', 'غير محدد']].map(([val, t]) => `<button class="${v === val ? 'on' : ''}" data-act="svc" data-k="${esc(k)}" data-v="${val}" aria-pressed="${v === val}">${t}</button>`).join('')}</div></div>`;
      }).join('')}</div></article>`);
      const rep = ST.get().reports.filter(r => r.hospitalId === u.hospitalId);
      const rr = ST.recordRequests();
      setLive('lv-rep', `<article class="panel"><h3>بلاغات عن بيانات مستشفاكم</h3>${rep.length ? rep.map(r => `<div class="req"><b>${esc(r.id)}</b><p>${esc(r.text)}</p><small>${hhmm(r.ts)}</small></div>`).join('') : empty('لا توجد بلاغات.')}</article>
        <article class="panel" style="margin-top:16px"><h3>طلبات تعديل السجلات الطبية (${rr.length})</h3>${rr.length ? rr.map(r => `<div class="req"><div class="req-top"><div><b>${esc(r.id)}</b><small>${esc(ST.profile(r.uid).fullName || r.uid)}${r.recordId ? ' · ' + esc(r.recordId) : ''}</small></div><span class="spill b-pending">${esc(r.status === 'pending' ? 'قيد المراجعة' : r.status)}</span></div><p>${esc(r.text)}</p><small>${hhmm(r.ts)}</small></div>`).join('') : empty('لا توجد طلبات تعديل.')}</article>`);
    },
    blood(u) {
      return shell(u, 'الدم', 'اطلب دمًا لمرضى المستشفى وتابع ردود المصارف.', `<div class="split"><div>${bloodForm(u, true)}</div><div>${live('lv-br')}</div></div>`);
    },
    bloodLive(u) {
      const rq = ST.get().bloodRequests.filter(r => r.hospitalId === u.hospitalId || r.createdBy === u.id);
      setLive('lv-br', `<article class="panel"><h3>طلبات الدم المرتبطة بالمستشفى</h3>${rq.length ? rq.map(r => bloodRequestCard(r, false)).join('') : empty('لا توجد طلبات.')}</article>`);
    }
  };

  /* ---------- واجهة مصرف الدم ---------- */
  const bank = {
    home(u) {
      return shell(u, esc(bankName(u.bankId)), 'المخزون الحالي والتنبيهات. اضغط + / − لتحديث الوحدات.', `${live('lv-inv')}<div class="split"><div>${live('lv-pend')}</div><div>${live('lv-camp')}</div></div>`);
    },
    homeLive(u) {
      const inv = ST.ensureBank(u.bankId), s = ST.get();
      const low = Object.entries(inv).filter(([, n]) => n < 5);
      setLive('lv-inv', `<article class="panel"><div class="row-between"><h3>المخزون <small>${sum(inv)} وحدة</small></h3><span class="badge demo">بيانات تجريبية</span></div>
        ${low.length ? `<div class="notice warn">فصائل منخفضة: <b>${low.map(([g]) => bg(g)).join(' ، ')}</b> — فكّر بإطلاق حملة تبرع.</div>` : ''}
        <div class="inv-grid">${ST.BLOODS.map(g => `<div class="inv ${ST.stockLevel(inv[g])}"><b>${bg(g)}</b><strong>${inv[g]}</strong><div class="inv-btn"><button class="icon-btn sm" data-act="stock" data-g="${g}" data-d="-1" aria-label="إنقاص ${g}">−</button><button class="icon-btn sm" data-act="stock" data-g="${g}" data-d="1" aria-label="زيادة ${g}">+</button></div></div>`).join('')}</div></article>`);
      const pend = s.bloodRequests.filter(r => r.bankId === u.bankId && ['pending', 'approved', 'ready', 'needs_donors'].includes(r.status));
      setLive('lv-pend', `<article class="panel"><div class="row-between"><h3>طلبات تنتظر إجراءً (${pend.length})</h3><a class="link" href="#app/requests">الكل ${I.arrow}</a></div>${pend.length ? pend.slice(0, 4).map(r => bloodRequestCard(r, true)).join('') : empty('لا توجد طلبات حاليًا.')}</article>`);
      const camps = s.campaigns.filter(c => c.bankId === u.bankId && c.status === 'active').map(c => ST.campaignView(c));
      setLive('lv-camp', `<article class="panel"><div class="row-between"><h3>حملات نشطة</h3><a class="link" href="#app/campaigns">إدارة ${I.arrow}</a></div>${camps.length ? camps.map(campCard).join('') : empty('لا توجد حملات نشطة.')}</article>`);
    },
    requests(u) { return shell(u, 'طلبات الدم', 'راجع الطلبات الواردة من المرضى والمستشفيات.', live('lv-all')); },
    requestsLive(u) {
      const rq = ST.get().bloodRequests.filter(r => r.bankId === u.bankId);
      setLive('lv-all', rq.length ? `<div class="grid-2">${rq.map(r => bloodRequestCard(r, true)).join('')}</div>` : `<article class="panel">${empty('لا توجد طلبات بعد. أرسل طلبًا من حساب المريض أو المستشفى في تبويب آخر.')}</article>`);
    },
    campaigns(u) {
      return shell(u, 'حملات التبرع', 'أطلق نداءً للمتبرعين عند انخفاض فصيلة معينة. عند اكتمال الحملة تُضاف الوحدات للمخزون.', `<div class="split"><form data-form="campaign" class="panel form-grid"><h3>حملة جديدة</h3>
        <div class="row2"><div class="field"><label for="cG">الفصيلة</label><select id="cG" name="group">${ST.BLOODS.map(b => `<option>${b}</option>`).join('')}</select></div><div class="field"><label for="cT">الهدف (وحدات)</label><input id="cT" name="target" type="number" min="1" max="50" value="8"></div></div>
        <button class="btn btn-primary" type="submit">إطلاق النداء</button></form><div>${live('lv-camps')}</div></div>`);
    },
    campaignsLive(u) {
      const c = ST.get().campaigns.filter(x => x.bankId === u.bankId).map(x => ST.campaignView(x));
      setLive('lv-camps', `<article class="panel"><h3>الحملات</h3>${c.length ? c.map(campCard).join('') : empty('لا توجد حملات.')}</article>`);
    }
  };
  function campCard(c) {
    return `<div class="req"><div class="req-top"><div><b>${bg(c.group)} · هدف ${c.target}</b><small>${esc(c.id)}${c.requestId ? ' · مرتبطة بالطلب ' + esc(c.requestId) : ''}</small></div><span class="spill ${c.status === 'done' ? 'b-delivered' : 'b-needs_donors'}">${c.status === 'done' ? 'اكتملت' : 'جارية'}</span></div>
      ${bar(c.responses / c.target * 100)}<div class="req-meta"><span>استجاب ${c.responses} من ${c.target} متبرعًا (محاكاة)</span></div></div>`;
  }

  /* ---------- واجهة الباحث ---------- */
  const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  function dataStats() {
    const db = M.getDb(), real = db.hospitals.filter(h => !h['Is Demo'] && !h['Duplicate Of']);
    const has = (f) => real.filter(f).length;
    const comp = [
      ['الاسم', has(h => h['Hospital Name'] || h['Hospital Name (English)'])], ['النوع', has(h => h.Type)], ['المنطقة', has(h => h.Area)], ['العنوان', has(h => h.Address)],
      ['الهاتف', has(h => h.Phone)], ['الإحداثيات', has(M.hasCoordinates)], ['حالة الطوارئ', has(h => ['YES', 'NO'].includes(h['Emergency Department']))],
      ['خدمة واحدة على الأقل', has(h => M.SERVICE_FIELDS.some(([k]) => h[k]))], ['حالة التحقق', has(h => h['Verification Status'])]
    ];
    const issues = db.hospitals.filter(h => !h['Is Demo'] && (h['Duplicate Of'] || h['Possible Duplicate Of'] || h['Needs Review']))
      .map(h => ({ id: h['Hospital ID'], name: M.displayName(h), why: h['Duplicate Of'] ? 'مكرر لـ ' + h['Duplicate Of'] : h['Possible Duplicate Of'] ? 'قد يكون مكررًا لـ ' + h['Possible Duplicate Of'] : (typeof h['Needs Review'] === 'string' ? h['Needs Review'] : 'يحتاج مراجعة') }));
    return { total: real.length, comp, issues };
  }
  function hbars(rows, unit, tone) {
    const mx = Math.max(1, ...rows.map(r => r[1]));
    return `<div class="hbars">${rows.map(([l, v, extra]) => `<div class="hb"><span class="hb-l">${esc(l)}</span><div class="hb-t"><i class="${tone || ''}" style="width:${v / mx * 100}%"></i></div><b>${esc(extra != null ? extra : v + (unit || ''))}</b></div>`).join('')}</div>`;
  }
  function download(name, text, mime) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const csvCell = (v) => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const toCsv = (rows) => '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\n');
  const researcher = {
    home(u) {
      return shell(u, 'نظرة عامة', 'مؤشرات جودة البيانات وأداء الاستجابة (بيانات الأداء من محاكاة وتاريخ تجريبي).', `${live('lv-k')}<div class="split"><div>${live('lv-c1')}</div><div>${live('lv-c2')}</div></div>`);
    },
    homeLive() {
      const s = ST.get(), h = s.history, ds = dataStats();
      const resp = h.map(x => x.responseSec);
      const fill = ds.comp.reduce((a, c) => a + c[1], 0) / (ds.comp.length * Math.max(1, ds.total)) * 100;
      setLive('lv-k', `<div class="kpi-row">${kpi(Math.round(median(resp) / 60) + ' د', 'وسيط زمن الاستجابة')}${kpi(Math.round(pct(resp, .9) / 60) + ' د', 'الشريحة 90%')}${kpi(h.length, 'حالات مسجّلة (تجريبي)')}${kpi(Math.round(fill) + '%', 'اكتمال بيانات الدليل الحقيقي', fill < 50 ? 'warn' : '')}${kpi(s.incidents.filter(ST.isActive).length, 'حالات نشطة الآن')}</div>`);
      const byP = PRI.map(p => [p, Math.round(median(h.filter(x => x.priority === p).map(x => x.responseSec)) / 60), null]);
      setLive('lv-c1', `<article class="panel"><h3>وسيط زمن الاستجابة حسب الأولوية (دقائق)</h3>${hbars(byP, ' د')}</article>`);
      const hrs = Array.from({ length: 24 }, (_, i) => h.filter(x => x.hour === i).length), mx = Math.max(1, ...hrs);
      setLive('lv-c2', `<article class="panel"><h3>الحالات حسب ساعة اليوم</h3><div class="vbars" role="img" aria-label="توزيع الحالات على 24 ساعة">${hrs.map((n, i) => `<div title="${i}:00 — ${n} حالة"><i style="height:${n / mx * 100}%"></i><small>${i % 6 === 0 ? i : ''}</small></div>`).join('')}</div></article>`);
    },
    data(u) {
      return shell(u, 'جودة البيانات والتصدير', 'تحليل اكتمال سجلات الدليل الحقيقية، والمشاكل المعروفة، وتصدير البيانات.', `${live('lv-d')}<div class="split"><div>${live('lv-q')}</div><div>${live('lv-rp')}</div></div>
        <article class="panel"><h3>قاموس الحقول</h3><div class="dict">${[['Hospital ID', 'معرّف السجل؛ يبدأ بـ DEMO للسجلات التجريبية'], ['Hospital Name / (English)', 'الاسم بالعربية والإنجليزية كما في المصدر'], ['Type', 'نوع المنشأة'], ['Area', 'المنطقة/الحي'], ['Latitude / Longitude', 'الإحداثيات (فارغة في السجلات الحقيقية حتى تُحل روابط الخرائط)'], ['Emergency Department', 'YES / NO / فارغ = غير محدد'], ['Is Demo', 'true = سجل وهمي للعرض'], ['Duplicate Of / Possible Duplicate Of', 'علامات تكرار لم تُحذف بها السجلات'], ['Needs Review', 'سجل ناقص أو غامض']].map(([k, v]) => `<div><code dir="ltr">${esc(k)}</code><span>${esc(v)}</span></div>`).join('')}</div></article>`);
    },
    dataLive() {
      const ds = dataStats();
      setLive('lv-d', `<article class="panel"><div class="row-between"><h3>اكتمال الحقول (${ds.total} سجلًا حقيقيًا)</h3>
        <div class="btn-row"><button class="btn btn-secondary btn-sm" data-act="export" data-k="hosp-csv">CSV المستشفيات</button><button class="btn btn-secondary btn-sm" data-act="export" data-k="inc-csv">CSV الحالات</button><button class="btn btn-secondary btn-sm" data-act="export" data-k="json">JSON كامل</button></div></div>
        ${hbars(ds.comp.map(([l, n]) => [l, n, `${n} (${Math.round(n / Math.max(1, ds.total) * 100)}%)`]), '', 'teal')}</article>`);
      setLive('lv-q', `<article class="panel"><h3>مشاكل معروفة (${ds.issues.length})</h3>${ds.issues.length ? `<div class="mini-list">${ds.issues.map(i => `<div><div><b>${esc(i.name)}</b><small>${esc(i.id)}</small></div><span class="badge review">${esc(i.why)}</span></div>`).join('')}</div>` : empty('لا توجد مشاكل مسجلة.')}</article>`);
      const rp = ST.get().reports;
      setLive('lv-rp', `<article class="panel"><h3>بلاغات المستخدمين (${rp.length})</h3>${rp.length ? rp.slice(0, 10).map(r => `<div class="req"><b>${esc(r.hospitalId)}</b><p>${esc(r.text)}</p><small>${esc(r.by)} · ${hhmm(r.ts)}</small></div>`).join('') : empty('لا توجد بلاغات. جرّب زر «الإبلاغ عن هذا السجل» في صفحة أي مستشفى.')}</article>`);
    },
    analytics(u) {
      return shell(u, 'تحليلات الاستجابة', 'يشمل التاريخ التجريبي + الحالات المنفذة في هذه الجلسة.', `${live('lv-t')}<div class="split"><div>${live('lv-h')}</div><div>${live('lv-l')}</div></div>`);
    },
    analyticsLive() {
      const s = ST.get(), h = s.history;
      const rows = PRI.map(p => { const x = h.filter(q => q.priority === p); const r = x.map(q => q.responseSec); return `<tr><td>${p}</td><td>${x.length}</td><td>${Math.round(median(r) / 60)} د</td><td>${Math.round(pct(r, .9) / 60)} د</td><td>${Math.round(median(x.map(q => q.transportSec)) / 60)} د</td></tr>`; }).join('');
      setLive('lv-t', `<article class="panel"><h3>الأزمنة حسب الأولوية</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الأولوية</th><th>العدد</th><th>وسيط الاستجابة</th><th>الشريحة 90%</th><th>وسيط النقل</th></tr></thead><tbody>${rows}</tbody></table></div></article>`);
      const byH = {}; h.forEach(x => { byH[x.hospitalId] = (byH[x.hospitalId] || 0) + 1; });
      setLive('lv-h', `<article class="panel"><h3>الحالات حسب المستشفى</h3>${hbars(Object.entries(byH).sort((a, b) => b[1] - a[1]).map(([id, n]) => [hospName(id), n]), '', 'teal')}</article>`);
      const li = s.incidents.slice(0, 8);
      setLive('lv-l', `<article class="panel"><h3>حالات هذه الجلسة</h3>${li.length ? `<div class="mini-list">${li.map(i => `<div><div><b>${esc(i.id)} · ${esc(i.priority)}</b><small>${esc(hospName(i.hospitalId))} · ${i.routeSource === 'osrm' ? 'مسار فعلي' : 'مسار مقدّر'}</small></div>${statusPill(i.status)}</div>`).join('')}</div>` : empty('لا توجد حالات بعد. أرسل طلب إسعاف من حساب المريض.')}</article>`);
    }
  };

  const VIEWS = { patient, paramedic, hospital, bank, researcher };

  /* ---------- الصفحات ---------- */
  function page(name) {
    const u = ST.user(); if (!u) return '';
    const V = VIEWS[u.role];
    let key = name; if (typeof V[key] !== 'function') key = 'home';
    const prev = current; teardown();
    current = { role: u.role, page: key, live: [], mapCtl: null, unit: prev && prev.role === u.role && prev.page === key ? prev.unit : (u.unit || null) };
    const html = V[key](u);
    current.renderedMode = modeOf(u);
    return html;
  }
  function modeOf(u) {
    if (!current) return '';
    if (current.role === 'patient' && current.page === 'ambulance') return patient.ambulanceMode(u);
    if (current.role === 'paramedic') return paramedic.mode(u);
    return '';
  }
  function teardown() { if (current && current.mapCtl) { try { current.mapCtl.destroy(); } catch (e) { /* ignore */ } current.mapCtl = null; } }
  function mount(route, name) {
    if (route !== 'app') { teardown(); current = null; return; }
    const u = ST.user(); if (!u || !current) return;
    const cur = current, key = cur.page, V = VIEWS[u.role];
    if (typeof window.L === 'undefined') { const el = $('#roleMap'); if (el) el.innerHTML = '<div class="empty-sm">تعذر تحميل مكتبة الخريطة.</div>'; }
    else if ($('#roleMap')) {
      if (u.role === 'patient' && key === 'ambulance') patient.ambulanceMount(u, cur);
      else if (u.role === 'paramedic') paramedic.mount(u, cur);
      else if (u.role === 'hospital' && key === 'home') hospital.mount(u, cur);
    }
    const lf = V[key + 'Live']; if (lf) cur.live.push(() => lf(u));
    patch();
  }
  let lastPing = 0;
  function presence(u) {
    if (!u || Date.now() - lastPing < 2500) return;
    if (u.role === 'paramedic') { lastPing = Date.now(); ST.ping('unit:' + ((current && current.unit) || u.unit)); }
    else if (u.role === 'hospital') { lastPing = Date.now(); ST.ping('hospital:' + u.hospitalId); }
  }
  function patch() {
    const u = ST.user(); presence(u);
    const b = document.getElementById('bellCount');
    if (b && u) { const n = ST.unreadCount(u); b.textContent = n; b.classList.toggle('hidden', !n); }
    if (!current || !u) return;
    if (current.renderedMode !== undefined && modeOf(u) !== current.renderedMode) { M.render(); return; }
    current.live.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
    if (current.mapCtl) current.mapCtl.refresh();
  }
  ST.subscribe(patch);

  /* ---------- الأحداث ---------- */
  function startDemoIncident(by) {
    const p = DEMO_POINTS[Math.floor(Math.random() * DEMO_POINTS.length)];
    return ST.createIncident({ patient: { name: 'مريض تجريبي', lat: p[1], lng: p[2] }, complaint: COMPLAINTS[Math.floor(Math.random() * 4)], priority: 'عاجلة', createdBy: by });
  }
  async function onAct(act, el) {
    const u = ST.user(), d = el.dataset;
    switch (act) {
      case 'demo-login': ST.loginAs(d.id); location.hash = '#app/home'; M.render(); break;
      case 'logout': ST.logout(); location.hash = '#home'; M.render(); break;
      case 'notifs': openNotifs(); break;
      case 'goto': M.closeModal(); if (d.link) M.navigate(d.link); break;
      case 'sos': M.navigate('app/ambulance'); break;
      case 'gps':
        if (!navigator.geolocation) { M.toast('المتصفح لا يدعم تحديد الموقع'); break; }
        navigator.geolocation.getCurrentPosition(p => setPick(current, p.coords.latitude, p.coords.longitude, 'موقعك الحالي (GPS)'), () => M.toast('تعذر تحديد الموقع. اختر على الخريطة.'), { timeout: 8000 });
        break;
      case 'cancel-inc': if (ST.cancelIncident(d.id)) M.toast('أُلغي الطلب'); break;
      case 'accept': ST.acceptIncident(d.id); break;
      case 'onscene': ST.markOnScene(d.id); break;
      case 'transport': ST.startTransport(d.id); break;
      case 'demo-incident': { const un = current.unit || u.unit; const r = await startDemoIncident('demo'); if (r.error) M.toast(r.error); else { const inc = r.incident; if (inc.unitId !== un) M.toast('خُصّصت وحدة أخرى (الأقرب): ' + inc.unitId); } break; }
      case 'bed': { const c = ST.hosp(u.hospitalId); const k = d.k === 'er' ? 'erFree' : 'icuFree'; ST.setBeds(u.hospitalId, { [k]: c[k] + Number(d.d) }); break; }
      case 'svc': ST.setService(u.hospitalId, d.k, d.v); M.toast('تم تحديث الخدمة'); break;
      case 'stock': ST.adjustStock(u.bankId, d.g, Number(d.d)); break;
      case 'bank': { const r = ST.bankAction(d.id, d.a); if (r.error) M.toast(r.error); break; }
      case 'export': exportData(d.k); break;
      case 'view-record': openRecord(u); break;
      case 'send-amend': { const ta = document.getElementById('amendText'); if (!ta) break;
        const v = ta.value.trim(); if (v.length < 5) { M.toast('اكتب وصفًا أوضح'); break; }
        ST.requestRecordAmendment(u.id, d.rid || '', v); M.closeModal(); M.toast('أُرسل طلب التعديل إلى الجهة الطبية'); break; }
      case 'clear-receipt': { receiptData = null; const fi = document.getElementById('bReceipt'); if (fi) fi.value = '';
        const bx = document.getElementById('receiptPrev'); if (bx) { bx.className = 'receipt-prev empty-sm'; bx.textContent = 'لم تُرفق صورة بعد — اختياري، لكنه يسرّع الموافقة.'; } break; }
      case 'amend-record': openAmend(u, d.rid || ''); break;
      case 'fill': { const el2 = document.getElementById(d.t); if (el2) { el2.value = ST.profile(u.id)[d.k] || ''; M.toast('أُدرجت بياناتك'); } break; }
      case 'view-receipt': { const r = ST.get().bloodRequests.find(x => x.id === d.id);
        if (r && r.receipt) M.modal('الوصل المرفق — ' + r.id, `<img src="${r.receipt}" alt="صورة الوصل المرفقة بالطلب" style="width:100%;border-radius:12px">`); break; }
    }
  }
  function exportData(k) {
    const db = M.getDb();
    if (k === 'json') download('marfaq-data.json', JSON.stringify(db, null, 2), 'application/json');
    else if (k === 'hosp-csv') {
      const cols = ['Hospital ID', 'Hospital Name', 'Hospital Name (English)', 'Type', 'Governorate', 'City', 'Area', 'Address', 'Phone', 'Latitude', 'Longitude', 'Emergency Department', 'Is Demo', 'Duplicate Of', 'Needs Review'];
      download('marfaq-hospitals.csv', toCsv([cols, ...db.hospitals.map(h => cols.map(c => h[c]))]), 'text/csv');
    } else if (k === 'inc-csv') {
      download('marfaq-incidents-demo.csv', toCsv([['id', 'priority', 'response_sec', 'on_scene_sec', 'transport_sec', 'hospital', 'hour'], ...ST.get().history.map(x => [x.id, x.priority, x.responseSec, x.onSceneSec, x.transportSec, x.hospitalId, x.hour])]), 'text/csv');
    }
    M.toast('تم التصدير (بيانات تجريبية للأداء)');
  }
  async function onForm(kind, f) {
    const u = ST.user(), fd = Object.fromEntries(new FormData(f).entries());
    if (kind === 'login') {
      const a = ST.login(fd.u || '', fd.p || '');
      if (!a) { const e = document.getElementById('lgErr'); if (e) e.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة.'; return; }
      location.hash = '#app/home'; M.render(); return;
    }
    if (!u) return;
    if (kind === 'ambulance') {
      if (!pick) { M.toast('حدّد موقع المريض أولًا (الخريطة أو GPS أو موقع تجريبي)'); return; }
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'جارٍ حساب المسار…';
      const comp = fd.complaint === 'أخرى' ? (String(fd.complaintOther || '').trim() || 'أخرى') : fd.complaint;
      const med = fd.attachRecord ? ST.medSummary(u.id) : null;
      const r = await ST.createIncident({
        patient: { name: fd.fullName || u.name, motherName: fd.motherName || '', lat: pick.lat, lng: pick.lng, forSelf: !!fd.forSelf },
        complaint: comp, priority: fd.priority, createdBy: u.id, med });
      if (r.error) { M.toast(r.error); btn.disabled = false; btn.textContent = 'إرسال طلب الإسعاف'; return; }
      M.toast('تم إرسال الطلب'); M.render();
    } else if (kind === 'blood') {
      ST.createBloodRequest({ source: u.role === 'patient' ? 'patient' : 'hospital', patientName: fd.patientName, hospitalId: u.role === 'hospital' ? u.hospitalId : fd.hospitalId,
        bankId: fd.bankId, group: fd.group, product: fd.product, units: fd.units, priority: fd.priority, note: fd.note, createdBy: u.id, receipt: receiptData });
      receiptData = null;
      M.toast('أُرسل الطلب إلى المصرف');
    } else if (kind === 'profile') {
      ST.setProfile(u.id, { fullName: fd.fullName, motherName: fd.motherName, age: fd.age, idNumber: fd.idNumber,
        bloodGroup: fd.bloodGroup, conditions: fd.conditions, medications: fd.medications, allergies: fd.allergies });
      M.toast('حُفظت معلوماتك');
    } else if (kind === 'campaign') {
      ST.startCampaign(u.bankId, fd.group, fd.target); M.toast('أُطلق النداء');
    }
  }
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) onAct(el.dataset.act, el); });
  document.addEventListener('submit', (e) => { const f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); onForm(f.dataset.form, f); } });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'demoPoint' && t.value !== '' && current && current.mapCtl) { const p = DEMO_POINTS[Number(t.value)]; setPick(current, p[1], p[2], 'موقع تجريبي: ' + p[0]); current.mapCtl.map.setView([p[1], p[2]], 14); }
    else if (t.dataset && t.dataset.bankSync !== undefined) { const f = t.closest('form'), b = f.querySelector('[name=bankId]'); b.innerHTML = bankOptions(t.value, b.value); }
    else if (t.dataset && t.dataset.actChange === 'unit' && current) { current.unit = t.value; M.render(); }
    else if (t.dataset && t.dataset.actChange === 'divert') { const u = ST.user(); ST.setBeds(u.hospitalId, { divert: t.checked }); }
    else if (t.dataset && t.dataset.actChange === 'complaint') {
      const w = document.getElementById('otherWrap'); if (w) { w.classList.toggle('hidden', t.value !== 'أخرى'); if (t.value === 'أخرى') document.getElementById('aOther')?.focus(); }
    }
    else if (t.dataset && t.dataset.actChange === 'self') {
      const u = ST.user(), p = ST.profile(u.id), on = t.checked;
      const n = document.getElementById('aName'), m = document.getElementById('aMother'), at = document.getElementById('aAttach');
      if (on) { if (n) n.value = p.fullName || u.name; if (m) m.value = p.motherName || ''; if (at) at.checked = true; }
      else { if (n) n.value = ''; if (m) m.value = ''; if (at) at.checked = false; }
      const box = document.getElementById('attachPreview'); if (box) box.classList.toggle('hidden', !on);
    }
    else if (t.dataset && t.dataset.actChange === 'receipt') { readReceipt(t); }
  });

  /* ---------- السجل الطبي ---------- */
  function openRecord(u) {
    const p = ST.profile(u.id), recs = ST.records(u.id);
    const line = (l, v) => `<div class="rec-line"><span>${l}</span><b>${esc(v || 'غير مسجّل')}</b></div>`;
    M.modal('السجل الطبي والتاريخ المرضي', `
      <div class="rec-head">${line('الاسم الثلاثي', p.fullName)}${line('اسم الأم', p.motherName)}${line('العمر', p.age)}${line('فصيلة الدم', p.bloodGroup)}${line('الأمراض المزمنة', p.conditions)}${line('الأدوية', p.medications)}${line('الحساسية', p.allergies)}</div>
      <h4 class="rec-h">التاريخ المرضي</h4>
      ${recs.length ? `<ol class="rec-list">${recs.map(r => `<li><div class="rec-top"><b>${esc(r.title)}</b><time>${esc(r.date)}</time></div><div class="rec-fac">${esc(r.facility)}</div><p>${esc(r.detail)}</p><button class="link" data-act="amend-record" data-rid="${esc(r.id)}">طلب تعديل على هذا السجل</button></li>`).join('')}</ol>` : '<div class="empty-sm">لا يوجد تاريخ مرضي مسجّل.</div>'}
      <div class="notice">السجل الطبي لا يُعدَّل من هنا — تحدّثه الجهة الطبية. إن وجدت خطأ، ارفع طلب تعديل وسيصل إلى إدارة المستشفى.</div>
      <div class="modal-actions"><button class="btn btn-secondary" data-act="amend-record">طلب تعديل عام</button></div>`);
  }
  function openAmend(u, rid) {
    M.closeModal();
    setTimeout(() => {
      M.modal('طلب تعديل على السجل الطبي', `<p class="source-note">${rid ? 'السجل: ' + esc(rid) : 'طلب عام على السجل الطبي'}</p>
        <label class="field-l" for="amendText">ما الخطأ أو التعديل المطلوب؟</label><textarea id="amendText" rows="4" placeholder="مثال: الدواء المذكور توقفت عنه منذ ثلاثة أشهر"></textarea>
        <div class="modal-actions"><button class="btn btn-primary" id="sendAmend" data-act="send-amend" data-rid="${esc(rid)}">إرسال الطلب</button></div>`);
    }, 60);
  }

  /* ---------- رفع صورة الوصل (تُصغَّر قبل الحفظ) ---------- */
  let receiptData = null;
  function readReceipt(input) {
    const box = document.getElementById('receiptPrev');
    const file = input.files && input.files[0];
    if (!file) { receiptData = null; if (box) { box.className = 'receipt-prev empty-sm'; box.textContent = 'لم تُرفق صورة بعد — اختياري، لكنه يسرّع الموافقة.'; } return; }
    if (!/^image\//.test(file.type)) { M.toast('اختر ملف صورة'); input.value = ''; return; }
    if (box) { box.className = 'receipt-prev empty-sm'; box.textContent = 'جارٍ تجهيز الصورة…'; }
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 700, sc = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        try { receiptData = c.toDataURL('image/jpeg', 0.7); } catch (e) { receiptData = null; }
        if (box) {
          if (receiptData) { box.className = 'receipt-prev'; box.innerHTML = `<img src="${receiptData}" alt="معاينة الوصل"><button type="button" class="btn btn-ghost btn-sm" data-act="clear-receipt">إزالة</button>`; }
          else { box.className = 'receipt-prev empty-sm'; box.textContent = 'تعذّر تجهيز الصورة.'; }
        }
      };
      img.onerror = () => { if (box) { box.className = 'receipt-prev empty-sm'; box.textContent = 'تعذّر قراءة الصورة.'; } };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  window.MARFAQApp = { loginPage, page, mount, navItems, accountChip, roleCards };
})();
