// background.js - Trợ Lý CSDL v5.7.0 (service worker)
// Việc duy nhất: kiểm tra phiên bản mới định kỳ và hiện chấm báo trên biểu tượng.
// Tác quyền: © 2026 Thầy Nông Văn Hùng và Cộng đồng AI Giáo dục Đồng Nai

const VERSION_URL = 'https://raw.githubusercontent.com/hungcnfree/lbg-dongnai/main/version.json';
const ALARM = 'csdl-update-check';

function isNewer(remote, local) {
  const x = String(remote).split('.').map(Number);
  const y = String(local).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d > 0;
  }
  return false;
}

async function refreshBadge() {
  const st = await chrome.storage.local.get(['csdl_enabled', 'csdl_update_info']);
  const enabled = st.csdl_enabled !== false;
  const info = st.csdl_update_info;
  if (!enabled) {
    await chrome.action.setBadgeText({ text: 'OFF' });
    await chrome.action.setBadgeBackgroundColor({ color: '#6B7280' });
    await chrome.action.setTitle({ title: 'Trợ Lý CSDL - đang tắt' });
  } else if (info && info.available) {
    await chrome.action.setBadgeText({ text: 'NEW' });
    await chrome.action.setBadgeBackgroundColor({ color: '#D97706' });
    await chrome.action.setTitle({ title: 'Trợ Lý CSDL - có bản mới v' + info.latest });
  } else {
    await chrome.action.setBadgeText({ text: '' });
    await chrome.action.setTitle({ title: 'Trợ Lý CSDL THCS Đăk Ơ' });
  }
}

async function checkUpdate(force) {
  const st = await chrome.storage.local.get(['csdl_auto_update', 'csdl_update_info']);
  if (!force && st.csdl_auto_update === false) return st.csdl_update_info || null;
  try {
    const r = await fetch(VERSION_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const data = await r.json();
    const cur = chrome.runtime.getManifest().version;
    const info = {
      checkedAt: Date.now(),
      latest: data.version,
      available: !!data.version && isNewer(data.version, cur),
      url: (data.downloadUrls && data.downloadUrls.dakoZip) || '',
      error: false
    };
    await chrome.storage.local.set({ csdl_update_info: info });
    await refreshBadge();
    return info;
  } catch (e) {
    const prev = st.csdl_update_info || {};
    const info = Object.assign({}, prev, { checkedAt: Date.now(), error: true });
    await chrome.storage.local.set({ csdl_update_info: info });
    return info;
  }
}

chrome.alarms.get(ALARM, (a) => {
  if (!a) chrome.alarms.create(ALARM, { delayInMinutes: 1, periodInMinutes: 360 });
});
chrome.runtime.onInstalled.addListener(() => { checkUpdate(false); refreshBadge(); });
chrome.runtime.onStartup.addListener(() => { checkUpdate(false); refreshBadge(); });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === ALARM) checkUpdate(false); });
chrome.storage.onChanged.addListener((ch, area) => {
  if (area === 'local' && (ch.csdl_enabled || ch.csdl_update_info)) refreshBadge();
});
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'CHECK_UPDATE_NOW') {
    checkUpdate(true).then((info) => sendResponse({ ok: true, info: info }));
    return true;
  }
});
refreshBadge();
