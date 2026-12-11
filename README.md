# 🌱 Huerta Escuela Esther Vásquez — Agenda web

Copia de respaldo del código de la agenda de la huerta (Google Apps Script + hoja de cálculo).

## Archivos (todos en esta misma carpeta)
| Archivo | Para qué sirve |
|---|---|
| `Code.gs` | El "cerebro": guarda en la hoja, calendario, Drive y clima |
| `Index.html` | La pantalla que ven las personas |
| `Modelo.html` | El modelo 3D de Andrea (archivo grande, casi no cambia) |
| `appsscript.json` | Permisos y zona horaria |
| `andrea.glb` | Modelo 3D de Andrea |
| `logo.png` | Logo de la Corporación |
| `build_modelo.py` | (opcional) regenera `Modelo.html` desde `andrea.glb` |

## Cómo se actualiza la página
1. Cambia el archivo aquí en GitHub (o súbelo de nuevo con el mismo nombre).
2. Copia su contenido en Apps Script (Extensiones → Apps Script).
3. Implementar → Administrar implementaciones → ✏️ → Nueva versión → Implementar.

> GitHub solo guarda el código. La página funciona desde Apps Script.
