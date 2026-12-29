// UEDI Auto Login Script
// Compatible con Chrome y Brave

// Obtener la API
const API = (typeof chrome !== 'undefined' && chrome.storage) ? chrome : 
            (typeof browser !== 'undefined' && browser.storage) ? browser : 
            null;

if (!API) {
    console.error('Navegador API no disponible para autologin');
}

let loginAttempted = false;

// Función principal para detectar y rellenar el formulario de login
function attemptAutoLogin() {
    // Evitar intentos múltiples
    if (loginAttempted) {
        return;
    }

    if (!API) {
        console.error('API no disponible, no se puede obtener credenciales');
        return;
    }

    // Obtener credenciales guardadas
    API.storage.sync.get(['autoLoginUEDI', 'uediUsername', 'uediPassword'], (data) => {
        if (!data.autoLoginUEDI || !data.uediUsername || !data.uediPassword) {
            return;
        }
        
        // Buscar campo de username
        const usernameInput = findInputField(['username', 'login', 'email', 'user', 'correo', 'uname']);
        
        if (!usernameInput) {
            return;
        }

        // Encontrar campo de contraseña
        const passwordInput = document.querySelector('input[type="password"]');
        if (!passwordInput) {
            return;
        }
        loginAttempted = true;

        // Rellenar los campos
        fillInputField(usernameInput, data.uediUsername);
        fillInputField(passwordInput, data.uediPassword);

        // Buscar y hacer click en el botón de login
        setTimeout(() => {
            const loginButton = findLoginButton();
            if (loginButton) {
                loginButton.click();
            } else {
                // Intentar submit del formulario
                const form = usernameInput.closest('form');
                if (form) {
                    form.submit();
                }
            }
        }, 500);
    });
}

// Función para encontrar campo de input por atributos
function findInputField(possibleNames) {
    // Buscar por name attribute EXACTO
    for (let name of possibleNames) {
        const input = document.querySelector(`input[name="${name}"]`);
        if (input && input.type !== 'hidden') {
            return input;
        }
    }

    // Buscar por name attribute con wildcard
    for (let name of possibleNames) {
        const input = document.querySelector(`input[name*="${name}"]`);
        if (input && input.type !== 'hidden' && input.type === 'text') {
            return input;
        }
    }

    // Buscar por id attribute
    for (let id of possibleNames) {
        const input = document.querySelector(`input#${id}`);
        if (input && input.type !== 'hidden') {
            return input;
        }
    }

    // Buscar por placeholder
    for (let placeholder of possibleNames) {
        const input = document.querySelector(`input[placeholder*="${placeholder}" i]`);
        if (input && input.type !== 'hidden') {
            return input;
        }
    }

    // Buscar por aria-label
    for (let label of possibleNames) {
        const input = document.querySelector(`input[aria-label*="${label}" i]`);
        if (input && input.type !== 'hidden') {
            return input;
        }
    }

    // Buscar inputs de type text
    const allTextInputs = document.querySelectorAll('input[type="text"]:not([readonly]):not([disabled])');
    if (allTextInputs.length > 0) {
        // Si solo hay uno, usarlo
        if (allTextInputs.length === 1) {
            return allTextInputs[0];
        }
        // Usar el primero visible
        for (let input of allTextInputs) {
            if (isVisible(input)) {
                return input;
            }
        }
    }

    return null;
}

// Función para verificar si un elemento es visible
function isVisible(element) {
    return !!(element.offsetWidth || element.offsetHeight || element.getClientRects().length);
}

// Función para rellenar un campo de input
function fillInputField(input, value) {
    if (!input) return;
    
    // Establecer valor directamente
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    nativeInputValueSetter.call(input, value);
    
    input.value = value;
    
    // Disparar eventos para que el navegador y scripts de la página lo detecten
    const events = [
        new Event('input', { bubbles: true }),
        new Event('change', { bubbles: true }),
        new Event('blur', { bubbles: true }),
        new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }),
        new KeyboardEvent('keyup', { bubbles: true, key: 'Enter' })
    ];
    
    events.forEach(event => {
        try {
            input.dispatchEvent(event);
        } catch (e) {
            // Ignorar errores de eventos no soportados por la página.
        }
    });
}

