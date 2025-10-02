(function () {
  window.addEventListener(
    'keyup',
    (event) => {
      if (event.key === 'Control') {
        browser.runtime.sendMessage({ type: 'ctrl-keyup' }).catch(() => {});
      }
    },
    { capture: true }
  );
})();
