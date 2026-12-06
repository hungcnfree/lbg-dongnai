// popup.js - Trợ Lý CSDL v5.7.1
// Tác quyền: © 2026 Thầy Nông Văn Hùng và Cộng đồng AI Giáo dục Đồng Nai
(function () {
  const $ = (id) => document.getElementById(id);
  const VERSION = chrome.runtime.getManifest().version;
  const store = {
    get: (k) => new Promise((r) => chrome.storage.local.get(k, r)),
    set: (o) => new Promise((r) => chrome.storage.local.set(o, r))
  };
  const nk = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const school = () => window.DEFAULT_SCHOOL_TKB || {};
  const DAYS = { 2: 'Thứ Hai', 3: 'Thứ Ba', 4: 'Thứ Tư', 5: 'Thứ Năm', 6: 'Thứ Sáu', 7: 'Thứ Bảy' };
  const ORIENT = { H: 'bảng thứ theo cột', V: 'bảng thứ theo hàng', L: 'danh sách phẳng' };
  const KIND = { pdf: 'PDF', xlsx: 'Excel', xls: 'Excel', text: 'CSV' };

  let parsed = null;
  let lastFile = null;
  let currentCfg = null;

  if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';
  }

  function fmtDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
  }
  function fmtTime(ts) {
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}`;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function flash(id, text, isErr) {
    const el = $(id);
    el.textContent = text;
    el.className = 'msg' + (isErr ? ' err' : '');
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.textContent = ''; }, 4000);
  }

  // ---- Công tắc bật / tắt
  function setSwitch(btn, on) { btn.setAttribute('aria-checked', on ? 'true' : 'false'); }
  function isOn(btn) { return btn.getAttribute('aria-checked') === 'true'; }
  function renderEnabled(on) {
    setSwitch($('sw-master'), on);
    const s = $('status');
    s.textContent = on ? 'Đang hoạt động trên trang CSDL' : 'Đã tắt - tiện ích không can thiệp vào trang nào';
    s.className = 'status' + (on ? '' : ' off');
  }

  // ---- Các mục xổ xuống (mở một mục thì thu mục khác)
  function openAcc(key) {
    document.querySelectorAll('.acc-hd').forEach((hd) => {
      const open = hd.dataset.acc === key;
      hd.setAttribute('aria-expanded', open ? 'true' : 'false');
      $('p-' + hd.dataset.acc).hidden = !open;
    });
    if (key !== 'tkb') $('app').classList.remove('wide');
    else if (!$('result').hidden || !$('guide').hidden) $('app').classList.add('wide');
    store.set({ csdl_ui_open: key || '' });
  }

  // ---- Thời khóa biểu
  function tkbInfo(name, stored) {
    let cfg = null, source = '';
    if (stored && stored.lessons && nk(stored.teacherName) === nk(name)) {
      cfg = stored;
      source = stored.isNewSchedule ? 'từ file Excel đã nạp' : 'TKB chuẩn của trường';
    } else {
      const key = Object.keys(school()).find((k) => nk(k) === nk(name));
      if (key) { cfg = school()[key]; source = 'TKB chuẩn của trường'; }
    }
    if (!cfg || !cfg.lessons || !cfg.lessons.length) return null;
    return { count: cfg.totalLessons || cfg.lessons.length, from: fmtDate(cfg.refStartDate), source: source, cfg: cfg };
  }
  async function renderTkb() {
    const st = await store.get(['csdl_tkb_config']);
    const name = $('cfg-name').value;
    const info = name ? tkbInfo(name, st.csdl_tkb_config) : null;
    currentCfg = info ? info.cfg : null;
    if (info) {
      $('sum-tkb').textContent = `${info.from ? 'Áp dụng từ ' + info.from + ' · ' : ''}${info.count} tiết/tuần`;
      $('tkb-line').textContent = `Đang dùng: ${info.source}.`;
    } else {
      $('sum-tkb').textContent = name ? 'Chưa có tiết dạy' : 'Chọn giáo viên trước';
      $('tkb-line').textContent = name ? 'Thầy/Cô chưa có tiết trong thời khóa biểu hiện tại.' : 'Hãy chọn họ tên ở mục Cấu hình cá nhân.';
    }
  }

  // ---- Đọc và xem trước file TKB ngay trong popup
  function updateTkbSaveState() {
    const need = !$('confirm-wrap').hidden;
    $('btn-tkb-save').disabled = !parsed || (need && !$('up-confirm').checked);
  }

  function renderPreview(cfg, meta, name) {
    const box = $('result');
    box.hidden = false;
    $('app').classList.add('wide');
    const byDay = {};
    cfg.lessons.slice().sort((a, b) => a.stt - b.stt).forEach((l) => {
      (byDay[l.thu] = byDay[l.thu] || []).push(`${l.buoi === 'SANG' ? 'Sáng' : 'Chiều'} ${l.tiet}: ${esc(l.mon)} ${esc(l.lop)}`);
    });
    const rows = Object.keys(byDay).map((d) => `<tr><th>${DAYS[d] || 'Thứ ' + d}</th><td>${byDay[d].join(' · ')}</td></tr>`).join('');
    const confCls = meta.confidence === 'cao' ? 'ok' : 'mid';
    const chips = `<div class="chips"><span class="chip">Đọc từ ${KIND[meta.kind] || 'file'}</span>` +
      (meta.orientation ? `<span class="chip">${ORIENT[meta.orientation] || ''}</span>` : '') +
      `<span class="chip ${confCls}">Độ tin cậy: ${esc(meta.confidence)}</span></div>`;
    const d = window.TkbReader.diff(currentCfg, cfg);
    const diffTxt = !currentCfg ? '' : d.identical
      ? 'Giống hệt thời khóa biểu đang dùng.'
      : `So với thời khóa biểu đang dùng: giữ nguyên <b>${d.same}</b> tiết, đổi <b>${d.changed}</b>, thêm <b>${d.added}</b>, bớt <b>${d.removed}</b>.`;
    const fresh = currentCfg ? window.TkbReader.newClasses(currentCfg, cfg) : [];
    const freshHtml = fresh.length
      ? `<div class="warnbox"><b>Có lớp mới:</b> ${fresh.map((p) => esc(p.lop + ' (' + p.mon + ')')).join(', ')}. ` +
        'Nếu CSDL chưa phân công lớp này thì sẽ chưa nhập được.<br>' +
        '<button type="button" class="btn sm" id="btn-copy-asg" style="margin-top:6px">Sao chép lời nhắn phân công</button></div>' : '';
    const warns = meta.warnings && meta.warnings.length
      ? `<div class="warnbox"><b>Lưu ý:</b><ul>${meta.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : '';
    box.innerHTML = `<div class="sum">Tìm thấy <b>${cfg.lessons.length} tiết/tuần</b> của <b>${esc(name)}</b>${cfg.refStartDate ? ', áp dụng từ <b>' + fmtDate(cfg.refStartDate) + '</b>' : ''}.</div>` +
      chips + (diffTxt ? `<div class="diffline">${diffTxt}</div>` : '') + freshHtml + warns + `<table class="pv">${rows}</table>`;
    const cp = $('btn-copy-asg');
    if (cp) {
      cp.onclick = () => {
        const msg = `Đề nghị phân công chuyên môn trên CSDL: giáo viên ${name} dạy ${fresh.map((p) => p.mon + ' lớp ' + p.lop).join(', ')}.`;
        try { navigator.clipboard.writeText(msg); } catch (e) { /* bỏ qua */ }
        cp.textContent = 'Đã sao chép lời nhắn';
      };
    }
    const needConfirm = meta.confidence !== 'cao';
    $('confirm-wrap').hidden = !needConfirm;
    $('up-confirm').checked = false;
    $('btn-tkb-save').hidden = false;
    updateTkbSaveState();
  }

  const ERR_TITLE = {
    NO_TEXT: 'PDF này không có chữ để đọc',
    GARBLED: 'PDF bị lỗi phông chữ tiếng Việt',
    NO_TABLE: 'Không nhận ra bảng thời khóa biểu',
    TABLE_SPLIT: 'Bảng của Thầy/Cô bị ngắt qua nhiều trang',
    NAME_NOT_FOUND: 'Không thấy họ tên của Thầy/Cô trong file',
    BAD_FILE: 'Không mở được file',
    EMPTY: 'Không có tiết dạy nào trong file'
  };
  const ERR_HINT = {
    NO_TEXT: '<p>Đây thường là ảnh chụp hoặc bản scan. Nếu còn file Excel gốc, hãy dùng file đó.</p>',
    GARBLED: '<p>Khi xuất PDF, hãy chọn <b>nhúng phông chữ</b> hoặc dùng chính file Excel gốc.</p>',
    NO_TABLE: '<p>Tiện ích tìm các nhãn <b>Thứ Hai … Thứ Bảy</b> và các tiết nhưng không thấy.</p>',
    TABLE_SPLIT: '<p>Chọn <i>Fit All Columns on One Page</i> khi xuất PDF để bảng nằm gọn trên một trang.</p>',
    NAME_NOT_FOUND: '', BAD_FILE: '', EMPTY: ''
  };

  async function parseNow() {
    parsed = null;
    $('btn-tkb-save').hidden = true;
    $('btn-tkb-save').disabled = true;
    $('confirm-wrap').hidden = true;
    $('guide').hidden = true;
    $('up-done').hidden = true;
    const name = $('cfg-name').value;
    if (!lastFile) return;
    if (!name) { flash('tkb-msg', 'Vui lòng chọn họ tên ở mục Cấu hình cá nhân trước.', true); return; }
    $('app').classList.add('wide');
    $('result').hidden = false;
    $('result').innerHTML = '<div class="sum">Đang đọc file...</div>';
    try {
      const { cfg, meta } = await window.TkbReader.readFile(lastFile, name);
      cfg.teacherName = name;
      cfg.isNewSchedule = true;
      parsed = cfg;
      renderPreview(cfg, meta, name);
    } catch (err) {
      const code = (err && err.code) || 'BAD_FILE';
      let extra = ERR_HINT[code] || '';
      if (code === 'NAME_NOT_FOUND' && err.names && err.names.length) {
        extra = `<p>Trong file có các tên: <b>${err.names.slice(0, 6).map(esc).join(', ')}${err.names.length > 6 ? '...' : ''}</b>. Hãy chọn đúng họ tên ở mục Cấu hình cá nhân.</p>`;
      }
      $('result').innerHTML = `<div class="sum bad">${esc((err && err.message) || err)}</div>`;
      const g = $('guide');
      g.hidden = false;
      g.innerHTML = `<h3>${esc(ERR_TITLE[code] || 'Không đọc được file')}</h3>${extra}`;
    }
    updateTkbSaveState();
  }

  function handlePickedFile(file) {
    if (!file) return;
    lastFile = file;
    $('drop-text').textContent = file.name;
    parseNow();
  }

  // ---- Cập nhật
  function renderUpdate(info) {
    const sum = $('sum-upd'), line = $('upd-line');
    const dl = $('lnk-download'), hint = $('upd-hint');
    sum.className = '';
    dl.hidden = true; hint.hidden = true;
    if (!info || !info.checkedAt) {
      sum.textContent = `v${VERSION} · chưa kiểm tra`;
      line.textContent = 'Chưa kiểm tra lần nào.';
    } else if (info.available) {
      sum.textContent = `Có bản mới v${info.latest}`;
      sum.className = 'warn';
      line.textContent = `Bạn đang dùng v${VERSION}. Đã kiểm tra lúc ${fmtTime(info.checkedAt)}.`;
      if (info.url) { dl.href = info.url; dl.textContent = `Tải bản v${info.latest}`; dl.hidden = false; }
      hint.hidden = false;
    } else if (info.error && !info.latest) {
      sum.textContent = `v${VERSION} · chưa kết nối được máy chủ`;
      line.textContent = 'Không kết nối được máy chủ cập nhật. Sẽ thử lại sau.';
    } else {
      sum.textContent = `v${VERSION} · đã là bản mới nhất`;
      line.textContent = `Đã kiểm tra lúc ${fmtTime(info.checkedAt)}.`;
    }
  }

  async function init() {
    $('ver').textContent = VERSION;
    const sel = $('cfg-name');
    Object.keys(school()).sort((a, b) => a.localeCompare(b, 'vi')).forEach((n) => {
      const o = document.createElement('option');
      o.value = n; o.textContent = n;
      sel.appendChild(o);
    });

    const st = await store.get(['csdl_enabled', 'csdl_auto_update', 'csdl_update_info', 'csdl_teacher_config', 'activeTeacher', 'csdl_ui_open']);
    renderEnabled(st.csdl_enabled !== false);
    setSwitch($('sw-auto'), st.csdl_auto_update !== false);
    renderUpdate(st.csdl_update_info);

    const cfg = st.csdl_teacher_config || {};
    const name = cfg.name || st.activeTeacher || '';
    if (name) {
      const exact = Object.keys(school()).find((k) => nk(k) === nk(name));
      if (exact) sel.value = exact;
    }
    $('cfg-username').value = cfg.username || '';
    $('cfg-password').value = cfg.password || '';
    $('sum-cfg').textContent = sel.value || 'Chưa chọn giáo viên';
    await renderTkb();

    // Lần đầu (chưa có cấu hình) thì mở sẵn mục Cấu hình; các lần sau nhớ mục đã mở
    openAcc(st.csdl_ui_open !== undefined && st.csdl_ui_open !== null && cfg.name ? st.csdl_ui_open : (cfg.name ? '' : 'cfg'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    init();

    document.querySelectorAll('.acc-hd').forEach((hd) => {
      hd.addEventListener('click', () => {
        const wasOpen = hd.getAttribute('aria-expanded') === 'true';
        openAcc(wasOpen ? '' : hd.dataset.acc);
      });
    });

    $('sw-master').addEventListener('click', async () => {
      const on = !isOn($('sw-master'));
      renderEnabled(on);
      await store.set({ csdl_enabled: on });
    });

    $('sw-auto').addEventListener('click', async () => {
      const on = !isOn($('sw-auto'));
      setSwitch($('sw-auto'), on);
      await store.set({ csdl_auto_update: on });
    });

    $('btn-eye').addEventListener('click', () => {
      const p = $('cfg-password');
      p.type = p.type === 'password' ? 'text' : 'password';
    });

    $('cfg-name').addEventListener('change', () => {
      $('sum-cfg').textContent = $('cfg-name').value || 'Chưa chọn giáo viên';
      renderTkb();
      if (lastFile) parseNow();
    });

    $('btn-save').addEventListener('click', async () => {
      const name = $('cfg-name').value;
      if (!name) { flash('save-msg', 'Vui lòng chọn họ tên của Thầy/Cô.', true); return; }
      const cur = await store.get(['csdl_tkb_config']);
      const keep = cur.csdl_tkb_config && nk(cur.csdl_tkb_config.teacherName) === nk(name);
      const def = school()[name] || { hasTkb: true, teacherName: name, baseWeek: 11, refStartDate: '2026-11-16', totalLessons: 0, lessons: [] };
      await store.set({
        csdl_teacher_config: {
          mode: 'dako', name: name, username: $('cfg-username').value.trim(), password: $('cfg-password').value,
          capHoc: 'Trung học cơ sở', phuongXa: 'Xã Đăk Ơ', truong: 'Trường THCS Đăk Ơ (70691515) - Xã Đăk Ơ'
        },
        activeTeacher: name,
        csdl_tkb_config: keep ? cur.csdl_tkb_config : def
      });
      $('sum-cfg').textContent = name;
      flash('save-msg', 'Đã lưu cấu hình.');
      renderTkb();
    });

    $('btn-upload').addEventListener('click', () => {
      $('up-file').value = '';
      $('up-file').click();
    });

    $('up-file').addEventListener('change', (e) => {
      handlePickedFile(e.target.files && e.target.files[0]);
    });

    const drop = $('drop');
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('drag'); });
    drop.addEventListener('dragleave', () => { drop.classList.remove('drag'); });
    drop.addEventListener('drop', (e) => {
      e.preventDefault();
      drop.classList.remove('drag');
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      handlePickedFile(f);
    });

    $('up-confirm').addEventListener('change', updateTkbSaveState);

    $('btn-tkb-save').addEventListener('click', async () => {
      if (!parsed) return;
      await store.set({ csdl_tkb_config: parsed, activeTeacher: parsed.teacherName });
      $('btn-tkb-save').disabled = true;
      $('up-done').hidden = false;
      $('up-done').innerHTML = '<b>Đã lưu thời khóa biểu mới!</b> Bấm <b>⚡ Tự Động Điền</b> trên trang Lịch báo giảng để dùng ngay.';
      await renderTkb();
    });

    $('btn-reset').addEventListener('click', async () => {
      const name = $('cfg-name').value;
      if (!name || !school()[name]) { flash('tkb-msg', 'Vui lòng chọn họ tên trước.', true); return; }
      await store.set({ csdl_tkb_config: school()[name], activeTeacher: name });
      flash('tkb-msg', 'Đã đặt lại thời khóa biểu chuẩn của trường.');
      renderTkb();
    });

    $('btn-check').addEventListener('click', () => {
      const btn = $('btn-check');
      btn.disabled = true; btn.textContent = 'Đang kiểm tra...';
      chrome.runtime.sendMessage({ type: 'CHECK_UPDATE_NOW' }, (resp) => {
        btn.disabled = false; btn.textContent = 'Kiểm tra ngay';
        if (chrome.runtime.lastError || !resp) { renderUpdate({ checkedAt: Date.now(), error: true }); return; }
        renderUpdate(resp.info);
      });
    });
  });
})();
