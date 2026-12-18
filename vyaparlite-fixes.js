/* VyaparLite add-ons: bug fixes + 7-day chart + PWA (offline/install) */
(function () {
  'use strict';

  // 1) Fix: customer receipts were counted as expenses in totals
  window.renderSettingsStats = function () {
    let s = 0, e = 0;
    transactions.forEach(t => {
      if (t.type === 'sale') s += Number(t.amount);
      else if (t.type === 'expense') e += Number(t.amount);
    });
    document.getElementById('sum-all-sale').textContent = '₹' + formatINR(s);
    document.getElementById('sum-all-exp').textContent = '₹' + formatINR(e);
    document.getElementById('sum-all-net').textContent = '₹' + formatINR(s - e);
  };

  // 2) Fix: WhatsApp summary used bill amount (not money received) and counted receipts as expense
  window.copyWhatsAppSummary = function () {
    const today = getTodayStr();
    let sale = 0, exp = 0, upi = 0, cash = 0, card = 0, due = 0;
    transactions.filter(t => t.date === today).forEach(t => {
      const a = Number(t.amount) || 0;
      if (t.type === 'sale') {
        sale += a;
        const got = Number(t.paid ?? t.amount) || 0;
        due += Number(t.due || 0);
        if (t.mode === 'UPI') upi += got; else if (t.mode === 'Cash') cash += got; else if (t.mode === 'Card') card += got;
      } else if (t.type === 'receipt') cash += a;
      else if (t.type === 'expense') exp += a;
    });
    const text = `*${settings.bizName || 'VyaparLite'} - Aaj ka Hisab (${today})*\n----------------------\n` +
      `Total Sale: ₹${formatINR(sale)}\nTotal Expense: ₹${formatINR(exp)}\n*Net: ₹${formatINR(sale - exp)}*\n` +
      (due > 0 ? `Udhaar baki: ₹${formatINR(due)}\n` : '') +
      `\nUPI: ₹${formatINR(upi)} | Cash: ₹${formatINR(cash)} | Card: ₹${formatINR(card)}`;
    copyText(text, 'Daily summary copied for WhatsApp!');
  };

  // 3) New: last 7 days sales chart on Home
  function dayKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function weekChart() {
    const host = document.getElementById('view-dashboard');
    const recent = document.getElementById('recent-list');
    if (!host || !recent) return;
    let box = document.getElementById('week-chart');
    if (!box) {
      box = document.createElement('div');
      box.id = 'week-chart';
      box.style.cssText = 'grid-column:1/-1;background:#111827;border:1px solid #1f2937;border-radius:22px;padding:16px';
      host.insertBefore(box, recent.parentElement);
    }
    const days = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
    const vals = days.map(d => transactions.filter(t => t.type === 'sale' && t.date === dayKey(d))
      .reduce((a, t) => a + Number(t.amount || 0), 0));
    const max = Math.max(...vals, 1);
    const total = vals.reduce((a, b) => a + b, 0);
    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
      '<h3 style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#d1d5db">Last 7 Days Sale</h3>' +
      '<span style="font-size:12px;font-weight:700;color:#34d399">₹' + formatINR(total) + '</span></div>' +
      '<div style="display:flex;align-items:flex-end;gap:8px;height:130px;margin-top:14px">' +
      vals.map((v, i) =>
        '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px">' +
        '<span style="font-size:9px;color:#9ca3af">' + (v ? formatINR(v) : '') + '</span>' +
        '<div style="width:100%;border-radius:8px 8px 0 0;background:' + (i === 6 ? '#10b981' : 'rgba(16,185,129,.55)') +
        ';height:' + Math.max(v / max * 100, 3) + '%"></div>' +
        '<span style="font-size:9px;color:#6b7280">' + days[i].toLocaleDateString('en-IN', { weekday: 'short' }) + '</span></div>'
      ).join('') + '</div>';
  }
  const baseRenderAll = window.renderAll;
  window.renderAll = function () { baseRenderAll(); weekChart(); };
  weekChart();

  // 4) New: installable + offline (PWA)
  const link = document.createElement('link');
  link.rel = 'manifest'; link.href = 'manifest.json';
  document.head.appendChild(link);
  const theme = document.createElement('meta');
  theme.name = 'theme-color'; theme.content = '#080d18';
  document.head.appendChild(theme);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
