const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const envFilePath = path.join(root, ".env");

function loadDotEnv(filePath) {
    try {
        if (!fs.existsSync(filePath)) return;
        const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || line.startsWith("#")) continue;
            const eqIdx = line.indexOf("=");
            if (eqIdx === -1) continue;
            const key = line.slice(0, eqIdx).trim();
            if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
            if (Object.prototype.hasOwnProperty.call(process.env, key)) continue;
            let value = line.slice(eqIdx + 1).trim();
            if (
                (value.startsWith('"') && value.endsWith('"'))
                || (value.startsWith("'") && value.endsWith("'"))
            ) {
                value = value.slice(1, -1);
            }
            process.env[key] = value;
        }
    } catch (err) {
        console.warn("[Orbis] No se pudo leer .env:", err.message);
    }
}

loadDotEnv(envFilePath);

const host = process.env.ORBIS_HOST || "127.0.0.1";
const port = Number(process.env.PORT || process.env.ORBIS_PORT) || 5500;
const authFilePath = path.join(root, ".notebooklm-auth.json");
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const ALLOWED_ORIGINS = new Set([
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`
]);
const BLOCKED_TOP_LEVEL = new Set(["definitions", "node_modules"]);

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function isBlockedStaticPath(relPath) {
    const normalized = relPath.split(path.sep).join("/");
    const parts = normalized.split("/").filter(Boolean);
    if (parts.length === 0) return true;
    if (parts.some((part) => part.startsWith("."))) return true;
    if (BLOCKED_TOP_LEVEL.has(parts[0])) return true;
    const base = parts[parts.length - 1].toLowerCase();
    if (base.endsWith(".local.json") || base.startsWith("backup_")) return true;
    return false;
}

const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
    ".eot": "application/vnd.ms-fontobject",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg"
};

function loadNotebookAuth() {
    let fileAuth = {};
    try {
        if (fs.existsSync(authFilePath)) {
            const raw = fs.readFileSync(authFilePath, "utf8");
            fileAuth = JSON.parse(raw || "{}");
        }
    } catch (err) {
        console.warn("[NotebookLM] No se pudo leer .notebooklm-auth.json:", err.message);
    }

    const envProjectId = (process.env.NOTEBOOKLM_PROJECT_ID || "").trim();
    const envClientId = (process.env.NOTEBOOKLM_CLIENT_ID || "").trim();
    const envClientSecret = (process.env.NOTEBOOKLM_CLIENT_SECRET || "").trim();
    const hasEnvCreds = Boolean(envProjectId || envClientId || envClientSecret);

    return {
        ...fileAuth,
        projectId: envProjectId || (fileAuth.projectId || "").trim(),
        clientId: envClientId || (fileAuth.clientId || "").trim(),
        clientSecret: envClientSecret || (fileAuth.clientSecret || "").trim(),
        credentialsSource: hasEnvCreds ? "env" : (fileAuth.clientId ? "file" : "none")
    };
}

function saveNotebookAuth(data) {
    const clean = {
        accessToken: data.accessToken || "",
        refreshToken: data.refreshToken || "",
        expiryDate: data.expiryDate || 0
    };
    if (data.credentialsSource !== "env") {
        if (data.projectId) clean.projectId = data.projectId;
        if (data.clientId) clean.clientId = data.clientId;
        if (data.clientSecret) clean.clientSecret = data.clientSecret;
    }
    const payload = JSON.stringify(clean, null, 2);
    if (process.platform === "win32") {
        fs.writeFileSync(authFilePath, payload, "utf8");
    } else {
        fs.writeFileSync(authFilePath, payload, { encoding: "utf8", mode: 0o600 });
    }
}

function readRequestBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let totalBytes = 0;
        let aborted = false;
        req.on("data", chunk => {
            if (aborted) return;
            totalBytes += chunk.length;
            if (totalBytes > MAX_BODY_BYTES) {
                aborted = true;
                req.destroy();
                reject(new Error("El cuerpo de la solicitud excede el límite permitido."));
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => {
            if (!aborted) resolve(Buffer.concat(chunks).toString("utf8"));
        });
        req.on("error", reject);
    });
}

function httpsRequest(urlStr, { method = "GET", headers = {}, body = null } = {}) {
    return new Promise((resolve, reject) => {
        const u = new URL(urlStr);
        const options = {
            hostname: u.hostname,
            port: u.port || 443,
            path: u.pathname + u.search,
            method,
            headers
        };

        const req = https.request(options, (res) => {
            const chunks = [];
            res.on("data", chunk => chunks.push(chunk));
            res.on("end", () => {
                const raw = Buffer.concat(chunks).toString("utf8");
                let parsed = null;
                try {
                    parsed = raw ? JSON.parse(raw) : {};
                } catch (e) {
                    parsed = { raw };
                }
                resolve({ status: res.statusCode || 0, data: parsed, raw });
            });
        });

        req.on("error", reject);
        if (body !== null && body !== undefined) {
            req.write(body);
        }
        req.end();
    });
}

async function getValidNotebookAccessToken() {
    const auth = loadNotebookAuth();
    if (!auth.accessToken && !auth.refreshToken) {
        return null;
    }

    if (auth.accessToken && auth.expiryDate && Date.now() < auth.expiryDate - 60000) {
        return auth.accessToken;
    }

    if (!auth.refreshToken || !auth.clientId || !auth.clientSecret) {
        return null;
    }

    const params = new URLSearchParams({
        client_id: auth.clientId,
        client_secret: auth.clientSecret,
        refresh_token: auth.refreshToken,
        grant_type: "refresh_token"
    });

    const resp = await httpsRequest("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "Content-Length": Buffer.byteLength(params.toString())
        },
        body: params.toString()
    });

    if (resp.status < 200 || resp.status >= 300 || !resp.data.access_token) {
        throw new Error(resp.data?.error_description || resp.data?.error || `Error renovando token OAuth (${resp.status})`);
    }

    auth.accessToken = resp.data.access_token;
    auth.expiryDate = Date.now() + ((Number(resp.data.expires_in) || 3600) * 1000);
    if (resp.data.refresh_token) {
        auth.refreshToken = resp.data.refresh_token;
    }
    saveNotebookAuth(auth);
    return auth.accessToken;
}

async function notebookApiFetch(endpointPath, { method = "GET", bodyObj = null, accessToken, projectId } = {}) {
    const headers = {
        "Authorization": `Bearer ${accessToken}`,
        "x-goog-user-project": projectId,
        "Content-Type": "application/json"
    };
    const body = bodyObj ? JSON.stringify(bodyObj) : null;
    if (body) {
        headers["Content-Length"] = Buffer.byteLength(body);
    }

    const url = `https://notebook.googleapis.com/v1/${endpointPath.replace(/^\/+/, "")}`;
    const resp = await httpsRequest(url, { method, headers, body });

    if (resp.status < 200 || resp.status >= 300) {
        const msg = resp.data?.error?.message || resp.raw || `HTTP ${resp.status}`;
        throw new Error(`Gemini Notebook API (${resp.status}): ${msg}`);
    }

    return resp.data;
}

function canonicalNotebookKey(title) {
    return (title || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/^(?:lab\.?|laboratorio|practica|taller)\s+(?:de\s+)?/i, "laboratorio ")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

async function uploadToNotebookLM(targetTitleInput, sourceTitle, markdownContent) {
    const auth = loadNotebookAuth();
    if (!auth.projectId) {
        return { uploaded: false, reason: "missing_project_id" };
    }

    const accessToken = await getValidNotebookAccessToken();
    if (!accessToken) {
        return { uploaded: false, reason: "not_connected" };
    }

    const targetTitle = (targetTitleInput || "Curso General").trim();
    const targetKey = canonicalNotebookKey(targetTitle);

    let foundNotebook = null;
    let pageToken = "";
    do {
        const query = pageToken ? `notebooks?pageToken=${encodeURIComponent(pageToken)}` : "notebooks";
        const listRes = await notebookApiFetch(query, {
            method: "GET",
            accessToken,
            projectId: auth.projectId
        });

        const notebooks = Array.isArray(listRes.notebooks) ? listRes.notebooks : [];
        foundNotebook = notebooks.find(nb => {
            const existingTitle = nb.displayName || nb.display_name || nb.title || "";
            return canonicalNotebookKey(existingTitle) === targetKey;
        }) || null;
        pageToken = foundNotebook ? "" : (listRes.nextPageToken || "");
    } while (pageToken && !foundNotebook);

    if (!foundNotebook) {
        foundNotebook = await notebookApiFetch("notebooks", {
            method: "POST",
            bodyObj: { display_name: targetTitle },
            accessToken,
            projectId: auth.projectId
        });
    }

    const notebookName = foundNotebook.name;
    const sourceRes = await notebookApiFetch(`${notebookName}/sources`, {
        method: "POST",
        bodyObj: {
            display_name: sourceTitle,
            mime_type: "text/markdown",
            text_content: {
                content: markdownContent
            }
        },
        accessToken,
        projectId: auth.projectId
    });

    return {
        uploaded: true,
        notebookName,
        notebookTitle: foundNotebook.displayName || foundNotebook.display_name || targetTitle,
        sourceName: sourceRes.name || ""
    };
}

function sendJson(res, status, data) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_ORIGINS.has(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");

    if (req.method === "OPTIONS") {
        if (origin && !ALLOWED_ORIGINS.has(origin)) {
            res.writeHead(403);
            res.end();
            return;
        }
        res.writeHead(204);
        res.end();
        return;
    }

    const reqUrl = new URL(req.url === "/" ? "/index.html" : req.url, `http://localhost:${port}`);
    const urlPath = reqUrl.pathname;
    const redirectUri = (process.env.NOTEBOOKLM_REDIRECT_URI || "").trim() || `http://localhost:${port}/api/notebooklm/callback`;

    // Estado de conexión NotebookLM
    if (urlPath === "/api/notebooklm/status" && req.method === "GET") {
        const auth = loadNotebookAuth();
        const connected = Boolean(auth.refreshToken || (auth.accessToken && auth.expiryDate && auth.expiryDate > Date.now()));
        sendJson(res, 200, {
            configured: Boolean(auth.clientId && auth.clientSecret && auth.projectId),
            connected,
            credentialsSource: auth.credentialsSource
        });
        return;
    }

    // Configuración OAuth trasladada a .env
    if (urlPath === "/api/notebooklm/config" && req.method === "POST") {
        sendJson(res, 410, {
            success: false,
            error: "Configura NOTEBOOKLM_PROJECT_ID, NOTEBOOKLM_CLIENT_ID y NOTEBOOKLM_CLIENT_SECRET en .env."
        });
        return;
    }

    // Inicio del flujo OAuth con Google
    if (urlPath === "/api/notebooklm/auth" && req.method === "GET") {
        const auth = loadNotebookAuth();
        if (!auth.clientId || !auth.clientSecret || !auth.projectId) {
            res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("Falta configurar NOTEBOOKLM_PROJECT_ID, NOTEBOOKLM_CLIENT_ID y NOTEBOOKLM_CLIENT_SECRET en .env.");
            return;
        }

        const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
        authUrl.searchParams.set("client_id", auth.clientId);
        authUrl.searchParams.set("redirect_uri", redirectUri);
        authUrl.searchParams.set("response_type", "code");
        authUrl.searchParams.set("access_type", "offline");
        authUrl.searchParams.set("prompt", "consent");
        authUrl.searchParams.set("scope", "https://www.googleapis.com/auth/notebook https://www.googleapis.com/auth/cloud-platform");

        res.writeHead(302, { Location: authUrl.toString() });
        res.end();
        return;
    }

    // Callback OAuth de Google
    if (urlPath === "/api/notebooklm/callback" && req.method === "GET") {
        const code = reqUrl.searchParams.get("code");
        const errorParam = reqUrl.searchParams.get("error");

        if (errorParam || !code) {
            res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
            res.end(`<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;"><h3>Autorización cancelada</h3><p>${escapeHtml(errorParam || "No se recibió código de autorización.")}</p></body></html>`);
            return;
        }

        try {
            const auth = loadNotebookAuth();
            const params = new URLSearchParams({
                code,
                client_id: auth.clientId || "",
                client_secret: auth.clientSecret || "",
                redirect_uri: redirectUri,
                grant_type: "authorization_code"
            });

            const tokenResp = await httpsRequest("https://oauth2.googleapis.com/token", {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Content-Length": Buffer.byteLength(params.toString())
                },
                body: params.toString()
            });

            if (tokenResp.status < 200 || tokenResp.status >= 300 || !tokenResp.data.access_token) {
                throw new Error(tokenResp.data?.error_description || tokenResp.data?.error || "Error intercambiando el código OAuth");
            }

            auth.accessToken = tokenResp.data.access_token;
            auth.expiryDate = Date.now() + ((Number(tokenResp.data.expires_in) || 3600) * 1000);
            if (tokenResp.data.refresh_token) {
                auth.refreshToken = tokenResp.data.refresh_token;
            }
            saveNotebookAuth(auth);

            res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
            res.end(`<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;">
                <h3>Conectado a NotebookLM</h3>
                <p>Ya puedes cerrar esta pestaña.</p>
                <script>
                    try { window.opener && window.opener.postMessage({ type: "NOTEBOOKLM_AUTH_SUCCESS" }, window.location.origin); } catch (e) {}
                    setTimeout(() => window.close(), 600);
                </script>
            </body></html>`);
        } catch (err) {
            res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" });
            res.end(`<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;"><h3>Error conectando con Google</h3><p>${escapeHtml(err.message)}</p></body></html>`);
        }
        return;
    }

    // Desconexión de cuenta NotebookLM
    if (urlPath === "/api/notebooklm/disconnect" && req.method === "POST") {
        const auth = loadNotebookAuth();
        auth.accessToken = "";
        auth.refreshToken = "";
        auth.expiryDate = 0;
        saveNotebookAuth(auth);
        sendJson(res, 200, { success: true });
        return;
    }

    // Carga de apunte en NotebookLM
    if (urlPath === "/api/notebooklm/upload" && req.method === "POST") {
        try {
            const bodyStr = await readRequestBody(req);
            const body = JSON.parse(bodyStr || "{}");

            const safeBaseCourse = (body.course || "Curso General")
                .replace(/^(Lab\.?|Laboratorio|Pr[aá]ctica|Practica|Taller)\s+(?:de\s+)?/i, "")
                .replace(/[<>:"/\\|?*]+/g, "_")
                .trim() || "Curso General";
            const safeType = (body.type || "Clase Magistral")
                .replace(/[<>:"/\\|?*]+/g, "_")
                .trim() || "Clase Magistral";
            const safeTopic = (body.topic || `Sesión del ${new Date().toLocaleDateString("es-GT")}`)
                .replace(/[<>:"/\\|?*]+/g, "_")
                .trim() || "Sesión";

            const isLab = /\b(lab|laboratorio|pr[aá]ctica|practica|taller)\b/i.test(safeType);
            const targetNotebookTitle = (body.notebookTitle && !isLab)
                ? body.notebookTitle.trim()
                : (isLab ? `Laboratorio ${safeBaseCourse}` : safeBaseCourse);

            const datePrefix = new Date().toISOString().split("T")[0];
            const content = body.content || "";

            let notebooklm;
            try {
                notebooklm = await uploadToNotebookLM(
                    targetNotebookTitle,
                    `${datePrefix} - ${safeTopic}`,
                    content
                );
            } catch (nbErr) {
                console.warn("[API NotebookLM] Error subiendo fuente:", nbErr.message);
                sendJson(res, 502, {
                    success: false,
                    error: nbErr.message,
                    notebooklm: { uploaded: false, error: nbErr.message }
                });
                return;
            }

            if (!notebooklm.uploaded) {
                sendJson(res, 400, {
                    success: false,
                    error: "NotebookLM no está conectado. Conéctalo desde el menú API.",
                    notebooklm
                });
                return;
            }

            console.log(`[API NotebookLM] Fuente subida a "${notebooklm.notebookTitle}": ${notebooklm.sourceName}`);
            sendJson(res, 200, {
                success: true,
                notebooklm
            });
        } catch (err) {
            console.error("[API NotebookLM] Error procesando subida:", err);
            sendJson(res, 500, { success: false, error: err.message });
        }
        return;
    }

    // Proxy para Vertex AI Express Mode
    if (urlPath === "/api/ai/vertex" && req.method === "POST") {
        try {
            const bodyStr = await readRequestBody(req);
            const body = JSON.parse(bodyStr || "{}");
            const apiKey = (body.apiKey || "").trim();
            const contents = body.contents;

            if (!apiKey || !Array.isArray(contents) || contents.length === 0) {
                sendJson(res, 400, { error: { message: "Falta apiKey o contents." } });
                return;
            }

            const model = (body.model || "gemini-3.5-flash-lite").replace(/[^a-zA-Z0-9._-]/g, "");
            const payloadStr = JSON.stringify({ contents });
            const url = `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`;

            const resp = await httpsRequest(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey,
                    "Content-Length": Buffer.byteLength(payloadStr)
                },
                body: payloadStr
            });

            sendJson(res, resp.status || 502, resp.data || { error: { message: "Respuesta vacía de Vertex AI" } });
        } catch (err) {
            sendJson(res, 500, { error: { message: err.message } });
        }
        return;
    }

    let sanitizedUrl;
    try {
        sanitizedUrl = decodeURIComponent(urlPath).replace(/^\/+/, "");
    } catch {
        res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Bad request");
        return;
    }

    const filePath = path.resolve(root, sanitizedUrl);

    const relToRoot = path.relative(root, filePath);
    if (relToRoot.startsWith("..") || path.isAbsolute(relToRoot) || isBlockedStaticPath(relToRoot)) {
        res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Forbidden");
        return;
    }

    fs.stat(filePath, (statErr, stats) => {
        if (statErr || !stats.isFile()) {
            res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("Not found");
            return;
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = mimeTypes[ext] || "application/octet-stream";

        res.writeHead(200, {
            "Content-Type": contentType,
            "Cache-Control": "no-store"
        });

        fs.createReadStream(filePath).pipe(res);
    });
});

server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.error(`El puerto ${port} ya está en uso. Cierra la otra instancia o define PORT=<otro_puerto>.`);
    } else {
        console.error("Error al iniciar el servidor:", err);
    }
    process.exit(1);
});

server.listen(port, host, () => {
    console.log(`Orbis disponible en http://${host === "127.0.0.1" ? "localhost" : host}:${port}`);
});
