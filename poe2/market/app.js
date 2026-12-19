// POE2 market compatibility entry
(() => {
  'use strict';
  const choices = {"modern": ["market-app.f48467dd80662d46.js", "sha256-9IRn3YBmLUZaXzm7V2yNUcakHjy7JezJSH0mULKOu2s="], "legacy": ["market-legacy.6419e46b30fda50b.js", "sha256-ZBnkazD9pQtsmMSBvY4Yct0oPEQqDc6zbEQVxAFKDSk="]};
  const current = document.currentScript;
  const [asset, hash] = document.getElementById('boardCount') ? choices.modern : choices.legacy;
  const script = document.createElement('script');
  script.src = new URL(asset, current.src);
  script.integrity = hash;
  script.addEventListener('error', () => {
    const status = document.getElementById('syncStatus');
    if (status) status.textContent = '行情资源暂时无法加载';
    const alerts = document.getElementById('globalAlerts');
    if (!alerts) return;
    const message = document.createElement('p');
    message.textContent = '行情暂时无法载入。';
    const link = document.createElement('a');
    link.href = '/poe2/currency/';
    link.textContent = '查看通货图鉴';
    message.append(link);
    alerts.append(message);
  });
  document.head.append(script);
})();
