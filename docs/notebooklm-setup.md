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

Cada usuario debe crear sus propias credenciales OAuth 2.0 en Google Cloud; no se deben compartir ni publicar en el repositorio.

1. Crea credenciales OAuth 2.0 de aplicación web en Google Cloud.
2. Agrega como URI de redirección autorizada:
   ```text
   http://localhost:5500/api/notebooklm/callback
   ```
3. Copia `.env.example` a `.env` en la raíz del proyecto y completa:
   ```text
   NOTEBOOKLM_PROJECT_ID=tu-proyecto-gcp
   NOTEBOOKLM_CLIENT_ID=tu-client-id.apps.googleusercontent.com
   NOTEBOOKLM_CLIENT_SECRET=tu-client-secret
   NOTEBOOKLM_REDIRECT_URI=http://localhost:5500/api/notebooklm/callback
   ```
4. Reinicia el servidor local (`npm start`).
5. Abre **API → NotebookLM** en Orbis y selecciona **Conectar**.

El archivo `.env` está ignorado por Git y bloqueado por el servidor estático. Los tokens de sesión (`accessToken` y `refreshToken`) se guardan en `.notebooklm-auth.json`, también ignorado por Git y con permisos `0600` en Unix.
