# Configuración de IA y NotebookLM

El uso de APIs externas es opcional. Todas las funciones principales de Orbis operan sin claves de API.

## Proveedores de IA compatibles

Configura una clave desde el botón **API** de la barra lateral:

- **Google AI Studio (Gemini):** claves con prefijo `AIza` y `AQ.`. Se intenta primero `generativelanguage.googleapis.com` con `gemini-3.5-flash-lite` y modelos vigentes sin requerir facturación.
- **Respaldo Vertex AI Express Mode:** para claves `AQ.` vinculadas a un proyecto con facturación, si AI Studio falla se intenta el proxy local `/api/ai/vertex`.
- **Groq:** claves con prefijo `gsk_`.
- **OpenRouter:** claves con prefijo `sk-or-`.

La clave se almacena únicamente en `localStorage` del navegador.

## Integración con NotebookLM

1. Crea credenciales OAuth 2.0 de aplicación web en Google Cloud.
2. Agrega como URI de redirección autorizada:
   ```text
   http://localhost:5500/api/notebooklm/callback
   ```
3. Abre **API → NotebookLM → Credenciales** en Orbis.
4. Ingresa `Project ID`, `Client ID` y `Client Secret`.
5. Guarda y selecciona **Conectar**.

Las credenciales locales se guardan en `.notebooklm-auth.json`, ignorado por Git y bloqueado por el servidor estático. En Unix se crea con permisos `0600`.
