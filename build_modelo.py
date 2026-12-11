"""Regenera Modelo.html a partir de andrea.glb (modelo 3D de Andrea).
Uso:  python3 build_modelo.py   (con los dos archivos en la misma carpeta)
"""
import base64, pathlib
aqui = pathlib.Path(__file__).resolve().parent
b64 = base64.b64encode((aqui / "andrea.glb").read_bytes()).decode()
(aqui / "Modelo.html").write_text('<script>window.MODELO_B64="' + b64 + '";</script>')
print("Listo: Modelo.html")
