// tkb_reader.js - Đọc file thời khóa biểu: Excel (.xlsx/.xls/.csv) và PDF có chữ.
// Tự nhận loại file, bố cục (thứ theo cột / theo hàng / danh sách phẳng), kiểm tra tên giáo viên,
// chấm độ tin cậy và so sánh với thời khóa biểu đang dùng.
// Tác quyền: © 2026 Thầy Nông Văn Hùng và Cộng đồng AI Giáo dục Đồng Nai
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.TkbReader = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  function E() { return root.LbgExcelEngine; }
  function L() { return root.TkbLayout; }
  function err(code, message, extra) { var e = new Error(message); e.code = code; if (extra) Object.keys(extra).forEach(function (k) { e[k] = extra[k]; }); return e; }
  function words(s) { return L().words(s); }
  var CLASS_ONE = /^(?:[6-9]|1[0-2])[A-Za-z]\d{0,2}$/;

  function readBuffer(file) {
    if (file instanceof ArrayBuffer) return Promise.resolve(file);
    if (file && typeof file.arrayBuffer === 'function') return file.arrayBuffer();
    return new Promise(function (resolve, reject) {
      var fr = new root.FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(fr.error); };
      fr.readAsArrayBuffer(file);
    });
  }
  function kindOf(u8) {
    if (u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46) return 'pdf';
    if (u8[0] === 0x50 && u8[1] === 0x4B) return 'xlsx';
    if (u8[0] === 0xD0 && u8[1] === 0xCF) return 'xls';
    return 'text';
  }

  // ---------- tên giáo viên
  function nameKey(s) { return words(s); }
  function letterSet(s) { return nameKey(s).replace(/ /g, '').split('').sort().join(''); }
  function nameMatches(a, b) {
    var x = nameKey(a), y = nameKey(b);
    if (!x || !y) return false;
    if (x === y || (x.split(' ').length >= 2 && y.split(' ').length >= 2 && (x.indexOf(y) !== -1 || y.indexOf(x) !== -1))) return true;
    // PDF tách rời dấu chồng nên tên có thể bị đảo vị trí chữ: so theo tập hợp chữ cái (bỏ dấu)
    return letterSet(a).length >= 6 && letterSet(a) === letterSet(b);
  }
  function isPlaceholder(n) { var w = nameKey(n); return !w || w === 'giao vien' || w === 'gv'; }

  // Một số PDF tách chữ có dấu chồng (ị, ề, ơ...) thành các đoạn rời cùng dòng.
  // Đoạn chạm sát đoạn trước thì nối vào cuối; đoạn nằm lọt bên trong thì chèn theo vị trí ngang.
  function mergeFragments(items) {
    var sorted = items.slice().sort(function (a, b) { return (b.y - a.y) || (a.x - b.x); });
    var out = [], i = 0;
    while (i < sorted.length) {
      var line = [sorted[i]], j = i + 1;
      while (j < sorted.length && Math.abs(sorted[j].y - sorted[i].y) < 1.6) { line.push(sorted[j]); j++; }
      i = j;
      line.sort(function (a, b) { return a.x - b.x; });
      var cur = null;
      line.forEach(function (it) {
        if (cur) {
          var end = cur.x + cur.w;
          if (it.x < end - 0.5) {                       // nằm lọt bên trong: chèn
            var avg = cur.w / Math.max(1, cur.s.length);
            var idx = Math.max(0, Math.min(cur.s.length, Math.round((it.x - cur.x) / avg)));
            cur.s = cur.s.slice(0, idx) + it.s + cur.s.slice(idx);
            cur.w = Math.max(cur.w, it.x + it.w - cur.x);
            return;
          }
          // chạm sát thì nối vào cuối; nới thêm khoảng cách chỉ khi đoạn vừa nối là một mảnh dấu chồng (<= 2 ký tự)
          if (it.x - end <= (cur.lastFrag ? 4.6 : 1.2)) {
            cur.s += (it.x - end > 1.2 ? ' ' : '') + it.s;
            cur.w = it.x + it.w - cur.x;
            cur.lastFrag = it.s.length <= 2;
            return;
          }
          out.push(cur);
        }
        cur = { s: it.s, x: it.x, w: it.w, y: it.y, lastFrag: it.s.length <= 2 };
      });
      if (cur) out.push(cur);
    }
    out.forEach(function (o) { o.xc = o.x + o.w / 2; });
    return out;
  }

  // ---------- đọc PDF -> các "trang chữ có tọa độ"
  async function pdfPages(buf) {
    var lib = root.pdfjsLib;
    if (!lib) throw err('NO_PDFJS', 'Thư viện đọc PDF chưa được tải.');
    var doc = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
    var pages = [], chars = 0, pua = 0, rotated = 0;
    for (var p = 1; p <= doc.numPages; p++) {
      var page = await doc.getPage(p);
      var vp = page.getViewport({ scale: 1 });
      var tc = await page.getTextContent();
      var items = [];
      tc.items.forEach(function (i) {
        var s = (i.str || '').replace(/[\u0000-\u001F]/g, '').replace(/\s+/g, ' ').trim();
        if (!s) return;
        var tx = lib.Util.transform(vp.transform, i.transform);
        if (Math.abs(tx[1]) > Math.abs(tx[0])) rotated++;
        chars += s.length;
        pua += (s.match(/[\uE000-\uF8FF\uFFFD]/g) || []).length;
        items.push({ s: s, x: tx[4], xc: tx[4] + (i.width || 0) / 2, y: -tx[5], w: i.width || 0 });
      });
      pages.push({ items: mergeFragments(items), unit: 'pdf' });
    }
    return { pages: pages, chars: chars, pua: pua, rotated: rotated, numPages: doc.numPages };
  }

  // ---------- bảng danh sách phẳng: Thứ | Buổi | Tiết | Môn học | Lớp (mẫu chuẩn, hoặc bản xuất của CSDL)
  function dayFromCell(v) {
    var s = String(v == null ? '' : v).trim();
    if (/^[2-7]$/.test(s)) return +s;
    var d = L().dayOf(s);
    if (d >= 2 && d <= 7) return d;
    var m = { hai: 2, ba: 3, tu: 4, nam: 5, sau: 6, bay: 7 }[words(s)];
    return m || 0;
  }
  function parseFlatRows(rows) {
    var hi = -1, col = null;
    for (var r = 0; r < Math.min(15, rows.length); r++) {
      var c2 = {};
      (rows[r] || []).forEach(function (cell, c) {
        var w = words(cell);
        if (/^(thu|ngay|thu trong tuan)$/.test(w)) c2.thu = c;
        else if (w === 'buoi') c2.buoi = c;
        else if (/^(tiet|tiet day|tiet hoc|tiet hoc tkb)$/.test(w)) c2.tiet = c;
        else if (/^(mon|mon hoc|chuyen mon)$/.test(w)) c2.mon = c;
        else if (/^(lop|lop hoc)$/.test(w)) c2.lop = c;
        else if (/^(giao vien|gv|ho ten|ho va ten)$/.test(w)) c2.gv = c;
      });
      if (c2.thu != null && c2.tiet != null && c2.mon != null && c2.lop != null) { hi = r; col = c2; break; }
    }
    if (hi < 0) return null;
    var name = '', date = null;
    for (var r2 = 0; r2 < hi; r2++) {
      var row = rows[r2] || [], line = row.map(function (c) { return String(c == null ? '' : c); }).join(' ').replace(/\s+/g, ' ').trim();
      var m = /^(?:giáo viên|gv|họ và tên|họ tên)\s*[:\-–]\s*(.+)$/i.exec(line);
      if (m && !name) name = m[1].trim();
      if (/\d{1,2}[\-\/\.]\d{1,2}[\-\/\.]\d{4}/.test(line) && /(ngày|áp dụng|từ)/i.test(line) && !date) {
        var d = E().parseDateAndWeek(line); date = { refStartDate: d.refDateStr, baseWeek: d.baseWeek };
      }
    }
    var out = {};
    for (var i = hi + 1; i < rows.length; i++) {
      var rw = rows[i] || [];
      var thu = dayFromCell(rw[col.thu]), tiet = parseInt(rw[col.tiet], 10);
      var mon = String(rw[col.mon] == null ? '' : rw[col.mon]).replace(/\s+/g, ' ').trim();
      var lop = String(rw[col.lop] == null ? '' : rw[col.lop]).replace(/[()\s]/g, '').toUpperCase();
      if (!(thu >= 2 && thu <= 7) || !(tiet >= 1) || !mon) continue;
      var bw = col.buoi != null ? words(rw[col.buoi]) : 'sang';
      var buoi = /^(chieu|c)$/.test(bw) ? 'CHIEU' : 'SANG';
      var gv = col.gv != null ? String(rw[col.gv] || '').replace(/\s+/g, ' ').trim() : '';
      var who = gv || name || '';
      (out[who] = out[who] || { refStartDate: date && date.refStartDate, baseWeek: date && date.baseWeek, lessons: [] })
        .lessons.push({ thu: thu, buoi: buoi, tiet: tiet, mon: mon, lop: lop });
    }
    return Object.keys(out).length ? out : null;
  }

  // ---------- kiểm tra tính hợp lý của kết quả
  function sane(cfg) {
    var ls = (cfg && cfg.lessons) || [];
    if (!ls.length) return false;
    var ok = ls.filter(function (l) { return l.thu >= 2 && l.thu <= 7 && l.tiet >= 1 && l.tiet <= 9 && l.mon; });
    if (ok.length < ls.length) return false;
    var withClass = ls.filter(function (l) { return CLASS_ONE.test(String(l.lop || '')); }).length;
    return withClass / ls.length >= 0.7;
  }

  function classRatio(lessons) {
    if (!lessons.length) return 0;
    return lessons.filter(function (l) { return CLASS_ONE.test(String(l.lop || '')); }).length / lessons.length;
  }

  function analyzePages(pages) {
    var hooks = { extract: function (t, n) { return E().extractSubjectAndClass(t, n); }, parseDate: function (s) { return E().parseDateAndWeek(s); } };
    var res = L().analyze(pages, hooks);
    var raw = {}, info = {}, partial = res.partial || {};
    res.blocks.forEach(function (b) {
      var k = b.name || '';
      if (!raw[k]) { raw[k] = { refStartDate: b.refStartDate, baseWeek: b.baseWeek, lessons: [] }; info[k] = { orientation: b.orientation, dayLabels: b.dayLabels, periods: b.periods, warnings: [] }; }
      raw[k].lessons = raw[k].lessons.concat(b.lessons);
      if (!raw[k].refStartDate && b.refStartDate) { raw[k].refStartDate = b.refStartDate; raw[k].baseWeek = b.baseWeek; }
      info[k].warnings = info[k].warnings.concat(b.warnings || []);
    });
    Object.keys(partial).forEach(function (k) { if (info[k]) info[k].partial = true; });
    return { raw: raw, info: info, headsSeen: res.headsSeen || [] };
  }

  // chọn giáo viên trong danh sách các khối đọc được
  function chooseTeacher(names, wanted, meta) {
    var hit = names.filter(function (n) { return nameKey(n) === nameKey(wanted); })[0] ||
              names.filter(function (n) { return n && nameMatches(n, wanted); })[0];
    if (hit !== undefined) return hit;
    var anon = names.filter(function (n) { return isPlaceholder(n); });
    if (names.length === 1 && anon.length === 1) {
      meta.warnings.push('File không ghi tên giáo viên, robot coi đây là thời khóa biểu của ' + wanted + '.');
      return anon[0];
    }
    throw err('NAME_NOT_FOUND', 'Không thấy tên "' + wanted + '" trong file.', { names: names.filter(function (n) { return n; }) });
  }

  function finalize(raw, info, wanted, meta, headsSeen) {
    var chosen;
    try { chosen = chooseTeacher(Object.keys(raw), wanted, meta); }
    catch (e) {
      if (e.code === 'NAME_NOT_FOUND' && (headsSeen || []).some(function (n) { return nameMatches(n, wanted); })) {
        throw err('TABLE_SPLIT', 'Thấy tên "' + wanted + '" trong file nhưng không đọc được bảng (bảng có thể bị ngắt sang trang hoặc thiếu dòng tiêu đề Thứ).');
      }
      throw e;
    }
    var rt = raw[chosen];
    if (!rt.lessons.length) throw err('EMPTY', 'Không có tiết dạy nào của "' + wanted + '" trong file.');
    var one = {}; one[wanted] = rt;
    var cfg = E().buildConfigFromRaw(one, wanted);
    if (!cfg || !cfg.lessons.length) throw err('EMPTY', 'Không dựng được thời khóa biểu từ file này.');
    var inf = info && info[chosen];
    if (inf) {
      meta.orientation = inf.orientation;
      (inf.warnings || []).forEach(function (w) { if (meta.warnings.indexOf(w) === -1) meta.warnings.push(w); });
      var ratio = classRatio(rt.lessons);
      if (inf.partial) meta.warnings.push('Bảng của Thầy/Cô có vẻ bị ngắt sang trang sau nên có thể thiếu một số tiết. Hãy so với file gốc.');
      if (inf.dayLabels >= 5 && inf.periods >= 5 && ratio >= 0.9 && !inf.partial) meta.confidence = 'cao';
      else if (inf.dayLabels >= 4 && ratio >= 0.6) { meta.confidence = 'trung bình'; meta.warnings.push('Một số ô không nhận ra được lớp, Thầy/Cô xem kỹ bảng bên dưới.'); }
      else { meta.confidence = 'thấp'; meta.warnings.push('Cấu trúc bảng khó nhận dạng, cần kiểm tra kỹ từng tiết.'); }
    }
    meta.teachersInFile = Object.keys(raw).filter(function (n) { return n; }).length;
    return { cfg: cfg, meta: meta };
  }

  // ---------- hàm chính
  async function readFile(file, teacherName) {
    var buf = await readBuffer(file);
    var u8 = new Uint8Array(buf);
    var kind = kindOf(u8);
    var meta = { kind: kind, method: '', orientation: '', confidence: 'cao', warnings: [], fileName: (file && file.name) || '' };

    if (kind === 'pdf') {
      var pdf = await pdfPages(buf);
      if (pdf.chars < 30) throw err('NO_TEXT', 'PDF này không có chữ để đọc (có thể là ảnh chụp hoặc bản scan).');
      if (pdf.pua / pdf.chars > 0.05) throw err('GARBLED', 'PDF có chữ nhưng bị mã hóa phông chữ lỗi nên không đọc đúng tiếng Việt.');
      if (pdf.rotated > pdf.chars * 0.02) meta.warnings.push('PDF có chữ xoay, kết quả có thể kém chính xác.');
      meta.method = 'layout';
      var a = analyzePages(pdf.pages);
      if (!Object.keys(a.raw).length) throw err('NO_TABLE', 'Đọc được chữ nhưng không nhận ra bảng thời khóa biểu (không thấy các nhãn Thứ Hai… Thứ Bảy).');
      return finalize(a.raw, a.info, teacherName, meta, a.headsSeen);
    }

    var X = root.XLSX;
    if (!X) throw err('NO_XLSX', 'Thư viện đọc Excel chưa được tải.');
    var wb;
    try { wb = X.read(u8, { type: 'array' }); } catch (e) { throw err('BAD_FILE', 'Không mở được file: ' + e.message); }

    // 1) danh sách phẳng (mẫu chuẩn)
    var names0 = [];
    for (var s = 0; s < wb.SheetNames.length; s++) {
      var rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[s]], { header: 1, raw: false, defval: '' });
      var flat = parseFlatRows(rows);
      if (flat) { meta.method = 'danh-sach'; meta.orientation = 'L'; return finalize(flat, null, teacherName, meta); }
    }

    // 2) các bộ đọc sẵn có của engine (khối giáo viên, lưới ngang toàn trường...), có kiểm tra hợp lý và tên
    var eng = null;
    try { eng = E().parseWorkbookSheets(wb, teacherName); } catch (e) { eng = null; }
    if (eng && sane(eng) && (nameMatches(eng.teacherName, teacherName) || isPlaceholder(eng.teacherName))) {
      if (isPlaceholder(eng.teacherName)) meta.warnings.push('File không ghi tên giáo viên, robot coi đây là thời khóa biểu của ' + teacherName + '.');
      meta.method = 'engine';
      meta.orientation = 'H';
      meta.teachersInFile = Object.keys(eng.allTeachers || {}).length;
      return { cfg: eng, meta: meta };
    }
    if (eng && eng.allTeachers) names0 = Object.keys(eng.allTeachers);

    // 3) bộ phân tích bố cục theo tọa độ (thứ theo hàng, bố cục lạ)
    var pages = wb.SheetNames.map(function (n) { return L().sheetToPage(X, wb.Sheets[n]); });
    var a2 = analyzePages(pages);
    if (!Object.keys(a2.raw).length) {
      if (names0.length) throw err('NAME_NOT_FOUND', 'Không thấy tên "' + teacherName + '" trong file.', { names: names0 });
      throw err('NO_TABLE', 'Không nhận ra bảng thời khóa biểu trong file này.');
    }
    meta.method = 'layout';
    try { return finalize(a2.raw, a2.info, teacherName, meta, a2.headsSeen); }
    catch (e) { if (e.code === 'NAME_NOT_FOUND' && names0.length) e.names = Array.from(new Set(e.names.concat(names0))); throw e; }
  }

  // ---------- so sánh với thời khóa biểu đang dùng
  function diff(oldCfg, newCfg) {
    function m(c) { var o = {}; ((c && c.lessons) || []).forEach(function (l) { o[l.thu + '|' + l.buoi + '|' + l.tiet] = l.mon + '|' + l.lop; }); return o; }
    var a = m(oldCfg), b = m(newCfg), same = 0, changed = 0, added = 0, removed = 0;
    Object.keys(b).forEach(function (k) { if (!(k in a)) added++; else if (a[k] === b[k]) same++; else changed++; });
    Object.keys(a).forEach(function (k) { if (!(k in b)) removed++; });
    return { same: same, changed: changed, added: added, removed: removed, identical: !changed && !added && !removed };
  }

  // Các cặp môn-lớp có trong thời khóa biểu mới nhưng chưa có trong bản đang dùng (có thể là lớp mới được phân công)
  function newClasses(oldCfg, newCfg) {
    var seen = {}, used = {}, out = [];
    ((oldCfg && oldCfg.lessons) || []).forEach(function (l) { seen[words(l.mon) + '|' + words(l.lop)] = 1; });
    ((newCfg && newCfg.lessons) || []).forEach(function (l) {
      var k = words(l.mon) + '|' + words(l.lop);
      if (l.lop && !seen[k] && !used[k]) { used[k] = 1; out.push({ mon: l.mon, lop: l.lop }); }
    });
    return out;
  }

  return { newClasses: newClasses, pdfPages: pdfPages, readFile: readFile, diff: diff, parseFlatRows: parseFlatRows, kindOf: kindOf, nameMatches: nameMatches };
});
