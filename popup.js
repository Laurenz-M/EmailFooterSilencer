document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('toggle-switch');

  // Load saved state (default to true)
  chrome.storage.local.get(['enabled'], (result) => {
    toggle.checked = result.enabled !== false; // Default true
  });

  // Save state on change
  toggle.addEventListener('change', () => {
    chrome.storage.local.set({ enabled: toggle.checked }, () => {
      // Optional: Send message to content script to update immediately without refresh
      chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        if(tabs[0]) chrome.tabs.sendMessage(tabs[0].id, {action: "update_settings"});
      });
    });
  });
});