// Older TV engines (Chromium before 84, such as Tizen 5.x) ignore flex gap; legacy-gap.css supplies margins there.
(function () {
  var probe = document.createElement('div');
  probe.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;gap:1px;position:absolute;visibility:hidden';
  probe.appendChild(document.createElement('div'));
  probe.appendChild(document.createElement('div'));
  document.body.appendChild(probe);
  if (probe.scrollHeight !== 1) document.documentElement.className += ' no-flex-gap';
  document.body.removeChild(probe);
})();
