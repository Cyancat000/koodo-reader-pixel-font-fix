// ==UserScript==
// @name         Koodo Reader像素字体修复
// @namespace    local.koodo.reader
// @version      1.3.0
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
  // 按正文块的实际内容起点对齐，不改宽度、换行或原书边距。
  function alignText(frame, doc, sheet) {
    const marker = 'data-koodo-pixel-shift';
    const base = 'body, body * { text-justify: none !important; }';
    const marked = new Set();
    let pending = 0;

    function reset() {
      for (const el of marked) el.removeAttribute(marker);
      marked.clear();
      sheet.replaceSync(base);
    }

    function align() {
      pending = 0;
      // 先移除上次的偏移，避免在连续缩放时反复叠加。
      reset();
      if (!doc.body || !doc.defaultView) return;
      const dpr = window.devicePixelRatio || 1;
      const origin = frame.getBoundingClientRect().left + frame.clientLeft;
      const shifts = new Map();
      const blocks = new Set();
      // 从文字向上找块级容器，行内强调、链接等跟随整段一起移动。
      const texts = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
      for (let text; (text = texts.nextNode());) {
        if (!text.data.trim()) continue;
        let el = text.parentElement;
        while (el && el !== doc.body && !blocks.has(el)) {
          const style = doc.defaultView.getComputedStyle(el);
          if (style.display === 'inline' || style.display === 'contents') {
            el = el.parentElement;
            continue;
          }
          if ((style.display === 'block' || style.display === 'list-item') &&
              style.position === 'static' && style.writingMode === 'horizontal-tb' &&
              style.direction === 'ltr' && style.textAlign !== 'center' &&
              style.textAlign !== 'right' && style.textAlign !== 'end') {
            blocks.add(el);
          }
          break;
        }
      }

      // 先统一读取布局，再写样式。嵌套正文块只补偿父级尚未修正的部分。
      const offsets = new Map();
      for (const el of blocks) {
        const rect = el.getClientRects()[0];
        if (!rect) continue;
        const style = doc.defaultView.getComputedStyle(el);
        const x = origin + rect.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
        offsets.set(el, Math.round(x * dpr) / dpr - x);
      }
      for (const [el, offset] of offsets) {
        let parent = el.parentElement;
        while (parent && !offsets.has(parent)) parent = parent.parentElement;
        const shift = offset - (offsets.get(parent) || 0);
        if (Math.abs(shift) < 0.001) continue;
        if (!shifts.has(shift)) shifts.set(shift, shifts.size);
        el.setAttribute(marker, shifts.get(shift));
        marked.add(el);
      }
      const rules = [base];
      for (const [shift, id] of shifts) {
        rules.push(`[${marker}="${id}"] { position: relative !important; left: ${shift}px !important; right: auto !important; }`);
      }
      sheet.replaceSync(rules.join('\n'));
    }

    function schedule() {
      if (!pending) pending = requestAnimationFrame(align);
    }
    const changes = new MutationObserver(schedule);
    changes.observe(doc, { subtree: true, childList: true, characterData: true, attributeFilter: ['class', 'style', 'dir'] });
    const sizes = new ResizeObserver(schedule);
    sizes.observe(frame);
    if (doc.documentElement) sizes.observe(doc.documentElement);
    window.addEventListener('resize', schedule);
    const fonts = doc.fonts;
    fonts.addEventListener('loadingdone', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(pending);
      changes.disconnect();
      sizes.disconnect();
      window.removeEventListener('resize', schedule);
      fonts.removeEventListener('loadingdone', schedule);
      reset();
    };
  }

  let reader, sheet, bookDocument, stopAligning;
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
      stopAligning();
      stopAligning = null;
      bookDocument.adoptedStyleSheets = bookDocument.adoptedStyleSheets.filter(s => s !== sheet);
      sheet = null;
    }
    bookDocument = doc;
    if (!doc) return;
    // 使用正文文档自己的样式表，换章重写 head 时也能保留。
    sheet = new doc.defaultView.CSSStyleSheet();
    doc.adoptedStyleSheets.push(sheet);
    stopAligning = alignText(reader, doc, sheet);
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
