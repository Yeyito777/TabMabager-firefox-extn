'use strict';

browser.runtime.onInstalled.addListener(() => {
  console.log('Blank Firefox extension installed.');
});

const RIGHT_COMMAND = /^move-right-(\d)$/;
const LEFT_COMMAND = /^move-left-(\d)$/;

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

    const tabCount = tabs.length;
    const targetIndex = ((activeTab.index + offset) % tabCount + tabCount) % tabCount;
    const targetTab = tabs[targetIndex];

    if (!targetTab) {
      return;
    }

    await browser.tabs.update(targetTab.id, { active: true });
  } catch (error) {
    console.error('Failed to move tab:', error);
  }
}
