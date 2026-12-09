# 🌱 Huerta Escuela Esther Vásquez — Agenda web

Web app (pensada para celular) para llevar el día a día de la huerta, conectada a una **hoja de cálculo de Google**,
a **Google Calendar** y a **Google Drive**. Funciona con Google Apps Script.

> ⚠️ Esta app **no se publica en GitHub Pages**: necesita Apps Script para hablar con la hoja, el calendario y Drive.
> GitHub guarda el código y su historial; Apps Script lo ejecuta.

## Qué incluye
- 🐱 **Andrea**, la gata mascota (modelo 3D), fija en pantalla. Tiene memoria: recuerda quién le dio de comer, a qué hora, cuándo llovió, la última siembra, riego, cosecha, etc. Solo pide comida cuando se acerca su hora.
- 📅 Agenda de la semana (lunes a domingo) y actividades en Google Calendar (todos pueden agregar/editar/borrar).
- ✍️ Registro rápido: siembra, cosecha, riego, abono, poda, plagas, visitantes, notas.
- 🌧️ Clima y alertas de lluvia para la huerta (Open-Meteo, cada 15 min) + enlace al radar del SIATA.
- 🧺 Reserva de comida de los gatos y donaciones.
- 👚 Ropero: vitrina de prendas con foto, precio y estado (Disponible / Reservada / Vendida).

## Estructura
```
huerta-esther-vasquez/
├── src/                  ← lo que va a Apps Script
│   ├── Code.gs           (backend: hoja, calendario, Drive, clima)
│   ├── Index.html        (interfaz)
│   ├── Modelo.html       (modelo 3D de Andrea en base64, ~3.3 MB)
│   └── appsscript.json   (permisos y zona horaria)
├── assets/
│   ├── andrea.glb            modelo liviano usado en la app
│   ├── andrea-original.glb   modelo original (4 M de triángulos)
│   └── logo.png
└── tools/build_modelo.py ← regenera Modelo.html desde assets/andrea.glb
```

## Instalar (sin programar)
1. Abre tu hoja de cálculo → **Extensiones → Apps Script**.
2. Crea/pega los 3 archivos de `src/` (`Code.gs`, `Index` y `Modelo`, estos dos como tipo HTML).
3. Ejecuta la función `setup` y acepta los permisos (crea pestañas, calendario y carpeta de fotos).
4. **Implementar → Nueva implementación → Aplicación web** → ejecutar como *Yo*, acceso *Cualquier persona*.
5. Genera un QR con el enlace y pégalo en la huerta.

## Instalar / actualizar con GitHub + clasp (opcional)
```bash
npm i -g @google/clasp && clasp login
clasp clone <ID_DEL_SCRIPT> --rootDir src     # una sola vez
# …edita los archivos de src/…
clasp push                                    # sube los cambios
clasp deploy                                  # nueva versión (el QR no cambia si usas la misma implementación)
```

## Configuración (pestaña `Config` de la hoja)
| Clave | Para qué |
|---|---|
| `lat`, `lon` | Ubicación exacta de la huerta (clima) |
| `hora_manana`, `hora_tarde` | Horas habituales de comida de los gatos |
| `kg_por_comida`, `dias_alerta` | Cálculo de reserva y aviso |
| `correos` | Correos que reciben alertas |
| `cuenta`, `titular` | Datos para donaciones |
| `whatsapp` | Botón "Preguntar" del ropero (ej. `573001234567`) |
| `calendario_id` | Se crea solo; pega uno propio si prefieres |

## Notas
- Cualquiera con el enlace puede registrar y editar. Los cambios del calendario y del ropero quedan en la pestaña `Historial`.
- No subas a GitHub datos privados (cuentas bancarias, correos). Van en la hoja, no en el código.
