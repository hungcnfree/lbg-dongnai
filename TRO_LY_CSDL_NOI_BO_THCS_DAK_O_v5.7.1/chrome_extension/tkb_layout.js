// tkb_layout.js - Bộ phân tích bố cục thời khóa biểu theo TỌA ĐỘ CHỮ (dùng chung cho Excel và PDF)
// Nhận ra bảng thứ-theo-cột (H) hoặc thứ-theo-hàng (V), nhiều giáo viên hoặc một giáo viên, bảng bị gộp ô.
// Tác quyền: © 2026 Thầy Nông Văn Hùng và Cộng đồng AI Giáo dục Đồng Nai
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TkbLayout = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function words(s) {
    return String(s || '').normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  var DAYNAME = { hai: 2, ba: 3, tu: 4, nam: 5, sau: 6, bay: 7 };
  function dayOf(s) {
    var w = words(s), m;
    if ((m = /^thu (hai|ba|tu|nam|sau|bay)$/.exec(w))) return DAYNAME[m[1]];
    if ((m = /^(?:thu|t) ?([2-7])$/.exec(w))) return +m[1];
    if (/^chu nhat$|^cn$/.test(w)) return 8;
    return 0;
  }
  // Nhãn hàng/cột tiết: "Sáng", "Chiều", "1", "Tiết 1", "S1", "C2", "Sáng 3"
  function labelOf(s) {
    var w = words(s), m;
    if ((m = /^(sang|chieu)$/.exec(w))) return { session: m[1] === 'sang' ? 'SANG' : 'CHIEU' };
    if ((m = /^(?:tiet )?(\d{1,2})$/.exec(w))) return { num: +m[1] };
    if ((m = /^(sang|chieu) (\d{1,2})$/.exec(w))) return { session: m[1] === 'sang' ? 'SANG' : 'CHIEU', num: +m[2] };
    if ((m = /^([sc]) ?(\d)$/.exec(w))) return { session: m[1] === 's' ? 'SANG' : 'CHIEU', num: +m[2] };
    return null;
  }
  function median(a) {
    if (!a.length) return 0;
    var b = a.slice().sort(function (x, y) { return x - y; });
    return b[Math.floor(b.length / 2)];
  }
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / (a.length || 1); }

  // Nhóm các phần tử gần nhau theo khóa số, trả về nhóm lớn nhất
  function bestCluster(items, keyFn, tol) {
    var s = items.slice().sort(function (a, b) { return keyFn(a) - keyFn(b); });
    var groups = [], cur = [];
    s.forEach(function (it) {
      if (cur.length && Math.abs(keyFn(it) - mean(cur.map(keyFn))) > tol) { groups.push(cur); cur = []; }
      cur.push(it);
    });
    if (cur.length) groups.push(cur);
    groups.sort(function (a, b) { return b.length - a.length; });
    return groups[0] || [];
  }

  // ---- chuyển trang tính Excel thành "trang chữ có tọa độ" (xử lý ô gộp)
  function sheetToPage(X, ws) {
    var items = [];
    if (!ws || !ws['!ref']) return { items: items, unit: 'cell' };
    var rng = X.utils.decode_range(ws['!ref']);
    var mergeAt = {};
    (ws['!merges'] || []).forEach(function (m) { mergeAt[m.s.r + ',' + m.s.c] = m; });
    for (var r = rng.s.r; r <= rng.e.r; r++) {
      for (var c = rng.s.c; c <= rng.e.c; c++) {
        var cell = ws[X.utils.encode_cell({ r: r, c: c })];
        if (!cell || cell.v == null) continue;
        var s = String(cell.w != null ? cell.w : cell.v).replace(/[ \t]+/g, ' ').trim();
        if (!s) continue;
        var m = mergeAt[r + ',' + c];
        var c1 = m ? m.e.c : c, r1 = m ? m.e.r : r;
        items.push({ s: s, x: c * 100, xc: ((c + c1 + 1) / 2) * 100, y: -((r + r1 + 1) / 2) * 20 });
      }
    }
    return { items: items, unit: 'cell' };
  }

  // ---- tìm các dòng "Giáo viên: Họ tên"
  function findHeads(items) {
    var heads = [];
    items.forEach(function (it) {
      var m = /^(?:giáo viên|gv|họ và tên|họ tên|cbgd|cán bộ giảng dạy)\s*[:\-–]\s*(.*)$/i.exec(it.s);
      if (!m) return;
      var name = m[1].replace(/\s+/g, ' ').trim();
      if (!name) {
        var right = items.filter(function (o) { return o !== it && Math.abs(o.y - it.y) < 6 && o.x > it.x; })
          .sort(function (a, b) { return a.x - b.x; })[0];
        name = right ? right.s.replace(/\s+/g, ' ').trim() : '';
      }
      heads.push({ y: it.y, x: it.x, name: name });
    });
    return heads.sort(function (a, b) { return b.y - a.y; });
  }

  // ---- gom chữ trong một ô thành chuỗi (đọc từ trên xuống, trái sang phải)
  function cellText(its, lineTol) {
    var s = its.slice().sort(function (a, b) { return (b.y - a.y) || (a.x - b.x); });
    var lines = [], cur = null, curY = null;
    s.forEach(function (it) {
      if (cur === null || Math.abs(it.y - curY) > lineTol) { cur = []; lines.push(cur); curY = it.y; }
      cur.push(it);
    });
    return lines.map(function (l) { return l.sort(function (a, b) { return a.x - b.x; }).map(function (i) { return i.s; }).join(' '); })
      .join(' ').replace(/\s+/g, ' ').trim();
  }

  var CLASS_G = /\b(?:[6-9]|1[0-2])\s?[A-Za-z]\s?\d{0,2}\b/g;

  // ---- các dải (băng) theo một trục; v tăng dần theo chiều đọc
  function makeBands(v, firstLo, mode, tol) {
    var gap = median(v.slice(1).map(function (x, i) { return x - v[i]; })) || 20;
    return v.map(function (x, i) {
      var lo, hi;
      if (mode === 'center') {
        lo = i === 0 ? firstLo : (v[i - 1] + x) / 2;
        hi = i === v.length - 1 ? x + gap / 2 : (x + v[i + 1]) / 2;
      } else {
        lo = i === 0 ? firstLo : x - tol;
        hi = i === v.length - 1 ? x + gap : v[i + 1] - tol;
      }
      return [lo, hi];
    });
  }

  // ---- gán buổi (Sáng/Chiều) cho các nhãn tiết theo thứ tự đọc
  // seq: [{session?, num?, pos}]. Nhãn chỉ có session => đổi buổi. Số tiết quay về nhỏ hơn => sang buổi chiều.
  function resolvePeriods(seq, firstSession) {
    var out = [], sess = firstSession || null, prev = 0, anyExplicit = false;
    seq.forEach(function (p) {
      if (p.session) { sess = p.session; anyExplicit = true; }
      if (p.num == null) return;
      var b = p.session || sess;
      if (!b) b = 'SANG';
      if (!p.session && out.length && p.num <= prev && b === 'SANG') b = 'CHIEU';
      sess = b; prev = p.num;
      out.push({ buoi: b, tiet: p.num, pos: p.pos });
    });
    // đánh số liên tục 1..10, không có nhãn buổi và không quay về: tiết > 5 là buổi chiều
    var maxT = Math.max.apply(null, out.map(function (o) { return o.tiet; }));
    var hasChieu = out.some(function (o) { return o.buoi === 'CHIEU'; });
    if (!anyExplicit && !firstSession && !hasChieu && maxT > 5) out.forEach(function (o) { if (o.tiet > 5) { o.buoi = 'CHIEU'; o.tiet -= 5; } });
    return out;
  }

  // ---- trích tiết dạy từ chữ trong ô
  function lessonFromCell(text, hooks, warns) {
    if (!text) return null;
    var n = (text.match(CLASS_G) || []).length;
    if (n > 1) warns.push('Một ô có nhiều lớp: "' + text.slice(0, 40) + '" (chỉ lấy lớp đầu)');
    var ex = hooks.extract(text, '');
    if (!ex || !ex.mon) return null;
    return { mon: ex.mon, lop: ex.lop || '' };
  }

  function scoreLessons(ls) { return ls.filter(function (l) { return l.lop; }).length * 2 + ls.length; }

  // ---- bảng THỨ THEO CỘT (H)
  function parseH(region, hdrs, unit, hooks) {
    var tolY = unit === 'cell' ? 8 : 3.5;
    hdrs = hdrs.slice().sort(function (a, b) { return a.xc - b.xc; });
    var xs = hdrs.map(function (d) { return d.xc; });
    var colW = median(xs.slice(1).map(function (x, i) { return x - xs[i]; })) || 100;
    var hdrY = mean(hdrs.map(function (d) { return d.y; }));
    var left = xs[0] - colW / 2;
    // nhãn: cột trái (số tiết, Sáng/Chiều) + dòng tiêu đề buổi trải ngang bảng ("Sáng", "Chiều")
    function banner(it) { var l = labelOf(it.s); return !!(l && l.session && l.num == null); }
    var labs = region.filter(function (it) { return it.y < hdrY - tolY && labelOf(it.s) && (it.xc < left || banner(it)); })
      .sort(function (a, b) { return b.y - a.y; });
    var isLabel = {};
    labs.forEach(function (it) { isLabel[it.x + '|' + it.y + '|' + it.s] = 1; });
    var seq = labs.map(function (it) { var l = labelOf(it.s); return { session: l.session, num: l.num, pos: -it.y }; });
    var periods = resolvePeriods(seq);
    if (periods.length < 3) return null;
    var best = null;
    ['center', 'top'].forEach(function (mode) {
      var bands = makeBands(periods.map(function (p) { return p.pos; }), -hdrY + tolY, mode, tolY);
      var colBands = xs.map(function (x) { return [x - colW / 2, x + colW / 2]; });
      var ls = [], warns = [];
      periods.forEach(function (p, i) {
        colBands.forEach(function (cb, j) {
          var its = region.filter(function (it) { return -it.y >= bands[i][0] && -it.y < bands[i][1] && it.xc >= cb[0] && it.xc < cb[1] && !(it.xc < left) && !isLabel[it.x + '|' + it.y + '|' + it.s]; });
          var les = lessonFromCell(cellText(its, tolY), hooks, warns);
          if (les) ls.push({ thu: hdrs[j].thu, buoi: p.buoi, tiet: p.tiet, mon: les.mon, lop: les.lop });
        });
      });
      var sc = scoreLessons(ls);
      if (!best || sc > best.score) best = { lessons: ls, score: sc, mode: mode, warns: warns };
    });
    best.dayLabels = hdrs.length; best.periods = periods.length;
    return best;
  }

  // ---- bảng THỨ THEO HÀNG (V)
  function parseV(region, hdrs, unit, hooks, headY) {
    var tolY = unit === 'cell' ? 8 : 3.5;
    hdrs = hdrs.slice().sort(function (a, b) { return b.y - a.y; });
    var ys = hdrs.map(function (d) { return -d.y; });
    var rowGap = median(ys.slice(1).map(function (y, i) { return y - ys[i]; })) || 40;
    var labelX = mean(hdrs.map(function (d) { return d.xc; }));
    var firstTop = ys[0] - rowGap / 2;
    // hàng tiêu đề: nằm trên dòng thứ đầu tiên, bên phải cột nhãn thứ
    var hdrItems = region.filter(function (it) { return -it.y < ys[0] - tolY && (headY == null || it.y < headY - tolY) && it.xc > labelX + 5 && labelOf(it.s); })
      .sort(function (a, b) { return a.xc - b.xc; });
    var seq = hdrItems.map(function (it) { var l = labelOf(it.s); return { session: null, num: l.num, pos: it.xc, _s: l.session }; })
      .filter(function (p) { return p.num != null; });
    var sessLabels = hdrItems.filter(function (it) { var l = labelOf(it.s); return l && l.session && l.num == null; })
      .sort(function (a, b) { return a.xc - b.xc; });
    var firstSession = sessLabels.length ? labelOf(sessLabels[0].s).session : null;
    var periods = resolvePeriods(seq, firstSession);
    if (periods.length < 3) return null;
    var best = null;
    ['center', 'top'].forEach(function (mode) {
      var rowBands = makeBands(ys, firstTop, mode, tolY);
      var colBands = makeBands(periods.map(function (p) { return p.pos; }), periods[0].pos - 40, 'center', 0);
      colBands[0][0] = -Infinity; colBands[colBands.length - 1][1] = Infinity;
      var ls = [], warns = [];
      hdrs.forEach(function (d, i) {
        periods.forEach(function (p, j) {
          var its = region.filter(function (it) { return -it.y >= rowBands[i][0] && -it.y < rowBands[i][1] && it.xc >= colBands[j][0] && it.xc < colBands[j][1] && it.xc > labelX + 5; });
          var les = lessonFromCell(cellText(its, tolY), hooks, warns);
          if (les) ls.push({ thu: d.thu, buoi: p.buoi, tiet: p.tiet, mon: les.mon, lop: les.lop });
        });
      });
      var sc = scoreLessons(ls);
      if (!best || sc > best.score) best = { lessons: ls, score: sc, mode: mode, warns: warns };
    });
    best.dayLabels = hdrs.length; best.periods = periods.length;
    return best;
  }

  function findDate(items, hooks) {
    for (var i = 0; i < items.length; i++) {
      if (/(từ ngày|áp dụng|hiệu lực)/i.test(items[i].s) && /\d{1,2}[\-\/\.]\d{1,2}[\-\/\.]\d{4}/.test(items[i].s)) {
        var r = hooks.parseDate(items[i].s);
        return { refStartDate: r.refDateStr, baseWeek: r.baseWeek };
      }
    }
    return null;
  }

  // ---- phân tích một vùng (một giáo viên)
  function analyzeRegion(region, unit, hooks) {
    var days = region.filter(function (it) { var d = dayOf(it.s); return d >= 2 && d <= 7; });
    if (days.length < 3) return null;
    var tolY = unit === 'cell' ? 6 : 4, tolX = unit === 'cell' ? 30 : 12;
    var rowGroup = bestCluster(days, function (d) { return d.y; }, tolY);
    var colGroup = bestCluster(days, function (d) { return d.xc; }, tolX);
    var colGroup2 = bestCluster(days, function (d) { return d.x; }, tolX);
    if (colGroup2.length > colGroup.length) colGroup = colGroup2;
    function uniq(g) { var seen = {}; return g.filter(function (d) { var k = dayOf(d.s); if (seen[k]) return false; seen[k] = 1; return true; }).map(function (d) { return { thu: dayOf(d.s), xc: d.xc, y: d.y }; }); }
    var H = uniq(rowGroup), V = uniq(colGroup);
    var res = [];
    if (H.length >= 3) { var h = parseH(region, H, unit, hooks); if (h) { h.orientation = 'H'; res.push(h); } }
    if (V.length >= 3) { var v = parseV(region, V, unit, hooks, null); if (v) { v.orientation = 'V'; res.push(v); } }
    if (!res.length) return null;
    res.sort(function (a, b) { return b.score - a.score; });
    return res[0];
  }

  // ---- phân tích nhiều trang; mỗi "Giáo viên:" mở một khối
  function analyze(pages, hooks) {
    var blocks = [], global = { warnings: [], dayLabelsFound: 0 }, lastName = '', partial = {}, headsSeen = [];
    pages.forEach(function (pg) {
      var items = pg.items.filter(function (i) { return i.s && String(i.s).trim(); });
      var heads = findHeads(items);
      var tolY = pg.unit === 'cell' ? 8 : 3.5;
      var regions = [];
      if (!heads.length) regions.push({ name: lastName, items: items });   // trang tiếp theo của cùng một giáo viên
      else {
        // phần bảng nằm phía trên dòng "Giáo viên" đầu tiên của trang là phần tiếp theo của giáo viên trước
        var above = items.filter(function (i) { return i.y > heads[0].y + tolY; });
        if (above.length >= 3 && lastName) regions.push({ name: lastName, items: above });
      }
      if (heads.length) heads.forEach(function (h, k) {
        lastName = h.name;
        if (h.name) headsSeen.push(h.name);
        var below = k + 1 < heads.length ? heads[k + 1].y : -Infinity;
        regions.push({ name: h.name, items: items.filter(function (i) { return i.y <= h.y + tolY && i.y > below + tolY; }) });
      });
      regions.forEach(function (rg) {
        var r = analyzeRegion(rg.items, pg.unit, hooks);
        if (!r) {
          var tok = rg.items.filter(function (i) { return /^\(?(?:[6-9]|1[0-2])[A-Za-z]\d{0,2}\)?$/.test(i.s) || /\b(?:[6-9]|1[0-2])[A-Z]\d\b/.test(i.s); }).length;
          if (tok >= 2) partial[rg.name] = true;
          return;
        }
        var d = findDate(rg.items.concat(items), hooks);
        blocks.push({ name: rg.name, lessons: r.lessons, orientation: r.orientation, mode: r.mode, warnings: r.warns,
          dayLabels: r.dayLabels, periods: r.periods, refStartDate: d && d.refStartDate, baseWeek: d && d.baseWeek });
      });
    });
    return { blocks: blocks, warnings: global.warnings, partial: partial, headsSeen: headsSeen };
  }

  return { analyze: analyze, sheetToPage: sheetToPage, dayOf: dayOf, labelOf: labelOf, words: words };
});
