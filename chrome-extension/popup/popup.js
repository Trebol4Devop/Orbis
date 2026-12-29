import { getBrowserAPI } from "../shared/browser-api.js";
import { initMeetControls } from "./meet-controls.js";
import { initUediControls } from "./portal-controls.js";

const browserAPI = getBrowserAPI();

if (browserAPI) {
    initializePopup();
}

function sendToContentScript(message, callback) {
    browserAPI.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs[0]) {
            if (typeof callback === "function") {
                callback(null);
            }
            return;
        }

        browserAPI.tabs.sendMessage(tabs[0].id, message, (response) => {
            if (browserAPI.runtime.lastError) {
                if (typeof callback === "function") {
                    callback(null);
                }
                return;
            }

            if (typeof callback === "function") {
                callback(response);
            }
        });
    });
}

function initializePopup() {
    initMeetControls({ browserAPI, sendToContentScript });
    initUediControls({ browserAPI });
}