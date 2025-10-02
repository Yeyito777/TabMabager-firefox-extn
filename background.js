'use strict';

browser.runtime.onInstalled.addListener(() => {
  console.log('Blank Firefox extension installed.');
});

const RIGHT_COMMAND = /^move-right-(\d)$/;
const LEFT_COMMAND = /^move-left-(\d)$/;
const MOVE_TAB_LEFT_COMMAND = 'move-tab-left';
const MOVE_TAB_RIGHT_COMMAND = 'move-tab-right';
const MOVE_TO_FIRST_TAB_COMMAND = 'move-to-first-tab';
const MOVE_TO_LAST_TAB_COMMAND = 'move-to-last-tab';
const ANCHOR_RESET_DELAY_MS = 1500;

let anchorState = null;
let anchorResetTimerId = null;

browser.commands.onCommand.addListener(async (command) => {
  if (command === MOVE_TAB_LEFT_COMMAND) {
    await moveActiveTab(-1);
    return;
  }

  if (command === MOVE_TAB_RIGHT_COMMAND) {
    await moveActiveTab(1);
    return;
  }

  if (command === MOVE_TO_FIRST_TAB_COMMAND) {
    await activateEdgeTab('first');
    return;
  }

  if (command === MOVE_TO_LAST_TAB_COMMAND) {
    await activateEdgeTab('last');
    return;
  }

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
  if (!message || !message.type) {
    return;
  }

  if (message.type === 'modifier-anchor-refresh' || message.type === 'ctrl-keyup') {
    refreshAnchorToActiveTab();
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

async function moveActiveTab(direction) {
  try {
    const tabs = await browser.tabs.query({ currentWindow: true });
    if (tabs.length === 0) {
      return;
    }

    const activeTab = tabs.find((tab) => tab.active);
    if (!activeTab) {
      return;
    }

    const tabCount = tabs.length;
    const targetIndex = clampIndex(activeTab.index + direction, tabCount);

    if (targetIndex === activeTab.index) {
      return;
    }

    await browser.tabs.move(activeTab.id, { index: targetIndex });
    await browser.tabs.update(activeTab.id, { active: true });
    resetAnchor();
  } catch (error) {
    console.error('Failed to reorder tab:', error);
  }
}

async function activateEdgeTab(position) {
  if (position !== 'first' && position !== 'last') {
    return;
  }

  try {
    const tabs = await browser.tabs.query({ currentWindow: true });
    if (tabs.length === 0) {
      return;
    }

    const targetTab = position === 'first' ? tabs[0] : tabs[tabs.length - 1];
    if (!targetTab) {
      return;
    }

    if (!targetTab.active) {
      await browser.tabs.update(targetTab.id, { active: true });
    }

    scheduleAnchorReset();
  } catch (error) {
    console.error(`Failed to activate ${position} tab:`, error);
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

async function refreshAnchorToActiveTab() {
  try {
    const [activeTab] = await browser.tabs.query({ currentWindow: true, active: true });

    if (!activeTab) {
      resetAnchor();
      return;
    }

    anchorState = { tabId: activeTab.id, windowId: activeTab.windowId };
    clearAnchorResetTimer();
  } catch (error) {
    console.error('Failed to refresh anchor to active tab:', error);
  }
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

function clampIndex(index, length) {
  if (index < 0) {
    return 0;
  }
  if (index >= length) {
    return length - 1;
  }
  return index;
}
