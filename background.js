'use strict';

browser.runtime.onInstalled.addListener(() => {
  console.log('Blank Firefox extension installed.');
});

const RIGHT_COMMAND = /^move-right-(\d)$/;
const LEFT_COMMAND = /^move-left-(\d)$/;
const ANCHOR_RESET_DELAY_MS = 1500;

let anchorState = null;
let anchorResetTimerId = null;

browser.commands.onCommand.addListener(async (command) => {
  const rightMatch = RIGHT_COMMAND.exec(command);
  if (rightMatch) {
    const distance = parseInt(rightMatch[1], 10);
    await moveByOffset(distance);
    return;
  }

  const leftMatch = LEFT_COMMAND.exec(command);
  if (leftMatch) {
    const distance = parseInt(leftMatch[1], 10);
    await moveByOffset(-distance);
  }
});

browser.runtime.onMessage.addListener((message) => {
  if (message && message.type === 'ctrl-keyup') {
    resetAnchor();
  }
});

browser.tabs.onRemoved.addListener((tabId) => {
  if (anchorState && anchorState.tabId === tabId) {
    resetAnchor();
  }
});

browser.windows.onFocusChanged.addListener(() => {
  resetAnchor();
});

async function moveByOffset(offset) {
  try {
    const tabs = await browser.tabs.query({ currentWindow: true });
    if (tabs.length === 0) {
      return;
    }

    const activeTab = tabs.find((tab) => tab.active);
    if (!activeTab) {
      return;
    }

    const baseTab = resolveAnchor(tabs, activeTab);
    const tabCount = tabs.length;
    const targetIndex = normalizeIndex(baseTab.index + offset, tabCount);
    const targetTab = tabs[targetIndex];

    if (!targetTab) {
      return;
    }

    await browser.tabs.update(targetTab.id, { active: true });
    scheduleAnchorReset();
  } catch (error) {
    console.error('Failed to move tab:', error);
  }
}

function resolveAnchor(tabs, activeTab) {
  if (
    !anchorState ||
    anchorState.windowId !== activeTab.windowId ||
    !tabs.some((tab) => tab.id === anchorState.tabId)
  ) {
    anchorState = { tabId: activeTab.id, windowId: activeTab.windowId };
    clearAnchorResetTimer();
    return activeTab;
  }

  const tab = tabs.find((item) => item.id === anchorState.tabId);
  return tab || activeTab;
}

function resetAnchor() {
  anchorState = null;
  clearAnchorResetTimer();
}

function scheduleAnchorReset() {
  clearAnchorResetTimer();
  anchorResetTimerId = setTimeout(() => {
    anchorResetTimerId = null;
    anchorState = null;
  }, ANCHOR_RESET_DELAY_MS);
}

function clearAnchorResetTimer() {
  if (anchorResetTimerId) {
    clearTimeout(anchorResetTimerId);
    anchorResetTimerId = null;
  }
}

function normalizeIndex(index, length) {
  return ((index % length) + length) % length;
}
