const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const port = 5500;

// Ruta principal de la Bóveda de Obsidian en el sistema del usuario
const defaultVault = path.resolve(
    process.env.USERPROFILE || process.env.HOME || "C:/Users/emanu",
    "OneDrive",
    "Escritorio",
    "USAC",
    "Bóveda USAC"
);

// Asegurar que exista la carpeta raíz de la Bóveda al arrancar
try {
    if (!fs.existsSync(defaultVault)) {
        fs.mkdirSync(defaultVault, { recursive: true });
    }
} catch (err) {
    console.error("Error creando carpeta raíz de Bóveda:", err);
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
    ".webp": "image/webp"
};

function updateCourseIndexTable(courseFolderPath, courseName) {
    if (!fs.existsSync(courseFolderPath)) return;

    function collectNotes(dir, baseDir = dir) {
        let results = [];
        if (!fs.existsSync(dir)) return results;
        const list = fs.readdirSync(dir);
        list.forEach(file => {
            const fullPath = path.join(dir, file);
            const stat = fs.statSync(fullPath);
            if (stat && stat.isDirectory()) {
                results = results.concat(collectNotes(fullPath, baseDir));
            } else if (file.endsWith(".md") && !file.startsWith("_Índice") && !file.startsWith("Índice")) {
                const relPath = path.relative(baseDir, fullPath).replace(/\\/g, "/");
                try {
                    const content = fs.readFileSync(fullPath, "utf8");
                    let fecha = "";
                    const dateYaml = content.match(/^[ \t]*fecha:\s*["']?(\d{4}[-/]\d{1,2}[-/]\d{1,2})["']?/im);
                    if (dateYaml && dateYaml[1]) {
                        fecha = dateYaml[1].replace(/\//g, "-");
                    } else {
                        const dateYamlAny = content.match(/^[ \t]*fecha:\s*["']?([^\r\n"']+)["']?/im);
                        if (dateYamlAny && dateYamlAny[1] && /\d{4}/.test(dateYamlAny[1])) {
                            fecha = dateYamlAny[1].trim();
                        } else {
                            const dateBody = content.match(/(?:📅|🗓️)?\s*\*?\*?\bFecha:\s*\*?\*?\s*["']?(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i);
                            if (dateBody && dateBody[1]) {
                                fecha = dateBody[1].replace(/\//g, "-");
                            } else {
                                const dateFile = file.match(/(\d{4}[-/]\d{1,2}[-/]\d{1,2})/);
                                if (dateFile && dateFile[1]) {
                                    fecha = dateFile[1].replace(/\//g, "-");
                                } else {
                                    const dateBlock = content.slice(0, 800).match(/\b(\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/);
                                    if (dateBlock && dateBlock[1]) {
                                        fecha = dateBlock[1].replace(/\//g, "-");
                                    } else if (stat.birthtime && !isNaN(stat.birthtime) && stat.birthtime.getFullYear() >= 2020 && stat.birthtime.getTime() <= stat.mtime.getTime() + 60000) {
                                        fecha = stat.birthtime.toISOString().split("T")[0];
                                    } else {
                                        fecha = stat.mtime.toISOString().split("T")[0];
                                    }
                                }
                            }
                        }
                    }

                    let tipo = "";
                    const typeYaml = content.match(/^tipo:\s*"([^"]+)"/m) || content.match(/^tipo:\s*([^\r\n]+)/m);
                    if (typeYaml && typeYaml[1]) {
                        tipo = typeYaml[1].replace(/["']/g, "").trim();
                    } else if (relPath.toLowerCase().includes("laboratorio")) {
                        tipo = "Laboratorio";
                    } else {
                        tipo = "Clase Magistral";
                    }

                    let topic = "";
                    const headingMatch = content.match(/^#\s*[^—\n]+—\s*([^\r\n]+)/m) || content.match(/^#\s*([^\r\n]+)/m);
                    if (headingMatch && headingMatch[1]) {
                        topic = headingMatch[1].replace(/^[^\w\d—]+—\s*/, "").trim();
                    } else {
                        topic = file.replace(/^\d{4}-\d{2}-\d{2}\s*-\s*/, "").replace(/\.md$/i, "").trim();
                    }

                    const hasAI = !content.includes("*No se generaron apuntes para esta sesión.*") && content.includes("## Apuntes y Resumen (IA)");
                    const linkPath = relPath.replace(/\.md$/i, "");

                    results.push({
                        fecha,
                        tipo,
                        topic,
                        hasAI,
                        linkPath,
                        mtime: stat.mtime
                    });
                } catch (err) {}
            }
        });
        return results;
    }

    const notes = collectNotes(courseFolderPath);
    notes.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.mtime - a.mtime);

    const total = notes.length;
    const magistrales = notes.filter(n => n.tipo.toLowerCase().includes("magistral")).length;
    const laboratorios = notes.filter(n => n.tipo.toLowerCase().includes("laboratorio")).length;
    const lastLink = notes.length > 0 ? `[[${notes[0].linkPath}|${notes[0].topic} (${notes[0].fecha})]]` : "Ninguno";

    const nowStr = new Date().toISOString().split("T")[0];
    const nowTimeStr = new Date().toTimeString().split(" ")[0];

    const indexPath = path.join(courseFolderPath, `_Índice - ${courseName}.md`);
    let creadoStr = nowStr;
    if (fs.existsSync(indexPath)) {
        try {
            const existingIndex = fs.readFileSync(indexPath, "utf8");
            const matchCreado = existingIndex.match(/^[ \t]*creado:\s*["']?([^\r\n"']+)["']?/im);
            if (matchCreado && matchCreado[1]) {
                creadoStr = matchCreado[1].trim();
            }
        } catch (e) {}
    }

    const markdown = `---
curso: "${courseName}"
tags:
  - USAC
  - devschedule
  - indice_curso
creado: ${creadoStr}
actualizado: ${nowStr}T${nowTimeStr}
---

# Índice General de Apuntes: ${courseName}

> [!TIP] Organización y Control de Apuntes
> Este archivo es la **tabla de contenidos e índice dinámico** de la materia **${courseName}**, actualizado automáticamente en tiempo real por **DevSchedule AI**. Todas tus sesiones (clases magistrales y laboratorios) se organizan aquí para que puedas consultar su historial en orden y navegar con un solo clic desde tu Bóveda de Obsidian.

---

## Resumen Estadístico del Curso
- **Total de Sesiones Registradas:** **${total}**
- **Clases Magistrales:** ${magistrales}
- **Laboratorios / Prácticas:** ${laboratorios}
- **Última Sesión Registrada:** ${lastLink}

---

## Tabla General de Sesiones y Apuntes

| # | Fecha | Tipo de Sesión | Tema o Título de la Sesión | Resumen AI | Enlace al Apunte |
|---|---|---|---|---|---|
${notes.map((n, idx) => `| **${notes.length - idx}** | ${n.fecha} | \`#${n.tipo.replace(/\s+/g, "_")}\` | **${n.topic}** | ${n.hasAI ? "Sí" : "—"} | [[${n.linkPath}\\|Ver Apunte]] |`).join("\n")}

---

### Notas de Navegación
- Haz clic en cualquier enlace de la columna **Enlace al Apunte** (\`[[...]]\`) para abrir el documento completo.
- Cada vez que generes o guardes un nuevo apunte mediante **DevSchedule AI**, esta tabla se regenera y ordena automáticamente.
`;

    try {
        fs.writeFileSync(indexPath, markdown, "utf8");
        console.log(`[API Obsidian] Índice actualizado en: ${courseName}/_Índice - ${courseName}.md`);
    } catch (e) {
        console.error("[API Obsidian] Error escribiendo índice de curso:", e);
    }
}

const server = http.createServer((req, res) => {
    // Cabeceras CORS básicas
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
    }

    const rawUrl = req.url === "/" ? "/index.html" : req.url;
    const [urlPath] = rawUrl.split("?");

    // API: Verificar estado de la Bóveda local
    if (urlPath === "/api/obsidian/status" && req.method === "GET") {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({
            connected: true,
            vaultPath: defaultVault,
            exists: fs.existsSync(defaultVault)
        }));
        return;
    }

    // API: Guardar apunte en carpeta estructurada automáticamente y actualizar tabla de índice
    if (urlPath === "/api/obsidian/save" && req.method === "POST") {
        let bodyChunks = [];
        req.on("data", chunk => bodyChunks.push(chunk));
        req.on("end", () => {
            try {
                const bodyStr = Buffer.concat(bodyChunks).toString("utf8");
                const body = JSON.parse(bodyStr || "{}");

                const safeCourse = (body.course || "Curso General").replace(/^(Lab|Laboratorio|Práctica|Practica)\s+/i, "").replace(/[<>:"/\\|?*]+/g, "_").trim();
                const safeType = (body.type || "Clase Magistral").replace(/[<>:"/\\|?*]+/g, "_").trim();
                const safeTopic = (body.topic || `Sesión del ${new Date().toLocaleDateString("es-GT")}`).replace(/[<>:"/\\|?*]+/g, "_").trim();

                const targetDir = path.join(defaultVault, safeCourse, safeType);
                if (!fs.existsSync(targetDir)) {
                    fs.mkdirSync(targetDir, { recursive: true });
                }

                const datePrefix = new Date().toISOString().split("T")[0];
                const fileName = `${datePrefix} - ${safeTopic}.md`;
                const filePath = path.join(targetDir, fileName);

                fs.writeFileSync(filePath, body.content || "", "utf8");

                console.log(`[API Obsidian] Guardado exitoso: ${safeCourse}/${safeType}/${fileName}`);

                const courseDir = path.join(defaultVault, safeCourse);
                updateCourseIndexTable(courseDir, safeCourse);

                res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
                res.end(JSON.stringify({
                    success: true,
                    filePath: filePath,
                    relativePath: `${safeCourse}/${safeType}/${fileName}`
                }));
            } catch (err) {
                console.error("[API Obsidian] Error guardando archivo:", err);
                res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
                res.end(JSON.stringify({
                    success: false,
                    error: err.message
                }));
            }
        });
        return;
    }

    // API: Regenerar índices de todos los cursos
    if (urlPath === "/api/obsidian/regenerate-indexes" && (req.method === "GET" || req.method === "POST")) {
        try {
            let updatedCourses = [];
            if (fs.existsSync(defaultVault)) {
                const list = fs.readdirSync(defaultVault);
                list.forEach(item => {
                    const fullPath = path.join(defaultVault, item);
                    if (fs.statSync(fullPath).isDirectory() && !item.startsWith(".")) {
                        updateCourseIndexTable(fullPath, item);
                        updatedCourses.push(item);
                    }
                });
            }
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
            res.end(JSON.stringify({ success: true, courses: updatedCourses }));
        } catch (err) {
            res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
            res.end(JSON.stringify({ success: false, error: err.message }));
        }
        return;
    }

    // API: Proxy para conectar con Jira REST API de forma segura y sin problemas de CORS/dominios
    if (urlPath === "/api/jira/fetch" && req.method === "POST") {
        let bodyChunks = [];
        req.on("data", chunk => bodyChunks.push(chunk));
        req.on("end", () => {
            try {
                const bodyStr = Buffer.concat(bodyChunks).toString("utf8");
                const body = JSON.parse(bodyStr || "{}");
                let { domain, email, token } = body;
                domain = (domain || "").replace(/^https?:\/\//i, "").split("/")[0].trim();
                email = (email || "").trim();
                token = (token || "").trim();

                if (!domain || !email || !token) {
                    res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
                    res.end(JSON.stringify({ success: false, error: "Dominio, email y token de Atlassian son requeridos." }));
                    return;
                }

                const authHeader = "Basic " + Buffer.from(`${email}:${token}`).toString("base64");
                const endpoints = ["/rest/api/3/search/jql", "/rest/api/3/search", "/rest/api/2/search"];

                function tryFetchJira(index) {
                    if (index >= endpoints.length) {
                        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
                        res.end(JSON.stringify({ success: false, error: "Ninguno de los endpoints de búsqueda de Jira respondió correctamente. Verifica tus permisos en Jira." }));
                        return;
                    }
                    const endpoint = endpoints[index];
                    const payload = JSON.stringify({
                        jql: "assignee=currentUser() AND statusCategory != Done",
                        fields: ["summary", "duedate", "status"]
                    });

                    const options = {
                        hostname: domain,
                        port: 443,
                        path: endpoint,
                        method: "POST",
                        headers: {
                            "Authorization": authHeader,
                            "Accept": "application/json",
                            "Content-Type": "application/json",
                            "Content-Length": Buffer.byteLength(payload)
                        }
                    };

                    const reqJira = https.request(options, (resJira) => {
                        let dataChunks = [];
                        resJira.on("data", d => dataChunks.push(d));
                        resJira.on("end", () => {
                            const rawResp = Buffer.concat(dataChunks).toString("utf8");
                            if (resJira.statusCode >= 200 && resJira.statusCode < 300) {
                                try {
                                    const jsonResp = JSON.parse(rawResp);
                                    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
                                    res.end(JSON.stringify({ success: true, data: jsonResp }));
                                } catch (e) {
                                    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
                                    res.end(JSON.stringify({ success: false, error: "Error al interpretar respuesta de Jira como JSON: " + rawResp.substring(0, 150) }));
                                }
                            } else if (resJira.statusCode === 404 || resJira.statusCode === 405 || (resJira.statusCode === 400 && endpoint === "/rest/api/3/search/jql")) {
                                tryFetchJira(index + 1);
                            } else {
                                let errMsg = `Error HTTP ${resJira.statusCode} (${resJira.statusMessage || ""})`;
                                try {
                                    const errJson = JSON.parse(rawResp);
                                    if (errJson.errorMessages && errJson.errorMessages.length > 0) {
                                        errMsg += ": " + errJson.errorMessages.join(", ");
                                    } else if (errJson.message) {
                                        errMsg += ": " + errJson.message;
                                    }
                                } catch (e) {
                                    if (rawResp && rawResp.length < 200) errMsg += ": " + rawResp.replace(/<[^>]+>/g, "").trim();
                                }
                                if (resJira.statusCode === 401) {
                                    errMsg = "Error HTTP 401: Credenciales o Token de Atlassian inválidos. Verifica tu email y token.";
                                } else if (resJira.statusCode === 403) {
                                    errMsg = "Error HTTP 403: Acceso denegado o permisos insuficientes en Jira.";
                                }
                                res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
                                res.end(JSON.stringify({ success: false, error: errMsg }));
                            }
                        });
                    });

                    reqJira.on("error", (err) => {
                        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
                        res.end(JSON.stringify({ success: false, error: "Error de red (" + err.code + "): " + err.message + ". Verifica que el dominio sea correcto y sin https:// o rutas extras." }));
                    });

                    reqJira.write(payload);
                    reqJira.end();
                }

                tryFetchJira(0);
            } catch (err) {
                res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
                res.end(JSON.stringify({ success: false, error: err.message }));
            }
        });
        return;
    }

    const sanitizedUrl = decodeURIComponent(urlPath).replace(/^\/+/, "");
    const filePath = path.resolve(root, sanitizedUrl);

    if (!filePath.startsWith(root)) {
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
            "Cache-Control": "no-cache"
        });

        fs.createReadStream(filePath).pipe(res);
    });
});

server.listen(port, () => {
    console.log(`DevSchedule disponible en http://localhost:${port}`);
    console.log(`Bóveda de Obsidian conectada en: ${defaultVault}`);
    try {
        if (fs.existsSync(defaultVault)) {
            const list = fs.readdirSync(defaultVault);
            list.forEach(item => {
                const fullPath = path.join(defaultVault, item);
                if (fs.statSync(fullPath).isDirectory() && !item.startsWith(".")) {
                    updateCourseIndexTable(fullPath, item);
                }
            });
        }
    } catch(e) {}
});
