export function getBrowserAPI() {
    if (typeof chrome !== "undefined" && chrome.storage) {
        return chrome;
    }
    if (typeof browser !== "undefined" && browser.storage) {
        return browser;
    }
    return null;
}
