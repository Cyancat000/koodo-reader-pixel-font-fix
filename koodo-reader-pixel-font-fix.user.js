// ==UserScript==
// @name         Koodo Reader像素字体修复
// @namespace    local.koodo.reader
// @version      1.2.1
// @description  将正文字号下限降到 1px，可通过脚本菜单开关像素字体修复
// @match        https://web.koodoreader.com/*
// @run-at       document-end
// @noframes
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        unsafeWindow
// ==/UserScript==

(() => {
  'use strict';
  const minimum = '1';
  const selector = '.font-size-selector > input[type="range"][min="13"][max="80"][step="1"]';

  // 原生事件处理器还会按 React 组件的 item.minValue 再次限制输入。
  function fontConfig(slider) {
    const key = Object.keys(slider).find(k => k.startsWith('__reactFiber$'));
    for (let node = slider[key]; node; node = node.return) {
      const item = node.memoizedProps?.item;
      if (item?.mode === 'fontSize' && item.maxValue === 80) return item;
    }
  }

  function unlock() {
    // 菜单权限使脚本运行在沙箱中，从页面上下文读取 React 的内部属性。
    for (const slider of unsafeWindow.document.querySelectorAll(selector)) {
      const config = fontConfig(slider);
      if (!config || Object.isFrozen(config)) continue;
      config.minValue = Number(minimum);
      config.minLabel = minimum;
      const label = slider.parentElement.previousElementSibling;
      slider.min = minimum;
      if (label?.matches('.ultra-small-size') && label.textContent.trim() === '13') {
        label.textContent = minimum;
      }
    }
  }

  // 所有使用 KooKit 正文框架的格式共用开关，默认关闭。
  const pixelKey = 'koodo-small-font:pixel-fix';
  let menuId;
  function updateMenu() {
    if (menuId != null) GM_unregisterMenuCommand(menuId);
    const enabled = localStorage.getItem(pixelKey) === '1';
    menuId = GM_registerMenuCommand(`像素字体修复：${enabled ? '已开启（点击关闭）' : '已关闭（点击开启）'}`, () => {
      localStorage.setItem(pixelKey, enabled ? '0' : '1');
      syncPixelStyle();
      updateMenu();
    });
  }
  window.addEventListener('storage', event => {
    if (event.key !== pixelKey && event.key !== null) return;
    syncPixelStyle();
    updateMenu();
  });
  updateMenu();
  let reader, sheet, bookDocument;
  function syncPixelStyle() {
    const frame = localStorage.getItem(pixelKey) === '1'
      ? document.querySelector('iframe#kookit-iframe') : null;
    if (reader !== frame) {
      reader?.removeEventListener('load', syncPixelStyle);
      reader = frame;
      reader?.addEventListener('load', syncPixelStyle);
    }
    const doc = reader?.contentDocument;
    if (doc === bookDocument) return;
    if (sheet) {
      bookDocument.adoptedStyleSheets = bookDocument.adoptedStyleSheets.filter(s => s !== sheet);
      sheet = null;
    }
    bookDocument = doc;
    if (!doc) return;
    // 使用正文文档自己的样式表，换章重写 head 时也能保留。
    sheet = new doc.defaultView.CSSStyleSheet();
    sheet.replaceSync('body, body * { text-justify: none !important; }');
    doc.adoptedStyleSheets.push(sheet);
  }

  window.addEventListener('hashchange', syncPixelStyle);
  new MutationObserver(syncPixelStyle).observe(document.body, { childList: true, subtree: true });
  syncPixelStyle();

  // 阅读器会在切换设置面板时重新创建控件。保留原生输入和保存逻辑。
  new MutationObserver(unlock).observe(document.body, {
    childList: true, subtree: true, attributeFilter: ['min']
  });
  unlock();
})();
