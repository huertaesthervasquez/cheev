# 🌱 Huerta Escuela Esther Vásquez — Agenda web

## 👉 [**ABRIR LA AGENDA DE LA HUERTA**](https://huertaesthervasquez.github.io/cheev/)

📱 Funciona mejor desde el **celular**. Para entrar más rápido, ábrela y en el menú ⋮ del navegador elige **"Añadir a pantalla de inicio"**.

---

# Para quien cuida el código

La página (`index.html`) vive en **GitHub Pages** y se conecta, a través de Google Apps Script (`Code.gs`), con la hoja de cálculo, Google Calendar y Google Drive de la Corporación.

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página que ven las personas (pantalla completa, con Andrea) |
| `Code.gs` | El "cerebro" en Apps Script: guarda en la hoja, calendario, Drive y clima |
| `andrea.glb` | Modelo 3D de Andrea |
| `appsscript.json` | Permisos y zona horaria de Apps Script |

## Cómo se actualiza
- **Cambios de la pantalla:** subir de nuevo `index.html` en GitHub (Add file → Upload files). En 1–2 minutos se ve.
- **Cambios del "cerebro":** pegar `Code.gs` en Apps Script y luego Implementar → Administrar implementaciones → ✏️ → Nueva versión → Implementar.
