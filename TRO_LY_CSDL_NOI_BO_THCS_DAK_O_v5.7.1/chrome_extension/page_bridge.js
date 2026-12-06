// page_bridge.js - Telerik Engine THCS Đăk Ơ v5.7.0 (Sloppy Mode)
// Tác quyền: © 2026 Thầy Nông Văn Hùng và Cộng đồng AI Giáo dục Đồng Nai

(function () {
  console.log('[CSDL Robot] Khởi động Telerik Engine THCS Đăk Ơ v5.7.0...');

  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function notify(msg, isDone, isError) {
    // v5.7.0: gửi dưới dạng chuỗi JSON để content.js (thế giới khác) đọc được
    window.dispatchEvent(new CustomEvent('CSDL_BRIDGE_PROGRESS', {
      detail: JSON.stringify({ message: msg, isDone: !!isDone, isError: !!isError })
    }));
  }

  function norm(s) {
    return (s || '').normalize('NFC').toLowerCase();
  }

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // CHỈ đúng Trường THCS Đăk Ơ (mã 70691515).
  // Không dùng "có chữ THCS + Đăk Ơ" vì "Trường TH&THCS Trương Định (70691426) - Xã Đăk Ơ" cũng thỏa.
  function isDakOThcs(txt) {
    var t = norm(txt);
    if (!t) return false;
    if (t.indexOf('mầm non') !== -1 || t.indexOf('tiểu học') !== -1) return false;
    if (t.indexOf('70691515') !== -1) return true;
    return /trường thcs đ[ăắ]k ơ/.test(t);
  }

  // Chờ ASP.NET AJAX PostBack hoàn tất hoàn toàn
  function waitForAjaxPostBack(minWaitMs, maxWaitMs) {
    if (!minWaitMs) minWaitMs = 1200;
    if (!maxWaitMs) maxWaitMs = 10000;
    
    return new Promise(function (resolve) {
      setTimeout(function () {
        var start = Date.now();
        var timer = setInterval(function () {
          var isBusy = false;
          try {
            if (window.Sys && window.Sys.WebForms && window.Sys.WebForms.PageRequestManager) {
              isBusy = window.Sys.WebForms.PageRequestManager.getInstance().get_isInAsyncPostBack();
            }
          } catch (e) {
            isBusy = false;
          }
          if (!isBusy || (Date.now() - start >= maxWaitMs)) {
            clearInterval(timer);
            setTimeout(resolve, 500); // Chờ Telerik render lại DOM
          }
        }, 150);
      }, minWaitMs);
    });
  }

  // Hàm chọn item an toàn tuyệt đối không bao giờ kích hoạt lỗi strict mode caller/callee
  function clickSelectComboItem(inputId, targetFilter) {
    return new Promise(function (resolve) {
      var inp = document.getElementById(inputId);
      if (!inp) {
        resolve(false);
        return;
      }

      // Mở dropdown trong một detached macro-task (khởi tạo callstack độc lập)
      setTimeout(function () {
        try {
          inp.focus();
          inp.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
          inp.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
          inp.click();
        } catch (e) {
          console.warn('Error opening dropdown:', e);
        }

        setTimeout(function () {
          try {
            var dropDowns = document.querySelectorAll('.RadComboBoxDropDown');
            var targetLi = null;

            for (var d = 0; d < dropDowns.length; d++) {
              var dd = dropDowns[d];
              var items = dd.querySelectorAll('.rcbItem');
              for (var i = 0; i < items.length; i++) {
                var it = items[i];
                var txt = (it.innerText || '').trim();
                var matched = false;

                if (typeof targetFilter === 'function') {
                  matched = targetFilter(txt, it);
                } else {
                  matched = txt.toLowerCase().includes(targetFilter.toLowerCase());
                }

                if (matched) {
                  targetLi = it;
                  break;
                }
              }
              if (targetLi) break;
            }

            if (targetLi) {
              targetLi.scrollIntoView({ block: 'nearest' });
              targetLi.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
              targetLi.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
              targetLi.click();
              resolve(true);
              return;
            }

            // Fallback Telerik Client API
            var comboId = inputId.replace(/_Input$/, '');
            if (typeof window.$find === 'function') {
              var combo = window.$find(comboId);
              if (combo && typeof combo.get_items === 'function') {
                var cItems = combo.get_items();
                for (var ci = 0; ci < cItems.get_count(); ci++) {
                  var itemObj = cItems.getItem(ci);
                  var itemText = itemObj ? itemObj.get_text() : '';
                  var isMatch = false;
                  if (typeof targetFilter === 'function') {
                    isMatch = targetFilter(itemText, null);
                  } else {
                    isMatch = itemText.toLowerCase().includes(targetFilter.toLowerCase());
                  }
                  if (isMatch) {
                    itemObj.select();
                    resolve(true);
                    return;
                  }
                }
              }
            }
            resolve(false);
          } catch (err) {
            console.warn('clickSelectComboItem error:', err);
            resolve(false);
          }
        }, 350);
      }, 0);
    });
  }

  // Thực thi quy trình đăng nhập dành riêng cho THCS Đăk Ơ
  async function runDakOFlow(cfg) {
    try {
      notify('⏳ Đang kết nối điều khiển CSDL Đồng Nai...', false);

      // =====================================================================
      // 1. CẤP HỌC: Trung học cơ sở
      // =====================================================================
      var inpCap = document.getElementById('ctl00_ContentPlaceHolder1_ctl00_cbCapHoc_Input');
      var curCap = inpCap ? (inpCap.value || '').trim() : '';

      if (!curCap.toLowerCase().includes('trung học cơ sở')) {
        notify('⏳ Đang chọn Cấp học: <strong>Trung học cơ sở</strong>...', false);
        await clickSelectComboItem('ctl00_ContentPlaceHolder1_ctl00_cbCapHoc_Input', 'Trung học cơ sở');
        // CHỜ POSTBACK CẤP HỌC (Server CSDL mất ~2.5 - 3 giây)
        await waitForAjaxPostBack(2500, 10000);
      }

      // =====================================================================
      // 2. PHƯỜNG / XÃ: Xã Đăk Ơ
      // =====================================================================
      var inpXa = document.getElementById('ctl00_ContentPlaceHolder1_ctl00_rcbPhongGD_Input');
      var curXa = inpXa ? (inpXa.value || '').trim() : '';

      if (!curXa.toLowerCase().includes('đăk ơ') && !curXa.toLowerCase().includes('đắk ơ')) {
        notify('⏳ Đang chọn Phường/Xã: <strong>Xã Đăk Ơ</strong>...', false);
        await clickSelectComboItem('ctl00_ContentPlaceHolder1_ctl00_rcbPhongGD_Input', function (txt) {
          var t = txt.toLowerCase();
          return t.includes('đăk ơ') || t.includes('đắk ơ');
        });
        // CHỜ POSTBACK XÃ ĐĂK Ơ (Server nạp trường THCS Đăk Ơ)
        await waitForAjaxPostBack(1500, 8000);
      }

      // =====================================================================
      // 3. TRƯỜNG HỌC: CỐ ĐỊNH TRƯỜNG THCS ĐĂK Ơ (Mã: 70691515)
      // TUYỆT ĐỐI KHÔNG BAO GIỜ CHỌN MẦM NON HAY TIỂU HỌC!
      // =====================================================================
      notify('⏳ Đang chọn Trường: <strong>Trường THCS Đăk Ơ</strong>...', false);
      var schoolSelected = false;
      var startFind = Date.now();

      while (Date.now() - startFind < 15000) {
        var inpTr = document.getElementById('ctl00_ContentPlaceHolder1_ctl00_cbTruong_Input');
        var curTr = inpTr ? (inpTr.value || '').trim() : '';
        
        // Kiểm tra xem trường hiện tại đã chuẩn THCS Đăk Ơ chưa
        if (isDakOThcs(curTr)) {
          schoolSelected = true;
          break;
        }

        // Chọn bằng bộ lọc thông minh: Phải chứa 70691515 hoặc THCS Đăk Ơ, cấm tuyệt đối mầm non/tiểu học
        var ok = await clickSelectComboItem('ctl00_ContentPlaceHolder1_ctl00_cbTruong_Input', function (txt) {
          return isDakOThcs(txt);
        });

        if (ok) {
          schoolSelected = true;
          await sleep(500);
          break;
        }
        await sleep(600);
      }

      // =====================================================================
      // 4. ĐIỀN SĐT, MẬT KHẨU & FOCUS CAPTCHA (8 KÝ TỰ)
      // =====================================================================
      var uInp = document.getElementById('ContentPlaceHolder1_ctl00_tbU');
      var pInp = document.getElementById('ContentPlaceHolder1_ctl00_tbP');
      if (uInp && cfg.username) {
        uInp.value = cfg.username;
        uInp.dispatchEvent(new Event('input', { bubbles: true }));
        uInp.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (pInp && cfg.password) {
        pInp.value = cfg.password;
        pInp.dispatchEvent(new Event('input', { bubbles: true }));
        pInp.dispatchEvent(new Event('change', { bubbles: true }));
      }

      var capInp = document.getElementById('ContentPlaceHolder1_ctl00_tbCapcha');
      if (capInp) {
        capInp.focus();
        capInp.style.border = '2px solid #10b981';
        capInp.style.backgroundColor = '#f0fdf4';
        capInp.style.fontWeight = 'bold';
        capInp.style.fontSize = '14px';

        capInp.onkeydown = function (e) {
          if (e.key === 'Enter') {
            var btnLogin = document.getElementById('ContentPlaceHolder1_ctl00_btOK');
            if (btnLogin) btnLogin.click();
          }
        };
      }

      // v5.7.0: đọc giá trị THẬT trên trang (không dùng giá trị mặc định cứng) để biết đã chọn đúng chưa
      var capEl = document.getElementById('ctl00_ContentPlaceHolder1_ctl00_cbCapHoc_Input');
      var xaEl = document.getElementById('ctl00_ContentPlaceHolder1_ctl00_rcbPhongGD_Input');
      var truongEl = document.getElementById('ctl00_ContentPlaceHolder1_ctl00_cbTruong_Input');
      var finalCap = ((capEl && capEl.value) || '').trim();
      var finalXa = ((xaEl && xaEl.value) || '').trim();
      var finalTruong = ((truongEl && truongEl.value) || '').trim();

      var problems = [];
      if (norm(finalCap).indexOf('trung học cơ sở') === -1) problems.push('Cấp học');
      if (!/đ[ăắ]k ơ/.test(norm(finalXa))) problems.push('Phường/Xã');
      if (!isDakOThcs(finalTruong)) problems.push('Trường');
      if (problems.length) {
        notify('⚠️ <strong>CHƯA CHỌN ĐƯỢC: ' + problems.join(', ') + '.</strong><br>Đang hiển thị: ' +
          esc(finalCap || '(trống)') + ' | ' + esc(finalXa || '(trống)') + ' | ' + esc(finalTruong || '(trống)') +
          '<br>Thầy/Cô vui lòng chọn tay các ô trên rồi mới đăng nhập!', false, true);
        return;
      }

      var teacherName = cfg.name || 'Thầy/Cô THCS Đăk Ơ';
      notify('🎉 <strong>ĐÃ TỰ ĐỘNG ĐIỀN XONG CHO ' + teacherName + '!</strong><br><span style="color:#2563EB;">' + esc(finalCap) + ' | ' + esc(finalXa) + ' | ' + esc(finalTruong) + '</span>', true);
    } catch (err) {
      console.error('[CSDL Robot] Lỗi:', err);
      notify('⚠️ Lỗi: ' + (err.message || err), false, true);
    }
  }

  // Kiểm tra xem dòng trong bảng RadGrid có phải là tiết dạy thực tế không (có môn, lớp, ppct, kiểu, bài dạy)
  function isRowActualLesson(row) {
    if (!row) return false;

    // 1. Kiểm tra qua các input / dropdown Telerik trong hàng
    var monInp = row.querySelector('input[id*="rcbMonHoc_Input"], input[name*="MonHoc"]');
    var lopInp = row.querySelector('input[id*="rcbLopHoc_Input"], input[name*="LopHoc"]');
    var kieuInp = row.querySelector('input[id*="rcbKieuGiangDay_Input"], input[name*="KieuGiangDay"]');
    var ppctInp = row.querySelector('input[id*="tbTietPPCT"], input[name*="TietPPCT"], input[id*="tbSoTietTheoPPCT"]');
    var baiDayInp = row.querySelector('input[id*="tbTenBaiDay"], input[name*="TenBaiDay"], input[id*="tbBaiDay"], textarea[id*="BaiDay"]');

    var mon = monInp ? (monInp.value || '').trim() : '';
    var lop = lopInp ? (lopInp.value || '').trim() : '';
    var kieu = kieuInp ? (kieuInp.value || '').trim() : '';
    var ppct = ppctInp ? (ppctInp.value || '').trim() : '';
    var baiDay = baiDayInp ? (baiDayInp.value || '').trim() : '';

    if (/^--|^chọn/i.test(mon)) mon = '';
    if (/^--|^chọn/i.test(lop)) lop = '';
    if (/^--|^chọn/i.test(kieu)) kieu = '';

    if (mon || lop || ppct || baiDay || (kieu && /lên lớp|dạy/i.test(kieu))) {
      return true;
    }

    // 2. Kiểm tra text trong các ô td (nếu hiển thị dạng text/nhãn)
    var tds = row.querySelectorAll('td');
    if (tds.length >= 7) {
      for (var colIdx = 4; colIdx <= Math.min(tds.length - 2, 8); colIdx++) {
        var txt = (tds[colIdx].innerText || '').replace(/[\r\n\t]/g, '').trim();
        if (txt && txt !== '&nbsp;' && !/^--|^chọn/i.test(txt)) {
          return true;
        }
      }
    }

    return false;
  }

  // Xác nhận hoàn thành tuần: CHỈ ĐIỀN VỚI NHỮNG TIẾT CÓ DẠY (BỎ QUA VÀ XÓA CÁC TIẾT TRỐNG)
  function runConfirmDone() {
    try {
      var rows = document.querySelectorAll('#ctl00_ContentPlaceHolder1_ctl00_RadGrid1_ctl00 > tbody > tr');
      var doneCount = 0;
      var clearedCount = 0;

      for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        if (!row) continue;

        var input = row.querySelector('input[id*="rcbTrangThaiGV_Input"]');
        if (!input || typeof window.$find !== 'function') continue;

        var comboId = input.id.replace(/_Input$/, '');
        var combo = window.$find(comboId);
        if (!combo) continue;

        var hasLesson = isRowActualLesson(row);

        if (hasLesson) {
          // TIẾT CÓ DẠY: Chọn "Hoàn thành"
          var itDone = combo.findItemByText('Hoàn thành');
          if (itDone) {
            itDone.select();
            doneCount++;
          }
        } else {
          // TIẾT TRỐNG (KHÔNG DẠY): Nếu đang bị chọn "Hoàn thành" thì xóa về trạng thái trống!
          var curText = (combo.get_text() || input.value || '').trim();
          if (curText === 'Hoàn thành') {
            var itEmpty = combo.findItemByText('') || combo.findItemByValue('') || combo.findItemByText('-- Chọn --') || combo.findItemByText('--Chọn--');
            if (itEmpty) {
              itEmpty.select();
            } else {
              combo.clearSelection();
              if (input) input.value = '';
            }
            clearedCount++;
          }
        }
      }

      setTimeout(function () {
        var btnSave = document.getElementById('ctl00_ContentPlaceHolder1_ctl00_RadToolBar1_i0_btnGhi') ||
                      Array.from(document.querySelectorAll('button, input[type="submit"], input[type="button"], a, .rtbItem'))
                        .find(function (b) { return (b.innerText || b.value || '').trim() === 'Ghi'; });

        var msg = '⚡ ĐÃ XÁC NHẬN "HOÀN THÀNH" CHO ' + doneCount + ' TIẾT CÓ LÊN LỚP!';
        if (clearedCount > 0) {
          msg += '\n(Đã tự động xóa nhãn "Hoàn thành" ở ' + clearedCount + ' tiết trống không dạy).';
        }

        if (btnSave) {
          btnSave.click();
          alert(msg + '\nVÀ BẤM GHI XONG TRONG 0.5 GIÂY!');
        } else {
          alert(msg + '\nThầy/Cô vui lòng ấn nút GHI trên thanh công cụ nhé!');
        }
      }, 300);
    } catch (e) {
      alert('⚠️ Lỗi thao tác: ' + e.message);
    }
  }

  // Lắng nghe sự kiện từ content.js
  var loginFlowRunning = false;
  
  // ===========================================================================
  // v5.7.0 — ĐỌC TIẾN ĐỘ PPCT TỪ CÁC TUẦN TRƯỚC (số liệu thật đã có sẵn trên CSDL)
  // ===========================================================================
  function fold(s) {
    return (s || '').normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  // Ô chọn Tuần: tìm theo nội dung "Tuần N (...)", không phụ thuộc vào id cố định
  function weekInput() {
    var all = document.querySelectorAll('input');
    for (var i = 0; i < all.length; i++) {
      if (all[i].id && /_Input$/.test(all[i].id) && /Tuần\s*\d+\s*\(/i.test(all[i].value || '')) return all[i];
    }
    return document.getElementById('ctl00_ContentPlaceHolder1_ctl00_cbTuan_Input');
  }

  function currentWeekNum() {
    var inp = weekInput();
    var m = inp && (inp.value || '').match(/Tuần\s*(\d+)/i);
    return m ? parseInt(m[1], 10) : 0;
  }

  async function selectWeekNumber(n) {
    var inp = weekInput();
    if (!inp) return false;
    if (currentWeekNum() === n) return true;
    var re = new RegExp('Tuần\\s*' + n + '\\s*\\(');
    var ok = await clickSelectComboItem(inp.id, function (txt) { return re.test(txt); });
    if (!ok) return false;
    await waitForAjaxPostBack(1500, 12000);
    return currentWeekNum() === n;
  }

  // Dựng ma trận ô của bảng, xử lý đúng các ô gộp dòng/cột (rowspan, colspan)
  function buildMatrix(rows) {
    var m = [];
    rows.forEach(function (tr, r) {
      m[r] = m[r] || [];
      var c = 0;
      Array.prototype.forEach.call(tr.cells, function (cell) {
        while (m[r][c]) c++;
        var rs = cell.rowSpan || 1, cs = cell.colSpan || 1;
        for (var i = 0; i < rs; i++) {
          for (var j = 0; j < cs; j++) {
            m[r + i] = m[r + i] || [];
            m[r + i][c + j] = (i === 0 && j === 0) ? cell : 'span';
          }
        }
        c += cs;
      });
    });
    return m;
  }

  function cellValue(cell) {
    if (!cell || cell === 'span') return '';
    var inp = cell.querySelector('input:not([type=hidden]):not([type=checkbox]), textarea');
    if (inp && inp.value) return inp.value.replace(/\s+/g, ' ').trim();
    return (cell.textContent || '').replace(/\s+/g, ' ').trim();
  }

  // Xác định cột Môn học / Lớp học / Tiết theo PPCT theo CHỮ trên tiêu đề cột
  function gridHeaderKeys(grid) {
    var scopes = [];
    var hdr = document.querySelector('[id$="RadGrid1_GridHeader"]');
    if (hdr) scopes.push(hdr);
    scopes.push(grid);
    for (var s = 0; s < scopes.length; s++) {
      var ths = scopes[s].querySelectorAll('thead th, tr.rgHeader th, th.rgHeader');
      if (!ths.length) continue;
      var keys = [], c = 0;
      for (var i = 0; i < ths.length; i++) {
        var t = fold(ths[i].textContent), span = ths[i].colSpan || 1, key = '';
        if (/\bmon hoc\b/.test(t)) key = 'mon';
        else if (/\blop hoc\b/.test(t)) key = 'lop';
        else if (/ppct/.test(t)) key = 'ppct';
        for (var k = 0; k < span; k++) keys[c + k] = k === 0 ? key : '';
        c += span;
      }
      if (keys.indexOf('mon') !== -1 && keys.indexOf('lop') !== -1 && keys.indexOf('ppct') !== -1) return keys;
    }
    return null;
  }

  function readGridEntries(includeBlank) {
    var grid = document.getElementById('ctl00_ContentPlaceHolder1_ctl00_RadGrid1_ctl00');
    if (!grid) return { ok: false, error: 'Không thấy bảng lịch báo giảng trên trang.' };
    var keys = gridHeaderKeys(grid);
    if (!keys) return { ok: false, error: 'Không nhận ra các cột Môn học, Lớp học, Tiết theo PPCT trong bảng.' };
    var rows = [];
    for (var b = 0; b < grid.tBodies.length; b++) {
      for (var r = 0; r < grid.tBodies[b].rows.length; r++) rows.push(grid.tBodies[b].rows[r]);
    }
    var m = buildMatrix(rows);
    var iMon = keys.indexOf('mon'), iLop = keys.indexOf('lop'), iPpct = keys.indexOf('ppct');
    var map = {};
    for (var i = 0; i < m.length; i++) {
      var row = m[i] || [];
      var mon = cellValue(row[iMon]), lop = cellValue(row[iLop]);
      var ppct = parseInt(cellValue(row[iPpct]), 10);
      if (!mon || !lop || /^--|^chọn/i.test(mon) || /^--|^chọn/i.test(lop)) continue;
      var hasP = !isNaN(ppct) && ppct >= 1;
      var k = fold(mon) + '|' + fold(lop);
      if (!map[k]) map[k] = { mon: mon, lop: lop, maxPpct: hasP ? ppct : 0, count: 1 };
      else { map[k].count++; if (hasP && ppct > map[k].maxPpct) map[k].maxPpct = ppct; }
    }
    var all = Object.keys(map).map(function (k) { return map[k]; });
    return { ok: true, entries: includeBlank ? all : all.filter(function (e) { return e.maxPpct >= 1; }), rowCount: rows.length };
  }

  // Danh sách các tuần có trong ô chọn Tuần (của học kỳ đang chọn)
  function readWeekNumbers() {
    var nums = {};
    function add(txt) { var m = /Tuần\s*(\d+)\s*\(/i.exec(txt || ''); if (m) nums[parseInt(m[1], 10)] = 1; }
    var lis = document.querySelectorAll('.RadComboBoxDropDown .rcbItem, .rcbList li');
    for (var i = 0; i < lis.length; i++) add(lis[i].textContent);
    if (!Object.keys(nums).length) {
      try {
        var inp = weekInput();
        var cb = inp && window.$find && window.$find(inp.id.replace(/_Input$/, ''));
        var items = cb && cb.get_items && cb.get_items();
        if (items) for (var j = 0; j < items.get_count(); j++) add(items.getItem(j).get_text());
      } catch (e) { /* bỏ qua */ }
    }
    return Object.keys(nums).map(Number).sort(function (a, b) { return a - b; });
  }

  // Học kỳ đang chọn: 1, 2 hoặc 0 nếu không đọc được
  function readSemester() {
    var re = /Học\s*kỳ\s*(1|2|I{1,2})\b/i;
    function toNum(s) { return s === '1' || /^i$/i.test(s) ? 1 : 2; }
    var inputs = document.querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) {
      var m = re.exec(inputs[i].value || '');
      if (m) return toNum(m[1]);
    }
    var m2 = re.exec(document.body ? document.body.textContent : '');
    return m2 ? toNum(m2[1]) : 0;
  }

  function emitProgressResult(res) {
    window.dispatchEvent(new CustomEvent('CSDL_PROGRESS_RESULT', { detail: JSON.stringify(res) }));
  }

  // Lùi từng tuần (tối đa maxBack tuần), đọc số PPCT lớn nhất của từng môn-lớp, rồi LUÔN quay lại tuần ban đầu
  async function runReadProgress(req) {
    var target = currentWeekNum();
    var res = { success: false, targetWeekNum: target, entries: [], weeksChecked: [], restored: false, error: '' };
    if (!target) {
      res.error = 'Không đọc được tuần đang chọn.';
      emitProgressResult(res);
      return;
    }
    // Nhận biết TUẦN ĐẦU CỦA HỌC KỲ: không có tuần trước trong học kỳ này để đọc
    var weeks = readWeekNumbers();
    var minWeek = weeks.length ? weeks[0] : 0;
    var semester = readSemester();
    res.weeksKnown = weeks.length > 0;
    res.minWeek = minWeek;
    res.semester = semester;
    res.firstWeek = (minWeek > 0 && target === minWeek) || (semester === 2 && target === 19) || (semester !== 2 && target === 1);
    if (res.firstWeek) {
      res.success = true;
      res.restored = true;
      emitProgressResult(res);
      return;
    }
    var needed = (req && req.needed) || [];
    var maxBack = Math.max(1, Math.min(4, (req && req.maxBack) || 3));
    var found = {};
    try {
      for (var back = 1; back <= maxBack; back++) {
        var wk = target - back;
        if (wk < 1 || (minWeek && wk < minWeek)) break;
        notify('🔍 Đang đọc số tiết PPCT ở Tuần ' + wk + '...', false);
        var moved = await selectWeekNumber(wk);
        if (!moved) { res.error = 'Không chuyển được sang Tuần ' + wk + '.'; break; }
        var g = readGridEntries();
        if (!g.ok) { res.error = g.error; break; }
        res.weeksChecked.push({ weekNum: wk, count: g.entries.length });
        g.entries.forEach(function (e) {
          var k = fold(e.mon) + '|' + fold(e.lop);
          if (!found[k]) found[k] = { mon: e.mon, lop: e.lop, maxPpct: e.maxPpct, weekNum: wk };
        });
        var all = needed.length > 0 && needed.every(function (n) { return found[fold(n.mon) + '|' + fold(n.lop)]; });
        if (all) break;
      }
    } catch (err) {
      res.error = (err && err.message) || String(err);
    }
    var back2 = false;
    try { back2 = await selectWeekNumber(target); } catch (e2) { back2 = false; }
    res.restored = back2;
    if (!back2) res.error = (res.error ? res.error + ' ' : '') + 'Không quay lại được Tuần ' + target + '.';
    res.entries = Object.keys(found).map(function (k) { return found[k]; });
    res.success = res.entries.length > 0;
    emitProgressResult(res);
  }

  window.addEventListener('CSDL_RUN_BRIDGE_FLOW', function (e) {
    var cfg = e.detail;
    if (typeof cfg === 'string') {
      try { cfg = JSON.parse(cfg); } catch (err) { cfg = null; }
    }
    if (!cfg) {
      notify('⚠️ Trang không nhận được cấu hình đăng nhập từ tiện ích.', false, true);
      return;
    }
    if (loginFlowRunning) return;
    loginFlowRunning = true;
    var release = function () { loginFlowRunning = false; };
    runDakOFlow(cfg).then(release, release);
  });

  window.addEventListener('CSDL_RUN_CONFIRM_DONE', function () {
    runConfirmDone();
  });

  // Giao tiếp lệnh - kết quả (chỉ ĐỌC bảng để đối chiếu; robot không tự bấm Ghi ở trang chính)
  var rpcBusy = false;
  window.addEventListener('CSDL_RPC', function (e) {
    var req = e.detail;
    if (typeof req === 'string') { try { req = JSON.parse(req); } catch (err) { req = null; } }
    if (!req || !req.id) return;
    function reply(ok, data) {
      window.dispatchEvent(new CustomEvent('CSDL_RPC_RESULT', { detail: JSON.stringify({ id: req.id, ok: ok, data: data }) }));
    }
    if (rpcBusy) { reply(false, { error: 'Robot đang bận một lệnh khác.' }); return; }
    rpcBusy = true;
    (async function () {
      try {
        if (req.cmd === 'gridEntries') return readGridEntries(true);
        return { error: 'Lệnh không hợp lệ.' };
      } catch (err) { return { error: (err && err.message) || String(err) }; }
    })().then(function (d) { rpcBusy = false; reply(!(d && d.error), d); }, function (err) { rpcBusy = false; reply(false, { error: String(err) }); });
  });

  // Báo cho content.js biết đã sẵn sàng nhận lệnh (DOM dùng chung giữa 2 thế giới)
  
  var progressRunning = false;
  window.addEventListener('CSDL_RUN_READ_PROGRESS', function (e) {
    var req = e.detail;
    if (typeof req === 'string') {
      try { req = JSON.parse(req); } catch (err) { req = null; }
    }
    if (progressRunning) return;
    progressRunning = true;
    var release = function () { progressRunning = false; };
    runReadProgress(req || {}).then(release, release);
  });

  window.addEventListener('CSDL_RUN_RESTORE_WEEK', function (e) {
    var d = e.detail;
    if (typeof d === 'string') {
      try { d = JSON.parse(d); } catch (err) { d = null; }
    }
    if (d && d.num) selectWeekNumber(d.num);
  });


  document.documentElement.setAttribute('data-csdl-bridge', 'ready');

  console.log('[CSDL Robot] Telerik Engine THCS Đăk Ơ v5.7.0 đã sẵn sàng!');
})();
