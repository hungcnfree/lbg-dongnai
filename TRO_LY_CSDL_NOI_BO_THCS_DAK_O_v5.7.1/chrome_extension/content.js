// content.js - Trợ Lý CSDL v5.7.0 (Giao Diện Tối Giản 2 Nút & Di Chuyển Tự Do)
// Tác quyền: © 2026 Thầy Nông Văn Hùng và Cộng đồng AI Giáo dục Đồng Nai

(function () {
  console.log('[CSDL Robot v5.7.0] Đang khởi động tiện ích trên trang chính...');

  function injectBridgeScript() {
    if (document.getElementById('csdl-bridge-script')) return;
    try {
      const s = document.createElement('script');
      s.id = 'csdl-bridge-script';
      s.src = chrome.runtime.getURL('page_bridge.js');
      s.onload = () => console.log('[CSDL Robot] Đã nạp page_bridge.js thành công.');
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {
      console.warn('[CSDL Robot] Không thể nạp page_bridge.js:', e);
    }
  }

  function getDefaultConfig() {
    return {
      mode: 'dako',
      name: '',
      username: '',
      password: '',
      capHoc: 'Trung học cơ sở',
      phuongXa: 'Xã Đăk Ơ',
      truong: 'Trường THCS Đăk Ơ (70691515) - Xã Đăk Ơ'
    };
  }

  function getTeacherConfig(cb) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['csdl_teacher_config'], (res) => {
        cb(res && res.csdl_teacher_config ? res.csdl_teacher_config : getDefaultConfig());
      });
    } else {
      cb(getDefaultConfig());
    }
  }

  function updateRobotBanner(htmlContent, isSuccess = false, isError = false) {
    let banner = document.getElementById('csdl-robot-banner');
    const uInp = document.getElementById('ContentPlaceHolder1_ctl00_tbU') || document.querySelector('input[id*="tbU"]');
    if (!banner && uInp) {
      banner = document.createElement('div');
      banner.id = 'csdl-robot-banner';
      banner.style.cssText = `
        margin-bottom: 14px;
        padding: 12px 16px;
        background: #FFFDF5;
        border: 2px solid #0F172A;
        border-radius: 12px;
        box-shadow: 3px 3px 0px #0F172A;
        font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "Segoe UI", Roboto, sans-serif;
        color: #0F172A;
        font-size: 13px;
        line-height: 1.5;
        transition: all 0.2s ease;
      `;
      const parent = uInp.closest('.form-group, td, div') || uInp.parentElement;
      parent.parentElement.insertBefore(banner, parent);
    }
    if (banner) {
      if (isSuccess) {
        banner.style.borderColor = '#0F172A';
        banner.style.background = '#D1FAE5';
        banner.style.boxShadow = '3px 3px 0px #0F172A';
      } else if (isError) {
        banner.style.borderColor = '#0F172A';
        banner.style.background = '#FEE2E2';
      } else {
        banner.style.borderColor = '#0F172A';
        banner.style.background = '#FFFDF5';
      }
      banner.innerHTML = htmlContent;
    }
  }

  window.addEventListener('CSDL_BRIDGE_PROGRESS', (e) => {
    let detail = e.detail;
    if (typeof detail === 'string') {
      try { detail = JSON.parse(detail); } catch (err) { return; }
    }
    if (!detail) return;
    if (pageKind() === 'lbg') {
      showToastNotification(detail.message, !!detail.isError, 6000);
      return;
    }
    if (detail.isDone) {
      updateRobotBanner(`
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <strong style="color: #065F46; font-size: 13.5px;">🎉 ROBOT ĐÃ TỰ ĐIỀN XONG MỌI THỨ!</strong>
          <span style="font-size: 10.5px; background: #FEF3C7; color: #854D0E; border: 1.5px solid #0F172A; padding: 2px 7px; border-radius: 12px; font-weight: bold; box-shadow: 1px 1px 0px #0F172A;">v5.7.0</span>
        </div>
        <div style="font-size: 12px; color: #0F172A; margin-bottom: 6px;">
          ${detail.message}
        </div>
        <div style="font-size: 12px; color: #9A3412; background: #FFEDD5; border: 1.5px solid #0F172A; padding: 6px 10px; border-radius: 8px; box-shadow: 1.5px 1.5px 0px #0F172A;">
          👉 <strong>Thầy/Cô chỉ cần nhìn mã CAPTCHA (8 ký tự), gõ vào rồi ấn phím ENTER là vào ngay!</strong>
        </div>
      `, true);
    } else if (detail.isError) {
      updateRobotBanner(`
        <div style="color: #991B1B; font-weight: bold; font-size: 12.5px;">${detail.message}</div>
      `, false, true);
    } else {
      updateRobotBanner(`
        <div style="display: flex; align-items: center; gap: 8px;">
          <img src="${chrome.runtime.getURL('icons/icon32.png')}" style="width: 22px; height: 22px; animation: spin 3s linear infinite;">
          <span style="font-weight: 600; font-size: 12.5px;">${detail.message}</span>
        </div>
      `);
    }
  });

  function triggerAutoLogin(cfg) {
    injectBridgeScript();
    updateRobotBanner(`⚡ <strong>TRỢ LÝ CSDL v5.7.0:</strong> Đang tự động chọn Cấp - Xã - Trường THCS Đăk Ơ...`);
    let tries = 0;
    const send = () => {
      const ready = document.documentElement.getAttribute('data-csdl-bridge') === 'ready';
      if (ready) {
        window.dispatchEvent(new CustomEvent('CSDL_RUN_BRIDGE_FLOW', { detail: JSON.stringify(cfg || {}) }));
        return;
      }
      if (tries >= 40) {
        updateRobotBanner('<div style="color: #991B1B; font-weight: bold; font-size: 12.5px;">⚠️ Không nạp được page_bridge.js vào trang. Thầy/Cô thử bấm Reload tiện ích ở chrome://extensions rồi F5 lại trang.</div>', false, true);
        return;
      }
      tries++;
      setTimeout(send, 150);
    };
    send();
  }

  // ===========================================================================
  // TỰ ĐỘNG NHẬN DIỆN GIÁO VIÊN & ĐIỀN LỊCH BÁO GIẢNG
  // ===========================================================================

  function detectTeacherFromPage() {
    const schoolTkb = window.DEFAULT_SCHOOL_TKB || {};
    const teacherNames = Object.keys(schoolTkb);
    if (teacherNames.length === 0) return '';

    const headerSelectors = [
      '#ctl00_lblUserName', '#ctl00_lblFullName', '#ctl00_Header1_lblFullName',
      '#ctl00_Header_lblFullName', '#ctl00_Header1_lblUser', '#ctl00_ucHeader_lblUser',
      '.username', '.user-info', '.user-name', '.dropdown-toggle',
      'span[id*="lblUser"]', 'span[id*="FullName"]', 'span[id*="TenGV"]', 'span[id*="NguoiDung"]'
    ];
    for (const sel of headerSelectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText) {
        const text = el.innerText.trim();
        for (const tName of teacherNames) {
          if (text.includes(tName)) return tName;
        }
      }
    }

    const headerArea = document.querySelector('header, #header, #ctl00_Header1, #ctl00_divHeader, .navbar, .header, #top-bar');
    if (headerArea && headerArea.innerText) {
      const hText = headerArea.innerText;
      for (const tName of teacherNames) {
        if (hText.includes(tName)) return tName;
      }
    }

    return '';
  }

  function getActiveTeacher(callback) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['activeTeacher', 'csdl_teacher_config'], (res) => {
        let tName = (res.csdl_teacher_config && res.csdl_teacher_config.name) || res.activeTeacher || '';
        if (!tName) {
          tName = detectTeacherFromPage();
          if (tName) {
            chrome.storage.local.set({ activeTeacher: tName });
          }
        }
        callback(tName);
      });
    } else {
      callback(detectTeacherFromPage());
    }
  }

  // ===========================================================================
  // v5.7.0 — NẠP LỊCH BÁO GIẢNG QUA "NHẬP TỪ EXCEL": TỪNG BƯỚC, BÁO CÁO THẬT
  // ===========================================================================

  // Đặt true nếu muốn robot tự bấm "Ghi" sau khi nhập. Mặc định false: giáo viên xem bảng rồi tự bấm Ghi.
  const AUTO_SAVE_AFTER_IMPORT = false;
  let fillRunning = false;
  let pendingReminder = '';   // hộp nhắc quan trọng: chỉ hiện SAU khi cửa sổ nhập đã đóng

  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  function plain(s) { return (s || '').toString().normalize('NFC').replace(/\s+/g, ' ').trim(); }
  function fold(s) {
    return plain(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Phần tử có đang hiển thị không (đi ngược lên các thẻ cha, không phụ thuộc layout)
  function isShown(el) {
    try {
      const win = el.ownerDocument.defaultView;
      for (let a = el, d = 0; a && a.nodeType === 1 && d < 15; a = a.parentElement, d++) {
        const cs = win.getComputedStyle(a);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      }
      return true;
    } catch (e) {
      return true;
    }
  }

  // Tìm phần tử "sâu nhất" có chữ khớp, để không bấm nhầm thẻ cha chứa cả menu
  function findClickableByText(targets, root) {
    const doc = root || document;
    const want = targets.map(fold);
    const all = Array.from(doc.querySelectorAll('a, button, li, span, div, td, input[type="button"], input[type="submit"]'));
    const hit = (el) => {
      const t = fold(el.tagName === 'INPUT' ? el.value : el.textContent);
      return want.some((w) => t === w || (t.startsWith(w) && t.length <= w.length + 3));
    };
    const matches = all.filter((el) => hit(el) && isShown(el));
    const deepest = matches.filter((el) => !matches.some((o) => o !== el && el.contains(o)));
    const el = deepest[0];
    return el ? (el.closest('a, button, li') || el) : null;
  }

  // Chọn đúng nút "Nhập" trong cửa sổ Nhập từ Excel (không bấm nhầm "Tải file mẫu", "Đóng"...)
  function pickImportButton(doc) {
    const cands = Array.from(doc.querySelectorAll(
      'input[type="submit"], input[type="button"], button, a[role="button"], a.btn, a.rbButton, a[id*="btn" i], a[id*="Button" i]'));
    const labelOf = (el) => plain(el.value || el.innerText || el.textContent || el.title || '');
    const bad = /mẫu|template|tải xuống|download|đóng|hủy|huỷ|close|cancel|thoát/i;
    const list = cands.filter((el) => isShown(el)).map((el) => ({ el, t: labelOf(el) })).filter((x) => x.t && !bad.test(x.t));
    const prefer = [/^nhập\b/i, /nhập|import|upload|tải lên|thực hiện|đồng ý|lưu|ghi\b/i];
    for (const re of prefer) {
      const m = list.find((x) => re.test(x.t));
      if (m) return m.el;
    }
    return list.length === 1 ? list[0].el : null;
  }

  function findImportIframe() {
    const frames = Array.from(document.querySelectorAll('iframe'));
    for (const f of frames) {
      let href = (f.getAttribute('src') || '') + ' ' + (f.name || '') + ' ' + (f.id || '');
      try {
        if (f.contentWindow && f.contentWindow.location && f.contentWindow.location.href) href += ' ' + f.contentWindow.location.href;
      } catch (e) { /* khác nguồn gốc */ }
      if (/KhaiBaoLichBaoGiangTuExcel/i.test(href)) return f;
    }
    return null;
  }

  // Đọc tuần đang chọn trên trang: "Tuần 11 (16/11/2026 - 21/11/2026)"
  function readWeekFromPage() {
    const re = /Tuần\s*(\d+)\s*\(\s*(\d{1,2}\/\d{1,2}\/\d{4})\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4})\s*\)/i;
    const inputs = Array.from(document.querySelectorAll('input'));
    const pref = inputs.filter((i) => /tuan/i.test((i.id || '') + (i.name || '')));
    for (const el of pref.concat(inputs)) {
      const m = (el.value || '').match(re);
      if (m) return { num: parseInt(m[1], 10), text: `Tuần ${parseInt(m[1], 10)} (${m[2]} - ${m[3]})` };
    }
    return null;
  }

  // Đọc đúng chữ "Họ tên (mã giáo viên)" mà trang đang hiển thị ở ô Giáo viên
  function readTeacherLabelFromPage(name) {
    const key = fold(name);
    for (const el of document.querySelectorAll('input')) {
      const v = plain(el.value);
      if (v && v.length < 90 && fold(v).includes(key) && /\(\d{6,}\)/.test(v)) return v;
    }
    return '';
  }

  // Mở cửa sổ "Tính năng mở rộng -> Nhập từ Excel"
  async function openExcelImportPopup() {
    if (findImportIframe()) return { ok: true };
    const opener = findClickableByText(['Tính năng mở rộng']);
    if (!opener) return { ok: false, reason: 'Không thấy nút "Tính năng mở rộng" trên thanh công cụ.' };
    opener.click();
    for (let i = 0; i < 25; i++) {
      await sleep(120);
      const item = findClickableByText(['Nhập từ Excel', 'Nhập Excel']);
      if (item) {
        item.click();
        return { ok: true };
      }
    }
    return { ok: false, reason: 'Đã mở menu nhưng không thấy mục "Nhập từ Excel".' };
  }

  function newLines(base, cur) {
    const seen = new Set((base || '').split(/\n+/).map(plain));
    return (cur || '').split(/\n+/).map(plain).filter((l) => l && !seen.has(l)).join(' ');
  }

  function iframeText(f) {
    try {
      const b = f.contentDocument && f.contentDocument.body;
      return b ? (b.innerText || b.textContent || '') : '';
    } catch (e) {
      return '';
    }
  }

  const SUCCESS_RE = /thành công|hoàn tất|đã nhập|nhập xong|success/i;
  const ERROR_RE = /lỗi|không hợp lệ|thất bại|sai định dạng|không đúng|error|failed/i;

  function newLineList(base, cur) {
    const seen = new Set((base || '').split(/\n+/).map(plain));
    return (cur || '').split(/\n+/).map(plain).filter((l) => l && !seen.has(l));
  }
  // Lấy đúng MỘT dòng ngắn khớp mẫu (không in dữ liệu bảng xem trước)
  function shortLine(lines, re) {
    return lines.find((l) => re.test(l) && l.length <= 90) || '';
  }

  // Thông báo "Lưu thành công" do chính trang CSDL hiện ra (nằm ngoài cửa sổ nhập)
  function pageSuccessText() {
    const re = /(lưu|nhập|cập nhật|ghi)\s+(dữ liệu\s+)?thành công/i;
    const els = document.querySelectorAll('div, span, p, td, li');
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (el.childElementCount > 3) continue;
      const tx = plain(el.textContent);
      if (tx.length > 90 || !re.test(tx)) continue;
      if (el.closest('#csdl-robot-toast, #csdl-quick-confirm-bar, #csdl-ppct-reminder')) continue;
      if (!isShown(el)) continue;
      return (tx.match(re) || [''])[0];
    }
    return '';
  }

  // Nút "Ghi"/"Lưu" riêng trong cửa sổ nhập (nếu có), khác với nút đã bấm
  function pickSaveButton(doc, exclude) {
    try {
      const cands = Array.from(doc.querySelectorAll('input[type="submit"], input[type="button"], button, a[role="button"], a.btn, a.rbButton'));
      for (const el of cands) {
        if (el === exclude || !isShown(el)) continue;
        const label = plain(el.value || el.textContent || el.title || '');
        if (/^(ghi|lưu)\b/i.test(label) && !/mẫu|đóng|hủy|huỷ/i.test(label)) return el;
      }
    } catch (e) { /* bỏ qua */ }
    return null;
  }

  // Ẩn thanh nổi của tiện ích trong lúc cửa sổ nhập đang mở để không che gì
  function setBarHidden(hidden) {
    const bar = document.getElementById('csdl-quick-confirm-bar');
    if (bar) bar.style.visibility = hidden ? 'hidden' : 'visible';
  }

  // Đưa file vào ô chọn file, bấm đúng nút Nhập, rồi đọc phản hồi THẬT của trang
  async function importExcelIntoPopup(blob, fileName) {
    let iframe = null, doc = null, fileInput = null, sawFrame = false;
    for (let i = 0; i < 60; i++) {
      await sleep(500);
      iframe = findImportIframe();
      if (!iframe) continue;
      sawFrame = true;
      try {
        doc = iframe.contentDocument;
      } catch (e) {
        return { ok: false, status: 'cross', reason: 'Trình duyệt không cho thao tác vào cửa sổ Nhập từ Excel.' };
      }
      if (!doc || doc.readyState === 'loading') continue;
      fileInput = doc.querySelector('input[type="file"]');
      if (fileInput) break;
    }
    if (!fileInput) {
      return { ok: false, status: 'nofile', reason: sawFrame ? 'Không thấy ô chọn file trong cửa sổ "Nhập từ Excel".' : 'Cửa sổ "Nhập từ Excel" không mở ra sau khi bấm menu.' };
    }

    bindIframeOutsideClose(doc);
    const baseText = iframeText(iframe);
    const baseParent = pageSuccessText();
    const file = new File([blob], fileName, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const dt = new DataTransfer();
    dt.items.add(file);
    fileInput.files = dt.files;
    fileInput.dispatchEvent(new Event('input', { bubbles: true }));
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    await sleep(1500); // chờ trang nhận file xong

    const btn = pickImportButton(doc);
    if (btn) btn.click();

    // status: 'success' (xong, có thể đóng cửa sổ) | 'imported' (đã nhập nhưng chưa thấy báo lưu) | 'closed' | 'error' | 'unknown'
    let saveClicked = false;
    let importedLine = '';
    for (let i = 0; i < 40; i++) {
      await sleep(500);
      const f = findImportIframe();
      if (!f) return { ok: true, status: 'closed', text: importedLine, saved: !!pageSuccessText() };
      bindIframeOutsideClose(f.contentDocument);
      const lines = newLineList(baseText, iframeText(f));
      const okLine = shortLine(lines, SUCCESS_RE);
      const parentOk = baseParent ? '' : pageSuccessText();
      if (parentOk || (okLine && /lưu|ghi/i.test(okLine))) {
        return { ok: true, status: 'success', text: parentOk || okLine, saved: true };
      }
      if (okLine) {
        importedLine = okLine;
        const sb = saveClicked ? null : pickSaveButton(f.contentDocument, btn);
        if (sb) { sb.click(); saveClicked = true; continue; }   // cửa sổ có nút Ghi/Lưu riêng: bấm một lần rồi chờ báo lưu
        if (!saveClicked) return { ok: true, status: 'success', text: okLine, saved: false };
      }
      // Cửa sổ chỉ hiện bảng xem trước rồi chờ bấm Ghi/Lưu: sau khoảng 2 giây chưa có báo gì thì bấm nút đó một lần
      if (!saveClicked && !okLine && i >= 4) {
        const sb2 = pickSaveButton(f.contentDocument, btn);
        if (sb2) { sb2.click(); saveClicked = true; continue; }
      }
      const errLine = i >= 2 ? shortLine(lines, ERROR_RE) : '';
      if (errLine && !okLine) return { ok: false, status: 'error', text: errLine };
    }
    if (importedLine) return { ok: true, status: 'imported', text: importedLine, saved: false };
    if (!btn) return { ok: false, status: 'nobutton', reason: 'Không xác định được nút "Nhập" trong cửa sổ.' };
    return { ok: true, status: 'unknown', text: '', saved: false };
  }

  // Nhắc nhở nổi bật, không tự tắt (dùng cho tuần đầu học kỳ 2)
  function showPersistentReminder(html) {
    const old = document.getElementById('csdl-ppct-reminder');
    if (old) old.remove();
    const box = document.createElement('div');
    box.id = 'csdl-ppct-reminder';
    box.setAttribute('role', 'alertdialog');
    box.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:99999999;max-width:560px;width:calc(100% - 32px);' +
      'background:#FFF8E1;color:#3B2A12;border:2px solid #FFB703;border-radius:14px;padding:14px 16px;font:14px/1.5 system-ui,Segoe UI,sans-serif;' +
      'box-shadow:0 10px 30px rgba(120,70,0,.35)';
    box.innerHTML = '<div style="display:flex;gap:12px;align-items:flex-start"><div style="font-size:26px;line-height:1">&#127803;</div><div style="flex:1">' + html +
      '<div style="margin-top:10px;text-align:right"><button type="button" id="csdl-ppct-ok" style="border:0;border-radius:9px;padding:7px 16px;font-weight:700;cursor:pointer;' +
      'color:#4A2C0A;background:linear-gradient(135deg,#FFE27A,#FFB703 55%,#FB8500)">Đã hiểu</button></div></div></div>';
    document.body.appendChild(box);
    document.getElementById('csdl-ppct-ok').addEventListener('click', () => box.remove());
  }

  function whenBridgeReady(cb) {
    let tries = 0;
    const iv = setInterval(() => {
      if (document.documentElement.getAttribute('data-csdl-bridge') === 'ready') {
        clearInterval(iv);
        cb(true);
      } else if (++tries > 40) {
        clearInterval(iv);
        cb(false);
      }
    }, 150);
  }

  // Nhờ bridge lùi về các tuần trước đọc số PPCT thật, rồi tự quay lại tuần hiện tại
  function readPpctProgress(week, needed) {
    return new Promise((resolve) => {
      let done = false;
      let timer = null;
      const onRes = (e) => {
        let d = e.detail;
        if (typeof d === 'string') { try { d = JSON.parse(d); } catch (err) { d = null; } }
        finish(d || { success: false, error: 'Không đọc được kết quả từ trang.' });
      };
      const finish = (r) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener('CSDL_PROGRESS_RESULT', onRes);
        try { sessionStorage.removeItem('csdl_restore_week'); } catch (e) { /* bỏ qua */ }
        resolve(r);
      };
      timer = setTimeout(() => finish({ success: false, error: 'Quá thời gian chờ khi đọc tuần trước.', timeout: true }), 70000);
      window.addEventListener('CSDL_PROGRESS_RESULT', onRes);
      // Đánh dấu: nếu trang tải lại giữa chừng thì lần khởi động sau sẽ tự đưa bảng về đúng tuần
      try { sessionStorage.setItem('csdl_restore_week', JSON.stringify({ num: week.num, ts: Date.now() })); } catch (e) { /* bỏ qua */ }
      whenBridgeReady((ok) => {
        if (!ok) { finish({ success: false, error: 'Không nạp được page_bridge.js.' }); return; }
        window.dispatchEvent(new CustomEvent('CSDL_RUN_READ_PROGRESS', { detail: JSON.stringify({ needed: needed, maxBack: 3 }) }));
      });
    });
  }

  function restoreWeekIfNeeded() {
    if (pageKind() !== 'lbg') return;
    let job = null;
    try { job = JSON.parse(sessionStorage.getItem('csdl_restore_week') || 'null'); } catch (e) { job = null; }
    try { sessionStorage.removeItem('csdl_restore_week'); } catch (e) { /* bỏ qua */ }
    if (!job || !job.num || Date.now() - job.ts > 180000) return;
    try { sessionStorage.setItem('csdl_skip_progress', '1'); } catch (e) { /* bỏ qua */ }
    whenBridgeReady(() => {
      window.dispatchEvent(new CustomEvent('CSDL_RUN_RESTORE_WEEK', { detail: JSON.stringify({ num: job.num }) }));
      showToastNotification(`ℹ️ Trang đã tải lại khi đọc tuần trước. Robot đưa bảng về <b>Tuần ${job.num}</b>. Thầy/Cô bấm Tự Động Điền lại nhé (lần này chưa đọc được số PPCT tuần trước).`, false, 15000);
    });
  }

  function offerManualImport(blob, fileName, why) {
    window.LbgExcelEngine.downloadBlob(blob, fileName);
    showToastNotification(
      `⚠️ <strong>${escHtml(why)}</strong><br>Đã tải file <b>${escHtml(fileName)}</b> về máy. Thầy/Cô bấm <b>Tính năng mở rộng → Nhập từ Excel</b>, chọn file này rồi bấm Nhập.`,
      true, 20000);
  }

  function clickSaveButton() {
    const btn = document.getElementById('ctl00_ContentPlaceHolder1_ctl00_RadToolBar1_i0_btnGhi') ||
      findClickableByText(['Ghi']);
    if (btn) btn.click();
    return !!btn;
  }

  async function runFillFlow(teacherName, teacherTkb) {
    if (typeof window.LbgExcelEngine === 'undefined' || typeof XLSX === 'undefined') {
      throw new Error('Bộ máy Excel chưa sẵn sàng. Vui lòng F5 lại trang.');
    }
    const week = readWeekFromPage();
    if (!week) {
      showToastNotification('⚠️ Không đọc được <b>Tuần</b> đang chọn trên trang. Thầy/Cô chọn tuần ở ô "Tuần" rồi bấm lại.', true, 9000);
      return;
    }
    const teacherTitle = readTeacherLabelFromPage(teacherName);

    // Bước đọc tiến độ PPCT thật từ các tuần trước (để mọi giáo viên đều có số tiết đúng tiến độ)
    let progress = [];
    let progressNote = '';
    let firstWeekRule = '';
    const needed = window.LbgExcelEngine.neededPairs(teacherTkb, window.TEMPLATE_LBG_BASE64);
    let skipProgress = false;
    try { skipProgress = sessionStorage.getItem('csdl_skip_progress') === '1'; } catch (e) { skipProgress = false; }
    if (skipProgress) {
      progressNote = 'Chưa đọc số PPCT ở tuần trước vì trang tải lại khi đổi tuần.';
    } else {
      showToastNotification('🔍 <strong>Đang đọc số tiết PPCT ở các tuần trước trên CSDL...</strong><br>Bảng sẽ tạm chuyển sang tuần trước rồi tự quay lại.', false, 25000);
      const pr = await readPpctProgress(week, needed);
      const nowWeek = readWeekFromPage();
      if (!nowWeek || nowWeek.num !== week.num) {
        showToastNotification(`⚠️ Không quay lại được <b>Tuần ${week.num}</b> sau khi đọc tuần trước. Thầy/Cô chọn lại tuần ở ô "Tuần" rồi bấm lại nhé.`, true, 15000);
        return;
      }
      if (pr.firstWeek) {
        // Tuần đầu của học kỳ: không có tuần trước trong học kỳ để nối tiếp
        const sem = pr.semester || 0;
        if (sem === 1 || (!sem && week.num === 1)) {
          firstWeekRule = 'start1';
          progress = needed.map((p) => ({ mon: p.mon, lop: p.lop, maxPpct: 0 }));
        } else {
          firstWeekRule = 'blank';
        }
      } else {
        progress = pr.entries || [];
        if (!pr.success) progressNote = 'Không đọc được số PPCT ở tuần trước' + (pr.error ? ' (' + pr.error + ')' : '') + '.';
      }
    }

    showToastNotification(`🚀 <strong>Đang tạo lịch báo giảng ${escHtml(week.text)} cho ${escHtml(teacherName)}...</strong>`, false, 8000);

    const genFn = (ex) => window.LbgExcelEngine.generateWeekExcel(week.num, teacherTkb, window.TEMPLATE_LBG_BASE64,
      { teacherTitle: teacherTitle, weekText: week.text, progress: progress, blankPpct: firstWeekRule === 'blank', excludePairs: ex });
    const gen0 = genFn([]);
    const suspects = firstWeekRule ? [] : suspectPairs(needed, progress);
    let info = gen0.info;
    if (firstWeekRule === 'blank') {
      pendingReminder = ('<b>Tuần đầu học kỳ 2:</b> cột <b>Tiết theo PPCT</b> đang để <b>trống</b>. Thầy/Cô điền số tiết PPCT ' +
        '(thường nối tiếp học kỳ 1; ví dụ môn 2 tiết/tuần kết thúc ở tiết 36 thì tuần này bắt đầu từ 37) rồi bấm <b>Ghi</b>. ' +
        'Từ tuần sau, robot sẽ tự nối tiếp số PPCT cho Thầy/Cô.');
    }
    const fileName = `LichBaoGiang_Tuan${week.num}_${teacherName.replace(/\s+/g, '')}.xlsx`;
    if (info.written === 0) {
      showToastNotification('⚠️ Thời khóa biểu của Thầy/Cô không có tiết nào để nạp.', true, 8000);
      return;
    }

    showToastNotification(`📄 Đã tạo file (${info.written} tiết). Đang mở "Nhập từ Excel"...`, false, 8000);
    setBarHidden(true);
    const opened = await openExcelImportPopup();
    if (!opened.ok) { offerManualImport(gen0.blob, fileName, opened.reason); return; }

    showToastNotification('📂 Đang đưa file vào cửa sổ Nhập từ Excel...', false, 8000);
    let gen = gen0;
    let res = await importExcelIntoPopup(gen.blob, fileName);
    let excludedPairs = [];

    if (res.status === 'cross') {
      // Đường dự phòng: nhờ script trong iframe tự nạp
      const f = findImportIframe();
      if (f && f.contentWindow) {
        const buf = await gen.blob.arrayBuffer();
        f.contentWindow.postMessage({ type: 'CSDL_AUTO_IMPORT_EXCEL', arrayBuffer: buf, fileName: fileName }, '*');
        showToastNotification('📨 Đã gửi file vào cửa sổ Nhập từ Excel. Thầy/Cô xem kết quả trong cửa sổ đó rồi kiểm tra bảng nhé.', false, 12000);
        return;
      }
    }
    // Trang từ chối file mà có lớp chưa từng thấy ở các tuần trước (có thể chưa được phân công): thử lại không có lớp đó
    if (res.status === 'error' && suspects.length) {
      showToastNotification('🔁 Trang từ chối file. Robot thử lại, bỏ các lớp mới (có thể chưa được phân công)...', false, 9000);
      await closeImportPopup();
      const gen2 = genFn(suspects.map((p) => pairKey(p.mon, p.lop)));
      if (gen2.info.written > 0) {
        const opened2 = await openExcelImportPopup();
        if (opened2.ok) {
          const res2 = await importExcelIntoPopup(gen2.blob, fileName);
          if (res2.ok) { gen = gen2; res = res2; excludedPairs = suspects; info = gen2.info; }
        }
      }
    }
    if (!res.ok && res.status !== 'error') { offerManualImport(gen.blob, fileName, res.reason || 'Không nạp được file tự động.'); return; }
    if (res.status === 'error') {
      offerManualImport(gen.blob, fileName, 'Trang báo lỗi khi nhập: "' + (res.text || '') + '"');
      return;
    }

    // Đóng cửa sổ "Nhập từ Excel" TRƯỚC khi báo hoàn thành, để thông báo không che dấu × của cửa sổ
    let popupNote = '';
    if (res.status === 'success') {
      const closed = await closeImportPopup();
      setBarHidden(false);
      if (!closed) popupNote = 'Robot chưa đóng được cửa sổ "Nhập từ Excel", Thầy/Cô đóng bằng dấu ×.';
    } else if (res.status === 'closed') {
      setBarHidden(false);
    } else {
      popupNote = 'Chưa thấy trang báo <b>lưu thành công</b>. Thầy/Cô kiểm tra bảng, bấm <b>Ghi</b> (nếu cần) rồi đóng cửa sổ nhập bằng dấu ×.';
    }

    // Đối chiếu: đọc lại bảng xem các tiết đã có đủ chưa (chỉ đọc, không sửa)
    let verifyNote = '';
    await sleep(1200);
    const vf = await verifyAgainstGrid(info);
    if (vf.readable) {
      if (!vf.missing.length && !vf.wrong.length) verifyNote = `Đã đối chiếu bảng: đủ ${vf.total} cặp môn-lớp như dự kiến.`;
      else verifyNote = 'Đối chiếu bảng: ' + vf.missing.map((x) => 'chưa thấy ' + escHtml(x)).concat(vf.wrong.map(escHtml)).join('; ') + '. (Có thể bảng chưa tải lại, Thầy/Cô kiểm tra giúp.)';
    }

    const notes = [];
    if (firstWeekRule === 'start1') notes.push('Tuần đầu học kỳ 1: số <b>Tiết theo PPCT</b> bắt đầu từ 1 theo mặc định (tiết đầu của mỗi lớp là 1, các tiết sau tăng dần). Thầy/Cô kiểm tra lại trước khi Ghi.');
    else if (info.ppctFromProgress) {
      const srcWeeks = {};
      progress.forEach((e) => { if (e.weekNum) srcWeeks[e.weekNum] = (srcWeeks[e.weekNum] || 0) + 1; });
      const parts = Object.keys(srcWeeks).sort((a, b) => b - a).map((w) => `Tuần ${w} (${srcWeeks[w]} lớp)`);
      notes.push(`Số <b>Tiết theo PPCT</b> được nối tiếp từ: ${parts.join(', ')}.`);
      const farthest = Math.min.apply(null, Object.keys(srcWeeks).map(Number));
      if (isFinite(farthest) && farthest < week.num - 1) {
        notes.push(`<b>Tuần ${week.num - 1} chưa có số PPCT</b> nên robot nối tiếp từ tuần xa hơn. Nếu Thầy/Cô có dạy tuần ${week.num - 1}, hãy khai báo tuần đó trước rồi chạy lại để số không bị thiếu.`);
      }
    }
    if (progressNote) notes.push(escHtml(progressNote));
    if (info.ppctMissingList.length && firstWeekRule !== 'blank') notes.push('Chưa có số PPCT (để trống): ' + info.ppctMissingList.map(escHtml).join(', ') + '. Thầy/Cô nhập tay giúp.');
    if (info.warnings.length) notes.push('Lưu ý: ' + info.warnings.map(escHtml).join('; ') + '.');
    if (excludedPairs.length) notes.push('<b>Chưa điền</b> (lớp mới, có thể chưa được phân công trên CSDL): ' + excludedPairs.map((p) => escHtml(p.mon + ' ' + p.lop)).join(', ') + '. Nhờ người phân công chuyên môn thêm lớp rồi chạy lại để bổ sung.');
    if (verifyNote) notes.push(verifyNote);
    const saved = res.saved === true;
    const siteMsg = res.text ? `<br>Trang báo: “${escHtml(res.text)}”` : '';
    const head = saved ? '✅ <strong>Đã điền và lưu xong lịch báo giảng</strong>'
      : res.status === 'success' ? '✅ <strong>Trang báo nhập thành công</strong>'
      : res.status === 'closed' ? '📨 <strong>Đã nhập file, cửa sổ nhập đã tự đóng</strong>'
      : '📨 <strong>Đã nhập file nhưng chưa thấy trang báo lưu</strong>';
    const tail = saved ? 'Thầy/Cô <b>kiểm tra bảng</b> lần nữa nhé.' : 'Thầy/Cô <b>kiểm tra bảng rồi bấm nút Ghi</b>.';

    if (AUTO_SAVE_AFTER_IMPORT && res.status !== 'unknown') {
      await sleep(1200);
      clickSaveButton();
      showToastNotification(`${head} (${info.written} tiết, ${escHtml(week.text)}). Đã bấm Ghi.${siteMsg}`, false, 14000);
      return;
    }
    showToastNotification(
      `${head} (${info.written} tiết, ${escHtml(week.text)}).${siteMsg}<br>${tail}${popupNote ? '<br>' + popupNote : ''}${notes.length ? '<br>' + notes.join('<br>') : ''}`,
      false, 20000);
  }

  let toastOutsideBound = false;

  function hideToast(toast) {
    if (!toast) return;
    clearTimeout(toast._timer);
    toast.style.opacity = '0';
    toast.style.pointerEvents = 'none';
    toast.dataset.hidden = '1';
  }

  // Bấm vào bất kỳ chỗ nào NGOÀI thông báo thì thông báo đóng ngay. Không chặn sự kiện: cú bấm vẫn đi tiếp xuống trang.
  function onOutsidePointer(e) {
    const toast = document.getElementById('csdl-robot-toast');
    if (!toast || toast.dataset.hidden === '1') return;
    if (e.target && toast.contains(e.target)) return;
    hideToast(toast);
  }

  function bindToastOutsideClose() {
    if (toastOutsideBound) return;
    toastOutsideBound = true;
    document.addEventListener('mousedown', onOutsidePointer, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideToast(document.getElementById('csdl-robot-toast'));
    }, true);
  }

  // Cửa sổ "Nhập từ Excel" là một khung riêng: gắn cùng cơ chế để bấm trong cửa sổ đó cũng đóng thông báo
  function bindIframeOutsideClose(doc) {
    try {
      if (!doc || doc.__csdlBound) return;
      doc.__csdlBound = true;
      doc.addEventListener('mousedown', onOutsidePointer, true);
    } catch (e) { /* bỏ qua */ }
  }

  function showToastNotification(message, isError = false, holdMs = 4500) {
    let toast = document.getElementById('csdl-robot-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'csdl-robot-toast';
      toast.setAttribute('role', 'status');
      toast.style.cssText = `
        position: fixed; bottom: 20px; left: 20px; z-index: 99999999;
        padding: 12px 38px 12px 18px; border-radius: 12px; font-weight: 700; font-size: 13px;
        box-shadow: 4px 4px 0px #0F172A; border: 2px solid #0F172A;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        transition: opacity 0.3s ease; max-width: 440px; line-height: 1.4;
      `;
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'csdl-toast-x';
      x.setAttribute('aria-label', 'Đóng thông báo');
      x.textContent = '×';
      x.style.cssText = 'position:absolute;top:4px;right:8px;border:0;background:none;font-size:20px;line-height:1;cursor:pointer;color:inherit;font-weight:700;padding:2px 4px';
      x.addEventListener('click', (e) => { e.stopPropagation(); hideToast(toast); });
      const body = document.createElement('div');
      body.className = 'csdl-toast-body';
      toast.appendChild(x);
      toast.appendChild(body);
      document.body.appendChild(toast);
    }
    toast.style.background = isError ? '#FEE2E2' : '#D1FAE5';
    toast.style.color = isError ? '#991B1B' : '#065F46';
    toast.querySelector('.csdl-toast-body').innerHTML = message;
    delete toast.dataset.hidden;
    toast.style.pointerEvents = 'auto';
    toast.style.opacity = '1';
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => hideToast(toast), holdMs);
    bindToastOutsideClose();
  }

  // NÚT 1: TỰ ĐỘNG ĐIỀN LỊCH BÁO GIẢNG
  function runOneClickFillLbg() {
    if (fillRunning) {
      showToastNotification('⏳ Robot đang nạp lịch báo giảng, Thầy/Cô chờ chút nhé...', false, 3000);
      return;
    }
    getActiveTeacher((teacherName) => {
      if (!teacherName) {
        showToastNotification('⚠️ Vui lòng mở tiện ích trên góc Chrome và bấm chọn Tên Thầy/Cô trước nhé!', true);
        return;
      }

      chrome.storage.local.get(['csdl_tkb_config'], (res) => {
        const schoolTkb = window.DEFAULT_SCHOOL_TKB || {};
        let teacherTkb = res.csdl_tkb_config;

        if (!teacherTkb || !teacherTkb.lessons || teacherTkb.lessons.length === 0 || teacherTkb.teacherName !== teacherName) {
          teacherTkb = schoolTkb[teacherName];
        }

        if (!teacherTkb || !teacherTkb.lessons || teacherTkb.lessons.length === 0) {
          showToastNotification(`⚠️ Giáo viên "${escHtml(teacherName)}" chưa có dữ liệu tiết dạy trong Thời khóa biểu.`, true);
          return;
        }

        fillRunning = true;
        runFillFlow(teacherName, teacherTkb)
          .catch((err) => showToastNotification('⚠️ Lỗi: ' + escHtml((err && err.message) || err), true, 12000))
          .finally(() => {
            fillRunning = false;
            setBarHidden(false);
            if (pendingReminder) { showPersistentReminder(pendingReminder); pendingReminder = ''; }
          });
      });
    });
  }

  // ===========================================================================
  // THANH CÔNG CỤ NỔI SIÊU GỌN 2 NÚT & DI CHUYỂN BẤT KỲ VỊ TRÍ NÀO
  // ===========================================================================

  function makeBarDraggable(bar) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;

    // Khôi phục vị trí người dùng đã kéo trước đó
    const saved = localStorage.getItem('csdl_drag_toolbar_pos');
    if (saved) {
      try {
        const { top, left } = JSON.parse(saved);
        if (top >= 0 && left >= 0 && top < window.innerHeight && left < window.innerWidth) {
          bar.style.top = top + 'px';
          bar.style.left = left + 'px';
          bar.style.bottom = 'auto';
          bar.style.right = 'auto';
        }
      } catch (e) {}
    }

    bar.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
      if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
      e.preventDefault();
      pos3 = e.clientX;
      pos4 = e.clientY;
      document.onmouseup = closeDragElement;
      document.onmousemove = elementDrag;
      bar.style.cursor = 'grabbing';
      bar.style.transition = 'none';
    }

    function elementDrag(e) {
      e.preventDefault();
      pos1 = pos3 - e.clientX;
      pos2 = pos4 - e.clientY;
      pos3 = e.clientX;
      pos4 = e.clientY;

      const newTop = Math.max(5, Math.min(window.innerHeight - bar.offsetHeight - 5, bar.offsetTop - pos2));
      const newLeft = Math.max(5, Math.min(window.innerWidth - bar.offsetWidth - 5, bar.offsetLeft - pos1));

      bar.style.top = newTop + 'px';
      bar.style.left = newLeft + 'px';
      bar.style.bottom = 'auto';
      bar.style.right = 'auto';
    }

    function closeDragElement() {
      document.onmouseup = null;
      document.onmousemove = null;
      bar.style.cursor = 'grab';
      localStorage.setItem('csdl_drag_toolbar_pos', JSON.stringify({
        top: bar.offsetTop,
        left: bar.offsetLeft
      }));
    }
  }

  function injectMinimalToolbar() {
    if (document.getElementById('csdl-quick-confirm-bar')) return;

    const bar = document.createElement('div');
    bar.id = 'csdl-quick-confirm-bar';
    bar.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #FFFDF5;
      border: 2px solid #0F172A;
      border-radius: 14px;
      padding: 6px 10px;
      box-shadow: 4px 4px 0px #0F172A;
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: grab;
      user-select: none;
      font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "Segoe UI", Roboto, sans-serif;
    `;

    bar.innerHTML = `
      <!-- TAY CẦM DI CHUYỂN -->
      <div id="csdl-drag-grip" title="Bấm giữ chuột để kéo di chuyển thanh này tới bất kỳ vị trí nào trên màn hình" style="
        font-size: 16px;
        color: #94A3B8;
        cursor: grab;
        padding: 0 4px;
        display: flex;
        align-items: center;
        letter-spacing: -2px;
      ">⠿</div>

      <!-- NÚT 1: TỰ ĐỘNG ĐIỀN LỊCH BÁO GIẢNG -->
      <button id="csdl-btn-quick-tkb" style="
        background: #2563EB;
        color: white;
        border: 2px solid #0F172A;
        border-radius: 10px;
        padding: 9px 16px;
        font-weight: 800;
        font-size: 13px;
        cursor: pointer;
        box-shadow: 2px 2px 0px #0F172A;
        display: flex;
        align-items: center;
        gap: 6px;
        transition: transform 0.1s ease;
      ">⚡ Tự Động Điền</button>

      <!-- NÚT 2: HOÀN THÀNH TUẦN -->
      <button id="csdl-btn-quick-confirm" style="
        background: #10B981;
        color: white;
        border: 2px solid #0F172A;
        border-radius: 10px;
        padding: 9px 16px;
        font-weight: 800;
        font-size: 13px;
        cursor: pointer;
        box-shadow: 2px 2px 0px #0F172A;
        display: flex;
        align-items: center;
        gap: 6px;
        transition: transform 0.1s ease;
      ">✅ Hoàn Thành Tuần</button>
    `;

    document.body.appendChild(bar);
    makeBarDraggable(bar);

    document.getElementById('csdl-btn-quick-tkb').onclick = () => {
      runOneClickFillLbg();
    };

    document.getElementById('csdl-btn-quick-confirm').onclick = () => {
      injectBridgeScript();
      window.dispatchEvent(new CustomEvent('CSDL_RUN_CONFIRM_DONE'));
    };
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (!enabled) {
      sendResponse({ success: false, disabled: true });
      return;
    }
    if (request.action === 'CONFIG_SAVED') {
      triggerAutoLogin(request.data);
      sendResponse({ success: true });
    } else if (request.action === 'CONFIRM_DONE') {
      injectBridgeScript();
      window.dispatchEvent(new CustomEvent('CSDL_RUN_CONFIRM_DONE'));
      sendResponse({ success: true });
    } else if (request.action === 'AUTO_FILL_TKB') {
      runOneClickFillLbg();
      sendResponse({ success: true });
    }
  });

  // ===========================================================================
  // v5.7.0 - ĐỐI CHIẾU BẢNG SAU KHI NHẬP VÀ XỬ LÝ LỚP CHƯA ĐƯỢC PHÂN CÔNG (điền từng tuần, bán tự động)
  // ===========================================================================
  let rpcSeq = 0;

  // Gửi một lệnh ĐỌC sang page_bridge.js (chạy trong trang) rồi chờ kết quả
  function callBridge(cmd, args, timeoutMs) {
    return new Promise((resolve) => {
      const id = 'r' + (++rpcSeq);
      let timer = null;
      const cleanup = () => { clearTimeout(timer); window.removeEventListener('CSDL_RPC_RESULT', onRes); };
      const onRes = (e) => {
        let d = e.detail;
        if (typeof d === 'string') { try { d = JSON.parse(d); } catch (err) { d = null; } }
        if (!d || d.id !== id) return;
        cleanup();
        resolve({ ok: !!d.ok, data: d.data || {} });
      };
      window.addEventListener('CSDL_RPC_RESULT', onRes);
      timer = setTimeout(() => { cleanup(); resolve({ ok: false, data: { error: 'Quá thời gian chờ trang phản hồi.' } }); }, timeoutMs || 30000);
      whenBridgeReady((ready) => {
        if (!ready) { cleanup(); resolve({ ok: false, data: { error: 'Không nạp được page_bridge.js.' } }); return; }
        window.dispatchEvent(new CustomEvent('CSDL_RPC', { detail: JSON.stringify({ id: id, cmd: cmd, args: args || {} }) }));
      });
    });
  }

  function pairKey(mon, lop) { return window.LbgExcelEngine.pairKey(mon, lop); }

  // Các cặp môn-lớp chưa từng thấy ở các tuần trước (có thể là lớp mới chưa được phân công trên CSDL)
  function suspectPairs(needed, progress) {
    if (!progress || !progress.length) return [];
    const seen = new Set(progress.map((e) => pairKey(e.mon, e.lop)));
    return needed.filter((p) => !seen.has(pairKey(p.mon, p.lop)));
  }

  // Đọc lại bảng và đối chiếu từng cặp môn-lớp (số tiết và số PPCT cuối) với dự kiến. Chỉ đọc, không sửa.
  async function verifyAgainstGrid(info) {
    const r = await callBridge('gridEntries', {}, 20000);
    if (!r.ok || !r.data || !r.data.ok) return { readable: false };
    const map = {};
    (r.data.entries || []).forEach((e) => { map[pairKey(e.mon, e.lop)] = e; });
    const missing = [], wrong = [];
    Object.keys(info.pairCounts || {}).forEach((k) => {
      const exp = info.pairCounts[k], got = map[k];
      if (!got) { missing.push(`${exp.mon} ${exp.lop}`); return; }
      if (got.count !== exp.n) wrong.push(`${exp.mon} ${exp.lop}: bảng có ${got.count}/${exp.n} tiết`);
      const rg = info.ppctRanges && info.ppctRanges[k];
      if (rg && got.maxPpct !== rg.last) wrong.push(`${exp.mon} ${exp.lop}: PPCT cuối là ${got.maxPpct}, dự kiến ${rg.last}`);
    });
    return { readable: true, missing: missing, wrong: wrong, total: Object.keys(info.pairCounts || {}).length };
  }

  // Đóng cửa sổ "Nhập từ Excel" (nếu trang chưa tự đóng)
  async function closeImportPopup() {
    if (!findImportIframe()) return true;
    const btn = document.querySelector('.rwCloseButton');
    if (btn) btn.click();
    for (let i = 0; i < 12; i++) {
      await sleep(250);
      if (!findImportIframe()) return true;
    }
    return !findImportIframe();
  }

  // ===========================================================================
  // v5.7.0 — KHỞI ĐỘNG CÓ ĐIỀU KIỆN
  // Chỉ chạy ở đúng 2 trang (Đăng nhập, Khai báo lịch báo giảng) và chỉ khi công tắc đang BẬT.
  // Các trang khác của CSDL (giáo án, ký duyệt...) hoàn toàn không bị tiện ích chạm vào.
  // ===========================================================================
  function pageKind() {
    const p = location.pathname.toLowerCase();
    if (p.endsWith('/login.aspx')) return 'login';
    if (p.endsWith('/khaibaolichbaogiang.aspx')) return 'lbg';
    return '';
  }

  let enabled = true;
  let booted = false;
  let observer = null;
  let observerTimer = null;

  function checkAndInit() {
    const kind = pageKind();
    if (kind === 'login') {
      getTeacherConfig((cfg) => { triggerAutoLogin(cfg); });
    } else if (kind === 'lbg') {
      injectMinimalToolbar();
    }
  }

  function boot() {
    if (booted || !pageKind()) return;
    booted = true;
    injectBridgeScript();
    const start = () => {
      if (!enabled) return;
      checkAndInit();
      restoreWeekIfNeeded();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();

    if (pageKind() === 'lbg') {
      // Trang dùng AJAX nên thanh có thể bị xóa khi tải lại bảng: kiểm tra nhẹ, có giãn nhịp
      observer = new MutationObserver(() => {
        if (observerTimer) return;
        observerTimer = setTimeout(() => {
          observerTimer = null;
          if (enabled && !document.getElementById('csdl-quick-confirm-bar')) injectMinimalToolbar();
        }, 400);
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  function teardown() {
    booted = false;
    if (observer) { observer.disconnect(); observer = null; }
    if (observerTimer) { clearTimeout(observerTimer); observerTimer = null; }
    ['csdl-quick-confirm-bar', 'csdl-robot-toast', 'csdl-robot-banner', 'csdl-ppct-reminder'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
  }

  chrome.storage.local.get(['csdl_enabled'], (res) => {
    enabled = !res || res.csdl_enabled !== false;
    if (enabled) boot();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.csdl_enabled) return;
    enabled = changes.csdl_enabled.newValue !== false;
    if (enabled) boot();
    else teardown();
  });

})();
