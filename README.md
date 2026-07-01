# Mi Garage — Revolt Advanced 0 / Revolt Advanced 2

Web estática (HTML/CSS/JS puro, sin frameworks ni build) para tener siempre a mano la ficha
técnica de tus dos bicicletas Giant Revolt Advanced (2026) y gestionar mantenimiento y accesorios.

## Qué incluye

- **Selector de bici** (arriba a la derecha): cambia entre Revolt Advanced 0 y Revolt Advanced 2.
- **Pestaña "Ficha técnica"**: imagen, precio, descripción y todas las specs (cuadro, horquilla,
  transmisión, frenos, ruedas, etc.) extraídas de giant-bicycles.com.ar. Cada valor es editable:
  hacé click sobre el texto (o el ícono ✎) y escribí el valor real si cambiaste algún componente.
  Las filas modificadas quedan marcadas con un punto naranja, y podés restaurarlas todas con el
  botón "Restaurar specs originales".
- **Pestaña "Mantenimiento"**: cargá el kilometraje actual de la bici y cada componente con
  fecha de instalación, km al instalarlo y vida útil estimada. La barra de desgaste se calcula
  sola (verde / amarillo / rojo "Reemplazar") según el odómetro.
- **Pestaña "Accesorios"**: registrá todo lo que le sumás a la bici (alforjas, luces, cómputo,
  etc.) con fecha y costo, y mirá el total invertido.

Todo se guarda en el `localStorage` del navegador, por bici, así que no perdés nada al recargar.
No requiere backend ni conexión a internet luego de cargar la página la primera vez.

## Estructura del proyecto

```
index.html     → estructura de la página
style.css      → estilos
app.js         → lógica (estado, render, persistencia)
data.js        → datos técnicos de fábrica de ambas bicis (editable a mano si Giant cambia algo)
img/
  revolt-advanced-0.webp
  revolt-advanced-2.webp
```

## Cómo desplegarlo en GitHub Pages

1. Creá un repositorio nuevo en GitHub (público), por ejemplo `mi-garage-bici`.
2. Subí **todos** los archivos de esta carpeta (manteniendo la subcarpeta `img/`) a la raíz del
   repositorio. Podés hacerlo por la web ("Add file → Upload files", arrastrando todo) o por git:

   ```bash
   cd bikeapp
   git init
   git add .
   git commit -m "Mi garage de bicis"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/mi-garage-bici.git
   git push -u origin main
   ```

3. En GitHub, andá a **Settings → Pages**.
4. En "Source" elegí **Deploy from a branch**, rama `main`, carpeta `/ (root)`. Guardar.
5. Esperá un par de minutos: GitHub te va a dar una URL del tipo
   `https://TU_USUARIO.github.io/mi-garage-bici/`. Esa es tu página, accesible desde cualquier
   dispositivo (aunque los datos cargados quedan guardados en el navegador de cada dispositivo
   por separado, no se sincronizan entre ellos).

## Personalizar / agregar más bicis

Para sumar otro modelo, agregá una nueva entrada en `data.js` siguiendo el mismo formato
(`id`, `nombre`, `precio`, `imagen`, `specs`, etc.), poné la imagen en `img/` y aparecerá
automáticamente en el selector de arriba.

## Notas

- Las imágenes (`img/*.webp`) son las que subiste; ya están optimizadas en formato WebP.
- Los datos técnicos de fábrica fueron extraídos el 30/06/2026 de las fichas oficiales de
  Giant Argentina (revolt-advanced-0-2026 y revolt-advanced-2-2026). Si Giant actualiza el
  catálogo, podés editar `data.js` a mano.
