(function () {
  function handleModifierEvent(event) {
    if (event.key !== 'Control' && event.key !== 'Shift') {
      return;
    }

    if (event.type === 'keydown' && event.repeat) {
      return;
    }

    browser.runtime
      .sendMessage({ type: 'modifier-anchor-refresh' })
      .catch(() => {});
  }

  window.addEventListener('keydown', handleModifierEvent, { capture: true });
  window.addEventListener('keyup', handleModifierEvent, { capture: true });
})();
