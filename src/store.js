/* مَرفَق — المخزن المشترك (Store)
   يربط كل الأدوار ببعضها عبر localStorage: حوادث الإسعاف، طلبات الدم، المخزون، الحملات، الإشعارات.
   الجلسة (من سجّل الدخول) محفوظة في sessionStorage لكل تبويب، لذلك يمكنك فتح تبويبين بدورين مختلفين
   ورؤية التغييرات تنتقل بينهما مباشرة. كل البيانات هنا تجريبية ولا تمثل منشآت أو مرضى حقيقيين. */
(() => {
  'use strict';

  const KEY = 'marfaq_store_v3';
  const SKEY = 'marfaq_session_v3';
  const BLOODS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
  const AUTO_ACCEPT_MS = 8000;      // وضع العرض: قبول تلقائي إذا لم يقبل مسعف
  const DWELL_SEC = 240;            // زمن البقاء عند المريض (ثوانٍ حقيقية)
  const CLOSE_AFTER_MS = 90000;     // إغلاق الحالة بعد الوصول
  const SPEEDS = [1, 6, 12, 30];
  // مكوّنات الدم — الطلب لم يعد «وحدات» فقط
  const BLOOD_PRODUCTS = ['دم كامل', 'كريات حمر مركّزة', 'بلازما', 'صفائح دموية', 'راسب بردي (كرايو)'];

  const ACCOUNTS = [
    { id: 'patient', username: 'patient', password: 'demo123', role: 'patient', name: 'علي حسين', title: 'مريض / مواطن',
      blurb: 'اطلب إسعافًا وتتبّعه، واطلب دمًا من أقرب مصرف' },
    { id: 'paramedic', username: 'paramedic', password: 'demo123', role: 'paramedic', name: 'كرار الساعدي', title: 'مسعف', unit: 'AMB-01',
      blurb: 'استقبل البلاغات، حدّث حالتك، وانقل المريض' },
    { id: 'hospital', username: 'hospital', password: 'demo123', role: 'hospital', name: 'إدارة مستشفى الأمل', title: 'إدارة المستشفى', hospitalId: 'DEMO-001',
      blurb: 'راقب الإسعاف القادم، السعة، الخدمات، وطلبات الدم' },
    { id: 'bank', username: 'bank', password: 'demo123', role: 'bank', name: 'مصرف الدم — الكرخ', title: 'مصرف الدم', bankId: 'DEMO-F001',
      blurb: 'أدر المخزون، راجع الطلبات، وأطلق نداءات المتبرعين' },
    { id: 'researcher', username: 'researcher', password: 'demo123', role: 'researcher', name: 'د. سارة العبيدي', title: 'باحث',
      blurb: 'حلّل جودة البيانات وزمن الاستجابة وصدّر البيانات', disabled: true }
  ];

  const UNIT_SEED = [
    { id: 'AMB-01', name: 'وحدة الكرخ', base: [33.3120, 44.3700] },
    { id: 'AMB-02', name: 'وحدة الرصافة', base: [33.3400, 44.4300] },
    { id: 'AMB-03', name: 'وحدة الأعظمية', base: [33.3750, 44.3650] },
    { id: 'AMB-04', name: 'وحدة الكاظمية', base: [33.3800, 44.3400] },
    { id: 'AMB-05', name: 'وحدة الدورة', base: [33.2700, 44.3700] },
    { id: 'AMB-06', name: 'وحدة الزيونة', base: [33.3300, 44.4560] }
  ];

  const subs = new Set();
  let mem = null;
  let memSession = null;

  /* ---------- أدوات ---------- */
  const hashStr = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  const toRad = (n) => n * Math.PI / 180;
  function distM(a, b) {
    const R = 6371000, dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  const now = () => Date.now();

  /* ---------- التهيئة والحفظ ---------- */
  function seed() {
    const t = now();
    const R = rng(7);
    const hospitals = ['DEMO-001', 'DEMO-002', 'DEMO-003', 'DEMO-004', 'DEMO-005', 'DEMO-006', 'DEMO-009', 'DEMO-010', 'DEMO-011', 'DEMO-012'];
    const history = [];
    for (let i = 0; i < 90; i++) {
      const pr = R();
      const priority = pr < 0.22 ? 'حرجة' : pr < 0.62 ? 'عاجلة' : 'متوسطة';
      const base = priority === 'حرجة' ? 300 : priority === 'عاجلة' ? 420 : 560;
      history.push({
        id: 'H-' + (i + 1), createdAt: t - Math.floor(R() * 30 * 86400000), priority,
        responseSec: Math.round(base + R() * 420 + (R() < 0.12 ? 420 : 0)),
        onSceneSec: Math.round(120 + R() * 240),
        transportSec: Math.round(300 + R() * 720),
        hospitalId: hospitals[Math.floor(R() * hospitals.length)],
        hour: Math.floor(R() * 24)
      });
    }
    return {
      v: 3, seq: 1000, settings: { speed: 12, autoAccept: true, preferOnline: true },
      units: UNIT_SEED.map(u => ({ ...u, pos: u.base.slice(), status: 'free', incidentId: null })),
      incidents: [], history, bloodRequests: [], campaigns: [], inventory: {}, hospitalState: {}, notifications: [], reports: [],
      profiles: {
        patient: {
          fullName: 'علي حسين كاظم الجبوري', motherName: 'زينب محمد عبد',
          age: 34, idNumber: 'DEMO-19920415', bloodGroup: 'O+',
          conditions: 'ربو شعبي · ارتفاع ضغط الدم',
          medications: 'سالبوتامول بخاخ عند اللزوم · أملوديبين 5 ملغم يوميًا',
          allergies: 'حساسية من البنسلين'
        }
      },
      records: {
        patient: [
          { id: 'MR-3', date: '2026-11-02', title: 'مراجعة طوارئ — نوبة ربو متوسطة', facility: 'مستشفى الأمل التجريبي',
            detail: 'استجاب للبخاخ والأوكسجين. خرج بعد 4 ساعات بحالة مستقرة. أُوصي بمتابعة الصدرية.' },
          { id: 'MR-2', date: '2026-06-18', title: 'عملية استئصال الزائدة الدودية', facility: 'مستشفى النور التجريبي',
            detail: 'تخدير عام بلا مضاعفات. خرج في اليوم الثاني بعد العملية.' },
          { id: 'MR-1', date: '2025-12-09', title: 'تشخيص ارتفاع ضغط الدم', facility: 'مركز المنصور التجريبي الطبي',
            detail: 'بدء العلاج بأملوديبين 5 ملغم. ضغط عند التشخيص 158/96.' }
        ]
      },
      recordRequests: []
    };
  }
  function load() {
    if (mem) return mem;
    try { const raw = localStorage.getItem(KEY); if (raw) { mem = JSON.parse(raw); if (mem.v === 3) return mem; } } catch (e) { /* ignore */ }
    mem = seed(); persist(); return mem;
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* storage full or blocked */ } }
  function emit(type) { subs.forEach(fn => { try { fn(type); } catch (e) { console.error(e); } }); }
  function save() { persist(); emit('change'); }
  function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
  window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { try { mem = JSON.parse(e.newValue); applyOverrides(); emit('change'); } catch (err) { /* ignore */ } } });
  function reset() { mem = seed(); applyOverrides(); save(); }
  const S = () => load();

  /* ---------- الحضور: من هو متصل الآن (مفتاح منفصل حتى لا يُكتب فوق الحالة الرئيسية) ---------- */
  const PKEY = 'marfaq_presence_v3';
  function ping(key) { try { const o = JSON.parse(localStorage.getItem(PKEY) || '{}'); o[key] = now(); localStorage.setItem(PKEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
  function online(key) { try { const o = JSON.parse(localStorage.getItem(PKEY) || '{}'); return now() - (o[key] || 0) < 6000; } catch (e) { return false; } }
  const preferOnline = () => S().settings.preferOnline !== false;

  /* ---------- الحسابات (لكل تبويب) ---------- */
  function sget() { try { return sessionStorage.getItem(SKEY); } catch (e) { return memSession; } }
  function sset(v) { try { if (v) sessionStorage.setItem(SKEY, v); else sessionStorage.removeItem(SKEY); } catch (e) { memSession = v; } }
  const liveAccounts = () => ACCOUNTS.filter(a => !a.disabled);
  function user() { const id = sget(); const a = ACCOUNTS.find(x => x.id === id); return a && !a.disabled ? a : null; }
  function login(username, password) {
    const a = liveAccounts().find(x => x.username === String(username).trim().toLowerCase() && x.password === password);
    if (!a) return null; sset(a.id); emit('session'); return a;
  }
  function loginAs(id) { const a = liveAccounts().find(x => x.id === id); if (!a) return null; sset(a.id); emit('session'); return a; }
  function logout() { sset(null); emit('session'); }
  function keysOf(u) {
    if (!u) return [];
    const k = ['all', 'role:' + u.role, 'user:' + u.id];
    if (u.hospitalId) k.push('hospital:' + u.hospitalId);
    if (u.bankId) k.push('bank:' + u.bankId);
    if (u.unit) k.push('unit:' + u.unit);
    return k;
  }

  /* ---------- الإشعارات ---------- */
  function notify(to, title, body, link) {
    const s = S();
    s.notifications.unshift({ id: 'N-' + (++s.seq), to, title, body, link: link || '', ts: now(), readBy: [] });
    if (s.notifications.length > 200) s.notifications.length = 200;
  }
  function myNotifications(u) {
    const k = keysOf(u || user());
    return S().notifications.filter(n => k.includes(n.to));
  }
  function unreadCount(u) { u = u || user(); if (!u) return 0; return myNotifications(u).filter(n => !n.readBy.includes(u.id)).length; }
  function markAllRead(u) { u = u || user(); if (!u) return; myNotifications(u).forEach(n => { if (!n.readBy.includes(u.id)) n.readBy.push(u.id); }); save(); }

  /* ---------- المستشفيات والمصارف (من قاعدة البيانات + حالة المحاكاة) ---------- */
  let DB = null;
  const SERVICE_KEYS = ['Emergency Department', 'ICU', 'Operating Rooms', 'Anesthesia Services', 'Internal Medicine', 'General Surgery', 'Obstetrics & Gynecology', 'Pediatrics', 'Cardiology', 'Laboratory', 'Blood Transfusion/Blood Bank', 'Pharmacy'];
  let ORIG = {};
  function setDb(db) {
    DB = db; ORIG = {};
    db.hospitals.forEach(h => { const o = {}; SERVICE_KEYS.forEach(k => { o[k] = h[k]; }); ORIG[h['Hospital ID']] = o; });
    applyOverrides();
  }
  const demoHospitals = () => (DB ? DB.hospitals.filter(h => h['Is Demo'] && h.Latitude != null) : []);
  const banks = () => (DB ? DB.facilities.filter(f => f['Is Demo'] && /مصرف/.test(f.Type || '') && f.Latitude != null) : []);
  const hospitalById = (id) => DB?.hospitals.find(h => h['Hospital ID'] === id) || null;
  const bankById = (id) => DB?.facilities.find(f => f['Facility ID'] === id) || null;
  const hpos = (h) => [h.Latitude, h.Longitude];

  function hosp(id) {
    const s = S();
    if (!s.hospitalState[id]) {
      const R = rng(hashStr(id));
      const erTotal = 10 + Math.floor(R() * 14), icuTotal = 4 + Math.floor(R() * 8);
      s.hospitalState[id] = {
        erTotal, erFree: Math.max(1, Math.floor(erTotal * (0.3 + R() * 0.5))),
        icuTotal, icuFree: Math.max(0, Math.floor(icuTotal * (0.2 + R() * 0.6))),
        admitted: 0, services: {}, divert: false
      };
    }
    return s.hospitalState[id];
  }
  function applyOverrides() {
    if (!DB) return;
    const st = S().hospitalState;
    DB.hospitals.forEach(h => {
      const id = h['Hospital ID'], base = ORIG[id];
      if (base) SERVICE_KEYS.forEach(k => { h[k] = base[k]; });
      const o = st[id]?.services;
      if (o) Object.keys(o).forEach(k => { h[k] = o[k]; });
    });
  }
  function setBeds(id, patch) {
    const h = hosp(id);
    ['erFree', 'icuFree'].forEach(k => { if (patch[k] != null) h[k] = Math.max(0, Math.min(patch[k], k === 'erFree' ? h.erTotal : h.icuTotal)); });
    if (patch.divert != null) h.divert = !!patch.divert;
    save();
  }
  function setService(id, key, val) {
    hosp(id).services[key] = val;
    const h = hospitalById(id); if (h) h[key] = val;
    save();
  }

  function ensureBank(id) {
    const s = S();
    if (!s.inventory[id]) {
      const R = rng(hashStr(id));
      const inv = {}; BLOODS.forEach(b => { inv[b] = Math.floor((b.endsWith('-') ? 1 : 6) + R() * (b.endsWith('-') ? 6 : 22)); });
      s.inventory[id] = inv;
    }
    return s.inventory[id];
  }
  function adjustStock(bankId, group, delta) {
    const inv = ensureBank(bankId); inv[group] = Math.max(0, (inv[group] || 0) + delta); save();
  }
  function stockLevel(n) { return n >= 10 ? 'good' : n >= 5 ? 'low' : 'critical'; }

  /* ---------- المسارات ---------- */
  function decimate(pts, max) {
    if (pts.length <= max) return pts;
    const step = (pts.length - 1) / (max - 1), out = [];
    for (let i = 0; i < max; i++) out.push(pts[Math.round(i * step)]);
    return out;
  }
  function mkLeg(pts, dur, src) {
    pts = decimate(pts, 140);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + distM(pts[i - 1], pts[i]));
    const dist = cum[cum.length - 1];
    return { pts, cum, dist, durSec: Math.max(30, dur || dist / 8.3), src };
  }
  function estimateLeg(a, b) {
    // بديل عند تعذر خدمة الطرق: مسار على شكل شبكة شوارع (زاوية قائمة) بسرعة متوسطة 30 كم/س
    const corner = [a[0], b[1]];
    const seg = (p, q, n) => Array.from({ length: n + 1 }, (_, i) => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]);
    const pts = [...seg(a, corner, 12), ...seg(corner, b, 12).slice(1)];
    const leg = mkLeg(pts, 0, 'estimate');
    leg.durSec = Math.max(30, leg.dist / 8.3);
    return leg;
  }
  async function getRoute(a, b) {
    const url = `https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 3500);
      const r = await fetch(url, { signal: ctl.signal }); clearTimeout(to);
      if (!r.ok) throw new Error('osrm ' + r.status);
      const j = await r.json(); const rt = j.routes && j.routes[0];
      if (!rt) throw new Error('no route');
      return mkLeg(rt.geometry.coordinates.map(c => [c[1], c[0]]), rt.duration, 'osrm');
    } catch (e) { return estimateLeg(a, b); }
  }
  function legAt(leg, d) {
    if (d <= 0) return { pos: leg.pts[0], idx: 0 };
    if (d >= leg.dist) return { pos: leg.pts[leg.pts.length - 1], idx: leg.pts.length - 1 };
    let i = 1; while (i < leg.cum.length && leg.cum[i] < d) i++;
    const f = (d - leg.cum[i - 1]) / ((leg.cum[i] - leg.cum[i - 1]) || 1);
    const p = leg.pts[i - 1], q = leg.pts[i];
    return { pos: [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], idx: i - 1 };
  }

  /* ---------- حوادث الإسعاف ---------- */
  const STATUS_LABEL = {
    requested: 'تم استلام الطلب', assigned: 'بانتظار قبول المسعف', en_route: 'الإسعاف في الطريق إليك',
    on_scene: 'المسعف عند المريض', transporting: 'جارٍ نقلك إلى المستشفى', arrived: 'وصلت إلى المستشفى',
    closed: 'اكتملت الحالة', cancelled: 'أُلغي الطلب'
  };
  const ACTIVE = ['requested', 'assigned', 'en_route', 'on_scene', 'transporting', 'arrived'];
  const isActive = (i) => ACTIVE.includes(i.status);
  const logLine = (inc, txt, t) => inc.timeline.push({ t: t || now(), txt });

  function pickHospital(p) {
    const list = demoHospitals().filter(h => h['Emergency Department'] === 'YES' && !hosp(h['Hospital ID']).divert);
    const withBeds = list.filter(h => hosp(h['Hospital ID']).erFree > 0);
    let pool = withBeds.length ? withBeds : list;
    if (preferOnline()) { const on = pool.filter(h => online('hospital:' + h['Hospital ID'])); if (on.length) pool = on; }
    return pool.sort((a, b) => distM(p, hpos(a)) - distM(p, hpos(b)))[0] || null;
  }
  function pickUnit(p) {
    let free = S().units.filter(u => u.status === 'free');
    if (preferOnline()) { const on = free.filter(u => online('unit:' + u.id)); if (on.length) free = on; }
    return free.sort((a, b) => distM(p, a.pos) - distM(p, b.pos))[0] || null;
  }

  async function createIncident({ patient, complaint, priority, createdBy, med }) {
    const s = S();
    const p = [patient.lat, patient.lng];
    const unit = pickUnit(p);
    if (!unit) return { error: 'لا توجد وحدة إسعاف متاحة حاليًا. حاول بعد قليل.' };
    const h = pickHospital(p);
    if (!h) return { error: 'لا توجد مستشفى طوارئ متاحة في البيانات.' };
    const [l1, l2] = await Promise.all([getRoute(unit.pos, p), getRoute(p, hpos(h))]);
    // أعد التحقق بعد الانتظار الشبكي
    const u2 = s.units.find(u => u.id === unit.id);
    if (u2.status !== 'free') return { error: 'تم تخصيص الوحدة لحالة أخرى. أعد المحاولة.' };
    const t = now();
    const inc = {
      id: 'INC-' + (++s.seq), createdAt: t, createdBy: createdBy || 'guest', patient, complaint: complaint || '', priority: priority || 'عاجلة',
      med: med || null,
      unitId: unit.id, unitStart: unit.pos.slice(), hospitalId: h['Hospital ID'], status: 'assigned', assignedAt: t,
      speed: s.settings.speed, legs: { toPatient: l1, toHospital: l2 }, routeSource: l1.src === 'osrm' && l2.src === 'osrm' ? 'osrm' : 'estimate',
      timeline: [{ t, txt: 'تم استلام الطلب وتحديد الموقع' }, { t, txt: `تم تخصيص ${unit.name}${preferOnline() && online('unit:' + unit.id) ? ' (طاقم متصل)' : ' (الأقرب)'}` }]
    };
    s.incidents.unshift(inc);
    u2.status = 'busy'; u2.incidentId = inc.id;
    notify('unit:' + unit.id, 'بلاغ جديد — ' + inc.priority, `${inc.id}: ${patient.name || 'مريض'} · ${complaint || 'بدون وصف'}${med ? ' · مرفق سجل طبي' : ''}`, 'app/home');
    notify('hospital:' + inc.hospitalId, 'إسعاف متوجه إليكم', `${inc.id} · ${inc.priority} · وصول تقديري ${Math.round((l1.durSec + DWELL_SEC + l2.durSec) / 60)} دقيقة`, 'app/home');
    save();
    return { incident: inc };
  }
  function acceptIncident(id, by) {
    const inc = S().incidents.find(i => i.id === id); if (!inc || inc.status !== 'assigned') return;
    inc.status = 'en_route'; inc.acceptedAt = now(); logLine(inc, by === 'auto' ? 'قُبل البلاغ تلقائيًا (وضع العرض)' : 'قبل المسعف البلاغ وانطلق');
    notify('user:' + inc.createdBy, 'الإسعاف في الطريق', `الوحدة ${inc.unitId} انطلقت إليك.`, 'app/ambulance');
    save();
  }
  function markOnScene(id) {
    const inc = S().incidents.find(i => i.id === id); if (!inc || inc.status !== 'en_route') return;
    inc.status = 'on_scene'; inc.sceneAt = now(); logLine(inc, 'وصل المسعف إلى موقع المريض');
    notify('user:' + inc.createdBy, 'المسعف وصل', 'المسعف عندك الآن.', 'app/ambulance'); save();
  }
  function startTransport(id) {
    const inc = S().incidents.find(i => i.id === id); if (!inc || inc.status !== 'on_scene') return;
    inc.status = 'transporting'; inc.transportAt = now(); logLine(inc, 'بدأ نقل المريض إلى المستشفى');
    notify('hospital:' + inc.hospitalId, 'المريض في الطريق إليكم', `${inc.id} · وصول خلال ${Math.round(inc.legs.toHospital.durSec / 60)} دقيقة تقريبًا`, 'app/home'); save();
  }
  function cancelIncident(id) {
    const s = S(); const inc = s.incidents.find(i => i.id === id);
    if (!inc || !['assigned', 'en_route'].includes(inc.status)) return false;
    inc.status = 'cancelled'; logLine(inc, 'أُلغي الطلب');
    freeUnit(inc.unitId, null);
    notify('unit:' + inc.unitId, 'أُلغي البلاغ', inc.id, 'app/home'); save(); return true;
  }
  function freeUnit(unitId, pos) {
    const u = S().units.find(x => x.id === unitId); if (!u) return;
    u.status = 'free'; u.incidentId = null; if (pos) u.pos = pos.slice();
  }

  function incView(inc, t) {
    t = t || now();
    const sp = inc.speed || 1, L1 = inc.legs.toPatient, L2 = inc.legs.toHospital;
    const el = (t0) => Math.max(0, (t - t0) / 1000 * sp);
    const patientPos = [inc.patient.lat, inc.patient.lng];
    const hosp_ = hospitalById(inc.hospitalId); const hp = hosp_ ? hpos(hosp_) : L2.pts[L2.pts.length - 1];
    const v = { status: inc.status, label: STATUS_LABEL[inc.status], pos: inc.unitStart, etaSec: 0, etaHospitalSec: 0, remainM: 0, leg: null, frac: 0, trail: [], rest: [] };
    const totalAfterScene = DWELL_SEC + L2.durSec;
    if (inc.status === 'requested' || inc.status === 'assigned') {
      v.pos = inc.unitStart; v.etaSec = L1.durSec; v.etaHospitalSec = L1.durSec + totalAfterScene; v.leg = 'toPatient'; v.remainM = L1.dist; v.rest = L1.pts;
    } else if (inc.status === 'en_route') {
      const sec = el(inc.acceptedAt), f = Math.min(1, sec / L1.durSec), r = legAt(L1, f * L1.dist);
      v.pos = r.pos; v.etaSec = Math.max(0, L1.durSec - sec); v.etaHospitalSec = v.etaSec + totalAfterScene; v.leg = 'toPatient'; v.frac = f;
      v.remainM = L1.dist * (1 - f); v.trail = [...L1.pts.slice(0, r.idx + 1), r.pos]; v.rest = [r.pos, ...L1.pts.slice(r.idx + 1)];
    } else if (inc.status === 'on_scene') {
      const dw = el(inc.sceneAt);
      v.pos = patientPos; v.etaSec = 0; v.etaHospitalSec = Math.max(0, DWELL_SEC - dw) + L2.durSec; v.leg = 'toHospital'; v.remainM = L2.dist; v.rest = L2.pts; v.trail = L1.pts;
    } else if (inc.status === 'transporting') {
      const sec = el(inc.transportAt), f = Math.min(1, sec / L2.durSec), r = legAt(L2, f * L2.dist);
      v.pos = r.pos; v.etaHospitalSec = Math.max(0, L2.durSec - sec); v.leg = 'toHospital'; v.frac = f; v.remainM = L2.dist * (1 - f);
      v.trail = [...L2.pts.slice(0, r.idx + 1), r.pos]; v.rest = [r.pos, ...L2.pts.slice(r.idx + 1)];
    } else { v.pos = hp; v.trail = L2.pts; }
    v.totalFrac = (() => {
      const tot = L1.durSec + DWELL_SEC + L2.durSec;
      let done = 0;
      if (inc.status === 'en_route') done = v.frac * L1.durSec;
      else if (inc.status === 'on_scene') done = L1.durSec + Math.min(DWELL_SEC, el(inc.sceneAt));
      else if (inc.status === 'transporting') done = L1.durSec + DWELL_SEC + v.frac * L2.durSec;
      else if (['arrived', 'closed'].includes(inc.status)) done = tot;
      return Math.min(1, done / tot);
    })();
    return v;
  }

  /* ---------- دم ---------- */
  function createBloodRequest({ source, patientName, hospitalId, bankId, group, product, units, priority, note, createdBy, receipt }) {
    const s = S(); const t = now();
    const r = {
      id: 'BR-' + (++s.seq), createdAt: t, createdBy, source, patientName: patientName || 'مريض', hospitalId: hospitalId || null,
      bankId, group, product: product || BLOOD_PRODUCTS[0], units: Number(units) || 1, priority: priority || 'عاجلة', note: note || '',
      receipt: receipt || null, status: 'pending', campaignId: null,
      timeline: [{ t, txt: 'تم إرسال الطلب إلى المصرف' }]
    };
    s.bloodRequests.unshift(r);
    const b = bankById(bankId);
    notify('bank:' + bankId, 'طلب دم جديد — ' + r.priority, `${r.id}: ${r.group} · ${r.product} · ${r.units} وحدات${r.receipt ? ' · مرفق وصل' : ''}`, 'app/requests');
    if (hospitalId && source === 'patient') notify('hospital:' + hospitalId, 'طلب دم لمريض', `${r.id}: ${r.group} · ${r.units} وحدات من ${b?.['Facility Name'] || 'المصرف'}`, 'app/blood');
    save(); return r;
  }
  function bankAction(id, action) {
    const s = S(); const r = s.bloodRequests.find(x => x.id === id); if (!r) return { error: 'الطلب غير موجود' };
    const inv = ensureBank(r.bankId); const t = now();
    if (action === 'approve') {
      if ((inv[r.group] || 0) < r.units) return { error: `المخزون غير كافٍ (${inv[r.group] || 0} من ${r.units}). استخدم «نحتاج متبرعين».` };
      inv[r.group] -= r.units; r.status = 'approved'; r.timeline.push({ t, txt: 'تمت الموافقة وحجز الوحدات' });
    } else if (action === 'ready') { r.status = 'ready'; r.timeline.push({ t, txt: 'الوحدات جاهزة للاستلام / قيد التوصيل' }); }
    else if (action === 'reject') { r.status = 'rejected'; r.timeline.push({ t, txt: 'رُفض الطلب من المصرف' }); }
    else if (action === 'needs_donors') {
      r.status = 'needs_donors';
      const c = { id: 'C-' + (++s.seq), bankId: r.bankId, group: r.group, target: r.units + 3, startedAt: t, status: 'active', requestId: r.id, speed: 6 };
      s.campaigns.unshift(c); r.campaignId = c.id; r.timeline.push({ t, txt: 'أُطلق نداء للمتبرعين' });
    } else if (action === 'delivered') { r.status = 'delivered'; r.timeline.push({ t, txt: 'تم التسليم' }); }
    notifyRequestParties(r, action); save(); return { ok: true };
  }
  function notifyRequestParties(r, action) {
    const txt = { approve: 'تمت الموافقة على طلبك', ready: 'الدم جاهز', reject: 'رُفض الطلب', needs_donors: 'نبحث عن متبرعين لطلبك', delivered: 'تم التسليم' }[action];
    if (!txt) return;
    notify('user:' + r.createdBy, `${r.id}: ${txt}`, `${r.group} · ${r.units} وحدات`, r.source === 'hospital' ? 'app/blood' : 'app/blood');
    if (r.hospitalId) notify('hospital:' + r.hospitalId, `${r.id}: ${txt}`, `${r.group} · ${r.units} وحدات`, 'app/blood');
  }
  function campaignView(c, t) {
    t = t || now();
    const responses = c.status === 'done' ? c.target : Math.min(c.target, Math.floor((t - c.startedAt) / 1000 * 0.35 * (c.speed || 1) / 3));
    return { ...c, responses };
  }

  function startCampaign(bankId, group, target) {
    const s = S(); const c = { id: 'C-' + (++s.seq), bankId, group, target: Math.max(1, Number(target) || 5), startedAt: now(), status: 'active', requestId: null, speed: 6 };
    s.campaigns.unshift(c); save(); return c;
  }

  /* ---------- ملف المريض والسجل الطبي ---------- */
  function profile(uid) {
    const s = S(); s.profiles = s.profiles || {};
    s.profiles[uid] = s.profiles[uid] || { fullName: '', motherName: '', age: '', idNumber: '', bloodGroup: '', conditions: '', medications: '', allergies: '' };
    return s.profiles[uid];
  }
  function setProfile(uid, patch) {
    const p = profile(uid);
    Object.keys(patch).forEach(k => { p[k] = patch[k]; });
    save(); return p;
  }
  // السجل الطبي للقراءة فقط — لا يعدّله المريض، بل يرفع طلب تعديل
  function records(uid) { const s = S(); s.records = s.records || {}; return s.records[uid] || []; }
  function requestRecordAmendment(uid, recordId, text) {
    const s = S(); s.recordRequests = s.recordRequests || [];
    const r = { id: 'RR-' + (++s.seq), uid, recordId: recordId || '', text, ts: now(), status: 'pending' };
    s.recordRequests.unshift(r);
    notify('role:hospital', 'طلب تعديل سجل طبي', `${profile(uid).fullName || uid}: ${text.slice(0, 70)}`, 'app/services');
    save(); return r;
  }
  function recordRequests() { const s = S(); return s.recordRequests || []; }
  // ملخّص يُرفق ببلاغ الإسعاف ويراه المسعف
  function medSummary(uid) {
    const p = profile(uid);
    return { fullName: p.fullName, motherName: p.motherName, age: p.age, idNumber: p.idNumber,
      bloodGroup: p.bloodGroup, conditions: p.conditions, medications: p.medications, allergies: p.allergies,
      lastVisits: records(uid).slice(0, 2).map(r => `${r.date} — ${r.title}`) };
  }

  /* ---------- بلاغات البيانات ---------- */
  function addReport(r) { const s = S(); s.reports.unshift({ id: 'RP-' + (++s.seq), ts: now(), ...r }); notify('role:researcher', 'بلاغ جودة بيانات', `${r.hospitalId}: ${r.text.slice(0, 80)}`, 'app/data'); if (r.hospitalId) notify('hospital:' + r.hospitalId, 'بلاغ عن بيانات مستشفاكم', r.text.slice(0, 80), 'app/services'); save(); }

  /* ---------- النبض (يعمل في كل تبويب؛ كل التحولات محددة بالزمن فلا تتعارض) ---------- */
  function tick() {
    const s = S(); const t = now(); let changed = false;
    s.incidents.forEach(inc => {
      const L1 = inc.legs.toPatient, L2 = inc.legs.toHospital, sp = inc.speed || 1;
      if (inc.status === 'assigned' && s.settings.autoAccept && t - inc.assignedAt >= AUTO_ACCEPT_MS) { acceptIncident(inc.id, 'auto'); changed = true; }
      if (inc.status === 'en_route' && (t - inc.acceptedAt) / 1000 * sp >= L1.durSec) {
        inc.status = 'on_scene'; inc.sceneAt = inc.acceptedAt + L1.durSec / sp * 1000; logLine(inc, 'وصل المسعف إلى موقع المريض', inc.sceneAt);
        notify('user:' + inc.createdBy, 'المسعف وصل', 'المسعف عندك الآن.', 'app/ambulance'); changed = true;
      }
      if (inc.status === 'on_scene' && (t - inc.sceneAt) / 1000 * sp >= DWELL_SEC) {
        inc.status = 'transporting'; inc.transportAt = inc.sceneAt + DWELL_SEC / sp * 1000; logLine(inc, 'بدأ نقل المريض إلى المستشفى', inc.transportAt);
        notify('hospital:' + inc.hospitalId, 'المريض في الطريق إليكم', `${inc.id}`, 'app/home'); changed = true;
      }
      if (inc.status === 'transporting' && (t - inc.transportAt) / 1000 * sp >= L2.durSec) {
        inc.status = 'arrived'; inc.arrivedAt = inc.transportAt + L2.durSec / sp * 1000; logLine(inc, 'وصل المريض إلى المستشفى', inc.arrivedAt);
        const h = hosp(inc.hospitalId); h.erFree = Math.max(0, h.erFree - 1); h.admitted++;
        const hh = hospitalById(inc.hospitalId); freeUnit(inc.unitId, hh ? hpos(hh) : null);
        notify('hospital:' + inc.hospitalId, 'وصل المريض', `${inc.id} — تم تخصيص سرير طوارئ`, 'app/home');
        notify('user:' + inc.createdBy, 'وصلت إلى المستشفى', hh?.['Hospital Name'] || '', 'app/ambulance');
        s.history.unshift({ id: inc.id, createdAt: inc.createdAt, priority: inc.priority, responseSec: Math.round(L1.durSec), onSceneSec: DWELL_SEC, transportSec: Math.round(L2.durSec), hospitalId: inc.hospitalId, hour: new Date(inc.createdAt).getHours() });
        changed = true;
      }
      if (inc.status === 'arrived' && t - inc.arrivedAt > CLOSE_AFTER_MS) { inc.status = 'closed'; logLine(inc, 'أُغلقت الحالة'); changed = true; }
    });
    s.campaigns.forEach(c => {
      if (c.status === 'active') {
        const v = campaignView(c, t);
        if (v.responses >= c.target) {
          c.status = 'done'; ensureBank(c.bankId); s.inventory[c.bankId][c.group] += c.target;
          const r = s.bloodRequests.find(x => x.id === c.requestId);
          if (r) { r.status = 'pending'; r.timeline.push({ t, txt: 'اكتمل النداء وأُضيف الدم إلى المخزون — بانتظار الموافقة' }); notify('user:' + r.createdBy, `${r.id}: توفّر الدم`, 'اكتمل نداء المتبرعين وطلبك الآن بانتظار موافقة المصرف.', 'app/blood'); }
          notify('bank:' + c.bankId, 'اكتمل نداء المتبرعين', `${c.group}: أُضيفت ${c.target} وحدات للمخزون`, 'app/campaigns'); changed = true;
        }
      }
    });
    if (changed) save(); else emit('tick');
  }
  let timer = null;
  function start() { if (!timer) timer = setInterval(tick, 1000); }

  function setSpeed(v) { S().settings.speed = v; save(); }
  function setAutoAccept(v) { S().settings.autoAccept = !!v; save(); }
  function setPreferOnline(v) { S().settings.preferOnline = !!v; save(); }

  window.MARFAQStore = {
    BLOODS, ACCOUNTS, SPEEDS, STATUS_LABEL, DWELL_SEC, AUTO_ACCEPT_MS,
    get: S, subscribe, save, reset, start, tick, setDb, applyOverrides,
    user, login, loginAs, logout,
    notify, myNotifications, unreadCount, markAllRead,
    demoHospitals, banks, hospitalById, bankById, hosp, setBeds, setService, ensureBank, adjustStock, stockLevel,
    createIncident, acceptIncident, markOnScene, startTransport, cancelIncident, incView, isActive,
    createBloodRequest, bankAction, campaignView, startCampaign, addReport,
    profile, setProfile, records, requestRecordAmendment, recordRequests, medSummary, liveAccounts, BLOOD_PRODUCTS, setSpeed, setAutoAccept, setPreferOnline, preferOnline, ping, online, distM, getRoute, hpos
  };
})();
