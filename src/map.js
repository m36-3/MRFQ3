/* مَرفَق — الخريطة الحية (Leaflet محلي).
   مكوّن مشترك create() تستخدمه صفحة الخريطة وواجهات المريض والمسعف والمستشفى.
   الحركة تُحسب من الزمن ومن مسار فعلي (OSRM عند توفره، وإلا تقدير بشبكة شوارع). */
(() => {
  'use strict';
  const M = window.MARFAQ, ST = window.MARFAQStore;
  if (!M || !ST) return;

  const CENTER = [33.3250, 44.3900];
  const esc = (v) => M.escapeHtml(v == null ? '' : String(v));
  const fmtMin = (sec) => { const m = Math.round(sec / 60); return m < 1 ? 'أقل من دقيقة' : `${m} دقيقة`; };
  const fmtKm = (m) => (m < 950 ? `${Math.round(m / 10) * 10} م` : `${(m / 1000).toFixed(1)} كم`);
  const AMB_SVG = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="#fff" d="M2 7a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v2h3.2a1 1 0 0 1 .8.4l2.6 3.3a1 1 0 0 1 .2.6V17a1 1 0 0 1-1 1h-1a2.5 2.5 0 0 1-5 0H9.5a2.5 2.5 0 0 1-5 0H3a1 1 0 0 1-1-1V7Zm3.5 11a1 1 0 1 0 0 .01V18Zm10 0a1 1 0 1 0 0 .01V18ZM7 8.2v1.6H5.4v1.6H7V13h1.6v-1.6h1.6V9.8H8.6V8.2H7Z"/></svg>';

  function icon(cls, inner, size) {
    size = size || 32;
    return L.divIcon({ className: 'mk-wrap', html: `<div class="mk ${cls}">${inner}</div>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] });
  }
  const iconHosp = (demo) => icon('mk-hosp' + (demo ? '' : ' mk-real'), '<span>H</span>');
  const iconBank = () => icon('mk-blood', '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="#fff" d="M12 2c3.5 4.3 6 7.4 6 10.6A6 6 0 0 1 6 12.6C6 9.4 8.5 6.300 12 2Z"/></svg>');
  const iconUnit = (busy) => icon('mk-amb' + (busy ? ' busy' : ''), AMB_SVG, 34);
  const iconPatient = () => icon('mk-pat', '<span>P</span>', 36);

  function create(el, opts) {
    opts = opts || {};
    const db = M.getDb();
    const map = L.map(el, { zoomControl: true, attributionControl: true, tap: true }).setView(opts.center || CENTER, opts.zoom || 12);
    let errors = 0, fallback = false;
    // الأساس: OpenStreetMap. عند فشل التحميل (مثل فتح الملف من file:// أو حجب الخادم) نتحول تلقائيًا إلى Esri.
    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; مساهمو OpenStreetMap' });
    const esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Tiles &copy; Esri' });
    osm.on('tileerror', () => { if (++errors > 3 && !fallback) { fallback = true; map.removeLayer(osm); esri.addTo(map); } });
    osm.addTo(map);

    const groups = { hospitals: L.layerGroup(), banks: L.layerGroup(), units: L.layerGroup(), incidents: L.layerGroup(), pick: L.layerGroup() };
    const visible = Object.assign({ hospitals: true, banks: true, units: true, incidents: true }, opts.layers || {});
    const hospMarkers = {}, unitMarkers = {}, incLayers = {};
    let pickMarker = null;

    /* مستشفيات ومصارف (ثابتة) */
    ST.demoHospitals().forEach(h => {
      const id = h['Hospital ID'];
      const m = L.marker(ST.hpos(h), { icon: iconHosp(true), title: M.displayName(h) });
      m.bindPopup(() => {
        const s = ST.hosp(id);
        return `<div class="pop"><strong>${esc(M.displayName(h))}</strong><div class="pop-sub">${esc(h.Area || '')} · <span class="badge demo">بيانات تجريبية</span></div>
          <div class="pop-row"><span>أسرّة الطوارئ</span><b>${s.erFree} / ${s.erTotal}</b></div>
          <div class="pop-row"><span>العناية المركزة</span><b>${s.icuFree} / ${s.icuTotal}</b></div>
          ${s.divert ? '<div class="pop-warn">تحويل الحالات: المستشفى لا يستقبل حاليًا</div>' : ''}
          <a href="#hospital/${encodeURIComponent(id)}">فتح صفحة المستشفى</a></div>`;
      });
      hospMarkers[id] = m; m.addTo(groups.hospitals);
    });
    ST.banks().forEach(b => {
      const m = L.marker([b.Latitude, b.Longitude], { icon: iconBank(), title: b['Facility Name'] });
      m.bindPopup(() => {
        const inv = ST.ensureBank(b['Facility ID']);
        const low = Object.entries(inv).filter(([, n]) => n < 5).map(([g]) => g);
        return `<div class="pop"><strong>${esc(b['Facility Name'])}</strong><div class="pop-sub"><span class="badge demo">بيانات تجريبية</span></div>
          <div class="pop-row"><span>إجمالي الوحدات</span><b>${Object.values(inv).reduce((a, c) => a + c, 0)}</b></div>
          <div class="pop-row"><span>فصائل منخفضة</span><b>${low.length ? low.map(g => `<bdi dir="ltr">${esc(g)}</bdi>`).join(' ، ') : 'لا يوجد'}</b></div></div>`;
      });
      m.addTo(groups.banks);
    });

    /* وحدات الإسعاف والحوادث (حية) */
    function incidentVisible(inc) { return ST.isActive(inc) && (!opts.incidentFilter || opts.incidentFilter(inc)); }
    function refresh() {
      const s = ST.get(), t = Date.now();
      const act = s.incidents.filter(incidentVisible);
      const byUnit = {}; act.forEach(i => { byUnit[i.unitId] = i; });
      s.units.forEach(u => {
        const inc = byUnit[u.id] || (u.incidentId ? s.incidents.find(i => i.id === u.incidentId && ST.isActive(i)) : null);
        const pos = inc ? ST.incView(inc, t).pos : u.pos;
        let m = unitMarkers[u.id];
        if (!m) {
          m = L.marker(pos, { icon: iconUnit(u.status === 'busy'), title: u.name, zIndexOffset: 500 });
          m._busy = u.status === 'busy';
          m.bindPopup(() => {
            const uu = ST.get().units.find(x => x.id === u.id); const i2 = uu.incidentId ? ST.get().incidents.find(i => i.id === uu.incidentId) : null;
            return `<div class="pop"><strong>${esc(u.name)}</strong><div class="pop-sub">${esc(u.id)} · ${uu.status === 'busy' ? (i2 ? esc(ST.STATUS_LABEL[i2.status]) : 'مشغولة') : 'متاحة'}</div></div>`;
          });
          m.addTo(groups.units); unitMarkers[u.id] = m;
        } else {
          m.setLatLng(pos);
          const busy = u.status === 'busy';
          if (m._busy !== busy) { m._busy = busy; m.setIcon(iconUnit(busy)); }
        }
      });
      const seen = new Set();
      act.forEach(inc => {
        seen.add(inc.id);
        const v = ST.incView(inc, t);
        let l = incLayers[inc.id];
        if (!l) {
          l = incLayers[inc.id] = {
            trail: L.polyline([], { color: '#94a3b8', weight: 5, opacity: .9 }).addTo(groups.incidents),
            rest: L.polyline([], { color: inc.status === 'transporting' ? '#b42318' : '#2563eb', weight: 5, opacity: .95, dashArray: '2 9', lineCap: 'round' }).addTo(groups.incidents),
            pat: L.marker([inc.patient.lat, inc.patient.lng], { icon: iconPatient(), zIndexOffset: 400 }).addTo(groups.incidents)
          };
          l.pat.bindPopup(() => `<div class="pop"><strong>${esc(opts.anonymize ? 'حالة طوارئ' : (inc.patient.name || 'مريض'))}</strong><div class="pop-sub">${esc(inc.id)} · ${esc(inc.priority)}</div></div>`);
        }
        const color = (v.leg === 'toHospital' && ['transporting', 'on_scene'].includes(inc.status)) ? '#b42318' : '#2563eb';
        l.rest.setStyle({ color });
        l.rest.setLatLngs(v.rest.length ? v.rest : []);
        l.trail.setLatLngs(v.trail.length ? v.trail : []);
      });
      Object.keys(incLayers).forEach(id => {
        if (!seen.has(id)) { Object.values(incLayers[id]).forEach(x => groups.incidents.removeLayer(x)); delete incLayers[id]; }
      });
    }
    function setVisible(k, on) {
      visible[k] = on;
      if (on) { if (!map.hasLayer(groups[k])) groups[k].addTo(map); } else if (map.hasLayer(groups[k])) map.removeLayer(groups[k]);
    }
    Object.keys(groups).forEach(k => { if (k === 'pick' || visible[k]) groups[k].addTo(map); });

    /* اختيار موقع المريض */
    function setPick(lat, lng, label) {
      if (!pickMarker) {
        pickMarker = L.marker([lat, lng], { icon: iconPatient(), draggable: true, zIndexOffset: 800 }).addTo(groups.pick);
        pickMarker.on('dragend', () => { const ll = pickMarker.getLatLng(); opts.onPick && opts.onPick(ll.lat, ll.lng, 'سحب العلامة'); });
      } else pickMarker.setLatLng([lat, lng]);
      pickMarker.bindTooltip(label || 'موقع المريض', { permanent: false });
    }
    function clearPick() { if (pickMarker) { groups.pick.removeLayer(pickMarker); pickMarker = null; } }
    if (opts.onPick) map.on('click', (e) => { opts.onPick(e.latlng.lat, e.latlng.lng, 'نقر على الخريطة'); });

    function fitIncident(inc) {
      const pts = [...inc.legs.toPatient.pts, ...inc.legs.toHospital.pts];
      map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 15 });
    }
    function flyToHospital(id) { const m = hospMarkers[id]; if (m) { map.flyTo(m.getLatLng(), 15); m.openPopup(); } }
    refresh();
    const inv = setTimeout(() => { if (map._loaded && map._mapPane) map.invalidateSize(); }, 60);
    return { map, refresh, setVisible, setPick, clearPick, fitIncident, flyToHospital, invalidate: () => { if (map._loaded) map.invalidateSize(); }, destroy: () => { clearTimeout(inv); map.remove(); } };
  }

  /* ---------- صفحة الخريطة العامة ---------- */
  let ctl = null, unsub = null;
  function incAllowed(u) { return u && ['paramedic', 'hospital', 'bank', 'researcher'].includes(u.role); }

  function page() {
    const u = ST.user();
    return `<section class="page map-page">
      <div class="map-head"><div><h1>الخريطة الحية</h1>
        <p class="source-note">مصارف الدم والمستشفيات ووحدات الإسعاف على خريطة بغداد. <strong>الوحدات والحالات محاكاة تجريبية</strong> ولا تمثل بيانات تشغيلية حقيقية.</p></div>
        ${u && u.role === 'patient' ? '<a class="btn btn-danger" href="#app/ambulance">طلب إسعاف</a>' : (!u ? '<a class="btn btn-primary" href="#login">سجّل الدخول لتجربة الأدوار</a>' : '')}
      </div>
      <div class="map-layout">
        <div class="map-main">
          <div class="map-layers" role="group" aria-label="طبقات الخريطة">
            ${[['hospitals', 'المستشفيات'], ['banks', 'مصارف الدم'], ['units', 'الإسعاف'], ['incidents', 'الحالات والمسارات']].map(([k, l]) =>
              `<button class="chip active" data-layer="${k}" aria-pressed="true">${l}</button>`).join('')}
            <select id="mapGoto" class="chip-select" aria-label="الانتقال إلى مستشفى"><option value="">الانتقال إلى مستشفى…</option>${ST.demoHospitals().map(h => `<option value="${esc(h['Hospital ID'])}">${esc(M.displayName(h))}</option>`).join('')}</select>
          </div>
          <div class="map-wrap"><div id="mapEl" class="map-el" role="region" aria-label="خريطة بغداد"></div>
            <div class="map-legend" aria-hidden="true"><span><i class="lg lg-h"></i>مستشفى</span><span><i class="lg lg-b"></i>مصرف دم</span><span><i class="lg lg-a"></i>إسعاف</span><span><i class="lg lg-p"></i>مريض</span></div>
          </div>
          <p class="source-note" id="mapCoverage"></p>
        </div>
        <aside class="map-side">
          <article class="panel"><h3>وحدات الإسعاف <span class="badge demo">محاكاة</span></h3><div id="panelUnits"></div></article>
          <article class="panel"><h3>${incAllowed(u) ? 'الحالات النشطة' : 'مصارف الدم'}</h3><div id="panelIncidents"></div></article>
          <article class="panel"><h3>إعدادات المحاكاة</h3>
            <div class="field"><label for="simSpeed">سرعة الزمن</label>
              <select id="simSpeed">${ST.SPEEDS.map(s => `<option value="${s}" ${ST.get().settings.speed === s ? 'selected' : ''}>×${s}${s === 1 ? ' (زمن حقيقي)' : ''}</option>`).join('')}</select></div>
            <label class="check"><input type="checkbox" id="autoAccept" ${ST.get().settings.autoAccept ? 'checked' : ''}> قبول تلقائي للبلاغات (وضع العرض)</label>
            <label class="check"><input type="checkbox" id="preferOnline" ${ST.preferOnline() ? 'checked' : ''}> توجيه الحالات إلى الحسابات المتصلة (مسعف/مستشفى مفتوح في تبويب)</label>
            <p class="source-note">الزمن المعروض للمسار هو الزمن الحقيقي المقدّر، والحركة على الخريطة تُسرَّع حسب هذا الإعداد. السرعة تسري على الحالات الجديدة.</p>
            <button class="btn btn-ghost" id="simReset">إعادة ضبط كل بيانات المحاكاة</button>
          </article>
        </aside>
      </div></section>`;
  }

  function panels() {
    const s = ST.get(), u = ST.user(), t = Date.now();
    const pu = document.getElementById('panelUnits'); if (!pu) return;
    pu.innerHTML = `<div class="unit-list">${s.units.map(x => {
      const inc = x.incidentId ? s.incidents.find(i => i.id === x.incidentId) : null;
      return `<div class="unit-row"><div><b>${esc(x.name)}</b><small>${esc(x.id)} · ${x.status === 'busy' ? esc(inc ? ST.STATUS_LABEL[inc.status] : 'مشغولة') : 'متاحة'}</small></div><span class="dot ${x.status === 'busy' ? 'busy' : 'free'}"></span></div>`;
    }).join('')}</div>`;
    const pi = document.getElementById('panelIncidents');
    if (incAllowed(u)) {
      const act = s.incidents.filter(ST.isActive);
      pi.innerHTML = act.length ? `<div class="unit-list">${act.map(i => {
        const v = ST.incView(i, t);
        return `<div class="unit-row"><div><b>${esc(i.id)} · ${esc(i.priority)}</b><small>${esc(ST.STATUS_LABEL[i.status])} · ${esc(i.unitId)}</small></div><div class="unit-meta">${v.etaHospitalSec ? fmtMin(v.etaHospitalSec) : '—'}</div></div>`;
      }).join('')}</div>` : '<div class="empty-sm">لا توجد حالات نشطة الآن.</div>';
    } else {
      pi.innerHTML = `<div class="unit-list">${ST.banks().map(b => {
        const inv = ST.ensureBank(b['Facility ID']); const tot = Object.values(inv).reduce((a, c) => a + c, 0);
        return `<div class="unit-row"><div><b>${esc(b['Facility Name'])}</b><small>${esc(b.Area)} · ${tot} وحدة (تجريبي)</small></div></div>`;
      }).join('')}</div>`;
    }
    const cov = document.getElementById('mapCoverage');
    if (cov) { const all = M.getDb().hospitals.filter(h => !h['Is Demo']); const withC = all.filter(M.hasCoordinates).length; cov.textContent = `السجلات الحقيقية بإحداثيات: ${withC} من ${all.length}. المستشفيات الحقيقية بلا إحداثيات لا تظهر هنا حتى تشغيل سكربت الإحداثيات؛ المعروض هنا مستشفيات ومصارف تجريبية.`; }
  }

  function teardown() { if (unsub) { unsub(); unsub = null; } if (ctl) { try { ctl.destroy(); } catch (e) { /* ignore */ } ctl = null; } }
  function mount(active) {
    if (!active) { teardown(); return; }
    teardown();
    const el = document.getElementById('mapEl'); if (!el) return;
    if (typeof window.L === 'undefined') { el.innerHTML = '<div class="empty"><strong>تعذر تحميل مكتبة الخريطة.</strong>تأكد من وجود vendor/leaflet.</div>'; return; }
    const u = ST.user();
    ctl = create(el, { incidentFilter: (i) => incAllowed(u) || (u && i.createdBy === u.id), anonymize: !(u && u.role === 'paramedic'), center: CENTER, zoom: 12 });
    document.querySelectorAll('[data-layer]').forEach(b => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('active', on); ctl.setVisible(b.dataset.layer, on);
    }));
    document.getElementById('mapGoto')?.addEventListener('change', e => { if (e.target.value) ctl.flyToHospital(e.target.value); });
    document.getElementById('simSpeed')?.addEventListener('change', e => { ST.setSpeed(Number(e.target.value)); M.toast('سرعة المحاكاة ×' + e.target.value); });
    document.getElementById('autoAccept')?.addEventListener('change', e => ST.setAutoAccept(e.target.checked));
    document.getElementById('preferOnline')?.addEventListener('change', e => ST.setPreferOnline(e.target.checked));
    document.getElementById('simReset')?.addEventListener('click', () => { if (confirm('إعادة ضبط كل بيانات المحاكاة (الحوادث وطلبات الدم والإشعارات)؟')) { ST.reset(); ST.setDb(M.getDb()); M.render(); } });
    panels();
    unsub = ST.subscribe(() => { if (ctl) { ctl.refresh(); panels(); } });
  }

  window.MARFAQMap = { page, mount, create, fmtMin, fmtKm, iconUnit };
})();