// Función para encontrar y retornar el botón de login
function findLoginButton() {
    const possibleTexts = [
        'login', 'iniciar', 'entrar', 'acceder', 'sign in', 'ingresar', 
        'enviar', 'conectar', 'autentificar', 'ok', 'submit', 'ir'
    ];
    
    // Buscar button[type="submit"] o input[type="submit"]
    const submitBtn = document.querySelector('button[type="submit"], input[type="submit"]');
    if (submitBtn && isVisible(submitBtn)) {
        return submitBtn;
    }

    // Buscar por texto del botón (case-insensitive)
    const allButtons = document.querySelectorAll('button:not([type="reset"]):not([disabled])');
    for (let btn of allButtons) {
        if (!isVisible(btn)) continue;
        
        const text = (btn.textContent || '').toLowerCase().trim();
        for (let keyword of possibleTexts) {
            if (text.includes(keyword)) {
                return btn;
            }
        }
    }

    // Buscar el botón principal visible más cercano
    const buttons = Array.from(document.querySelectorAll('button')).filter(
        btn => isVisible(btn) && !btn.disabled && btn.type !== 'reset'
    );
    
    if (buttons.length > 0) {
        // Preferir botones con ciertas clases
        const primaryBtn = buttons.find(btn => 
            btn.className.includes('primary') || 
            btn.className.includes('submit') ||
            btn.className.includes('login')
        );
        if (primaryBtn) {
            return primaryBtn;
        }
        // Sino, usar el primero visible
        if (buttons.length > 0) {
            return buttons[0];
        }
    }
    return null;
}

// Detectar si estamos en la página de login de Keycloak
function isKeycloakLoginPage() {
    // Buscar formularios de login
    const loginForms = document.querySelectorAll('form[action*="login"], form#kc-form-login, form.login');
    if (loginForms.length > 0) {
        return true;
    }

    // Buscar por elementos típicos de Keycloak
    const keycloakElements = [
        document.querySelector('.kc-login-page'),
        document.querySelector('[class*="login-page"]'),
        document.querySelector('[id*="kc-form"]'),
        document.querySelector('[class*="kc-container"]')
    ];

    if (keycloakElements.some(el => !!el)) {
        return true;
    }

    // Buscar campos de login/password
    const hasUsernameField = !!document.querySelector('input[name="username"], input[name="login"], input[type="text"]');
    const hasPasswordField = !!document.querySelector('input[type="password"]');
    
    if (hasUsernameField && hasPasswordField) {
        return true;
    }

    // Verificar por URL
    const url = window.location.href;
    if (url.includes('auth.ingenieria.usac.edu.gt') || 
        url.includes('keycloak') || 
        url.includes('oauth') ||
        url.includes('realms')) {
        return true;
    }
    return false;
}

// Esperar a que el DOM esté listo y la página esté completamente cargada
function startAutoLogin() {
    if (isKeycloakLoginPage()) {
        // Esperar a que se cargue el formulario completamente
        setTimeout(() => {
            attemptAutoLogin();
        }, 1500);
    }
}

// Ejecutar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAutoLogin);
} else {
    startAutoLogin();
}

// También intentar después de que la página se cargue completamente
window.addEventListener('load', () => {
    if (!loginAttempted) {
        setTimeout(startAutoLogin, 1000);
    }
});

// Observar cambios en el DOM para detectar si aparecen nuevos formularios
const observer = new MutationObserver((mutations) => {
    if (loginAttempted) return;
    
    // Buscar si aparecieron nuevos campos de entrada
    for (let mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
            for (let node of mutation.addedNodes) {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    // Si se encontró un input de password, intentar login
                    if (node.querySelector && node.querySelector('input[type="password"]')) {
                        setTimeout(attemptAutoLogin, 500);
                        return;
                    }
                    // O si el nodo mismo es un password input
                    if (node.tagName === 'INPUT' && node.type === 'password') {
                        setTimeout(attemptAutoLogin, 500);
                        return;
                    }
                }
            }
        }
    }
});

// Configurar observer - estar atento a cambios en el body
try {
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: false
    });
} catch (e) {
    // Si no hay body disponible todavía, el autologin seguirá por DOMContentLoaded/load.
}
