// import_frame.js - chỉ chạy bên trong cửa sổ "Nhập từ Excel" (KhaiBaoLichBaoGiangTuExcel).
// Đường dự phòng: nếu trang cha không thao tác trực tiếp được thì nhận file qua postMessage.
(function () {
  function plain(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
  function pickImportButton(doc) {
    const cands = Array.from(doc.querySelectorAll('input[type="submit"], input[type="button"], button, a[role="button"], a.btn, a.rbButton'));
    const bad = /mẫu|template|tải xuống|download|đóng|hủy|huỷ|close|cancel|thoát/i;
    const list = cands.map((el) => ({ el, t: plain(el.value || el.textContent || el.title) })).filter((x) => x.t && !bad.test(x.t));
    const m = list.find((x) => /^nhập\b/i.test(x.t)) || list.find((x) => /nhập|import|upload|tải lên|thực hiện|đồng ý/i.test(x.t));
    return m ? m.el : (list.length === 1 ? list[0].el : null);
  }
  window.addEventListener('message', (event) => {
    if (!event.data || event.data.type !== 'CSDL_AUTO_IMPORT_EXCEL') return;
    try {
      const fileInput = document.querySelector('input[type="file"]');
      if (!fileInput) return;
      const dt = new DataTransfer();
      dt.items.add(new File([event.data.arrayBuffer], event.data.fileName, {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }));
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      setTimeout(() => { const b = pickImportButton(document); if (b) b.click(); }, 1500);
    } catch (err) {
      console.warn('[CSDL Robot] Lỗi nạp trong cửa sổ nhập:', err);
    }
  });
})();
