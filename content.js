console.log("JustTheMsg: Logic loaded.");

let isEnabled = true;

// 1. Initialize settings
chrome.storage.local.get(['enabled'], (result) => {
    isEnabled = result.enabled !== false;
    if (isEnabled) startObserver();
});

// Listen for popup settings changes
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === "update_settings") {
        chrome.storage.local.get(['enabled'], (res) => {
            isEnabled = res.enabled !== false;
            if (isEnabled) {
                checkForEmailBody(); 
            } else {
                // Disable: Show everything
                document.querySelectorAll('.jtm-hidden').forEach(el => el.classList.remove('jtm-hidden'));
                document.querySelectorAll('.jtm-toggle-btn').forEach(btn => btn.remove());
            }
        });
    }
});

function startObserver() {
    const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            if (mutation.addedNodes.length && isEnabled) {
                checkForEmailBody();
            }
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
}

function checkForEmailBody() {
    const emailBodies = document.querySelectorAll('.a3s');
    emailBodies.forEach(emailBody => {
        if (isEnabled && !emailBody.classList.contains('jtm-processed')) {
            emailBody.classList.add('jtm-processed');
            processEmail(emailBody);
        }
    });
}

function processEmail(root) {
    const CUTOFF_PHRASES = [
        "viele grüße", "mit freundlichen grüßen", "liebe grüße", "beste grüße", 
        "best regards", "kind regards", "sincerely", "cheers", "thanks,", "thank you,", "mfg", "vg", "lg", "herzliche grüße", "gruß", "schöne grüße"
    ];

    // Helper: Find the deepest text node containing the phrase
    const candidates = root.querySelectorAll('div, p, span, font, td');
    let triggerElement = null;

    for (const el of candidates) {
        // Optimization: Skip large containers
        if (el.children.length > 2) continue;

        const text = el.innerText ? el.innerText.toLowerCase().trim() : "";
        if (CUTOFF_PHRASES.some(phrase => text.includes(phrase))) {
            triggerElement = el;
            break; 
        }
    }

    if (triggerElement) {
        let current = triggerElement;
        let countHidden = 0;

        // Walk up the tree and hide siblings that come AFTER the greeting
        while (current && current !== root && root.contains(current)) {
            let nextSibling = current.nextElementSibling;
            
            while (nextSibling) {
                // Don't hide our own button if it exists
                if (!nextSibling.classList.contains('jtm-toggle-btn')) {
                    // MARK IT as junk, and HIDE it
                    nextSibling.classList.add('jtm-hidden', 'jtm-junk-node');
                    countHidden++;
                }
                nextSibling = nextSibling.nextElementSibling;
            }
            current = current.parentElement;
        }

        if (countHidden > 0) {
            addToggleButton(root);
        }
    }
}

function addToggleButton(root) {
    if (root.querySelector('.jtm-toggle-btn')) return;

    const btn = document.createElement('div');
    btn.className = 'jtm-toggle-btn';
    btn.innerText = '✂️ Footer Filtered. Show Junk';
    
    // We track state using the button's data attribute to be safe
    btn.dataset.hidden = "true";

    btn.onclick = (e) => {
        e.stopPropagation();
        
        // Find all elements we marked as junk in this specific email
        const junkNodes = root.querySelectorAll('.jtm-junk-node');
        const isHidden = btn.dataset.hidden === "true";

        if (isHidden) {
            // SHOW: Remove the hidden class
            junkNodes.forEach(el => el.classList.remove('jtm-hidden'));
            btn.innerText = 'Show Cleaner View';
            btn.dataset.hidden = "false";
        } else {
            // HIDE: Add the hidden class back
            junkNodes.forEach(el => el.classList.add('jtm-hidden'));
            btn.innerText = '✂️ Footer Filtered. Show Junk';
            btn.dataset.hidden = "true";
        }
    };

    root.appendChild(btn);
}