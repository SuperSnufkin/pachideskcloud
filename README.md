# PachiDeskCloud

Un escritorio privado que vive en el navegador. Los archivos se cifran en tu dispositivo y se guardan ahí o, si quieres, en un canal privado de Telegram. No hay servidor propio ni nada que pagar.

**Estado: primera versión, sin auditoría de seguridad. No guardes aquí la única copia de nada importante.**

Escrito en su mayor parte con ayuda de IA (Claude).

## Apps incluidas

- **Archivos y sistema:** Archivos, Terminal, Mis apps, Ajustes, Papelera, Buscador general (Ctrl+K).
- **Fotografía:** Fotos con álbumes y etiquetas, Revelador RAW, Editor de fotos, Hojas de contacto, Lote con marca de agua, Dibujo, Bitácora de rollos.
- **Oficina:** Calendario, Hojas de cálculo (CSV con fórmulas), PDF, Notas, Tareas, Calculadora, Código, Contraseñas.
- **Multimedia e internet:** Música, Videos, Grabadora, Navegador, Compartir.
- **Juegos:** Buscaminas, Viborita, Parejas.

### Funciones que conviene conocer

- **Compartir desde la galería:** solo con la app instalada desde Chrome en Android. Lo recibido se cifra al llegar, aunque la bóveda esté cerrada.
- **Entrar con huella:** necesita un navegador con la extensión PRF de WebAuthn. La contraseña sigue funcionando.
- **Compartir con un enlace:** el archivo va cifrado y directo entre los dos dispositivos (WebRTC). Tu escritorio debe seguir abierto. El servidor público de PeerJS (0.peerjs.com) solo pone en contacto a los dispositivos; en algunas redes sus servidores de paso retransmiten los datos, siempre cifrados. La otra persona puede conocer tu dirección IP. Algunas redes lo bloquean.
- **Videos:** los grandes o los que están en la nube se descifran por tramos mientras se ven.
- Los avisos del calendario solo llegan con el escritorio abierto.

- Escritorio inspirado en XFCE, con código y arte propios: panel, menú por categorías, cuatro áreas de trabajo, ventanas que se acomodan a los bordes, tema claro y oscuro. No está afiliado al proyecto XFCE.
- La Terminal tiene comandos al estilo Unix que trabajan sobre la bóveda. No es un Linux real: no instala paquetes ni ejecuta programas. Escribe `ayuda`.
- Atajos: Ctrl+Alt+T (terminal), Ctrl+Alt+flechas (áreas), Alt+F2 (menú).
- Eliminar: menú ⋮ de cada archivo, o Seleccionar para varios. Todo pasa primero por la Papelera.
- Comprime en ZIP y abre ZIP, TAR y GZ. No abre RAR, 7z ni ZIP con contraseña.
- Mis apps acepta un `.html` o un `.zip` con su `index.html`. Cada app solo recibe los archivos de su propia carpeta, y sus datos (`localStorage`) se guardan cifrados en ese dispositivo.

- El editor guarda siempre una copia JPEG, de hasta 40 megapíxeles y sin los datos EXIF. Con un RAW trabaja sobre la vista previa que trae dentro.
- El navegador solo puede mostrar sitios que permiten incrustarse; el resto se abre en una pestaña.

## Publicarlo en GitHub Pages

### Desde la computadora

1. Crea un repositorio público llamado `pachideskcloud`, con README.
2. Add file → Upload files. Arrastra todo el contenido de esta carpeta (no la carpeta) y pulsa Commit changes.
3. Settings → Pages → Deploy from a branch → rama `main`, carpeta `/docs` → Save.

### Desde el teléfono

1. Descomprime `PachiDeskCloud-telefono.zip`: trae los archivos sueltos, sin carpetas.
2. Crea el repositorio igual que arriba y sube todos los archivos a la raíz.
3. En Pages elige la rama `main` y la carpeta `/ (root)`.

En unos minutos estará en `https://TU-USUARIO.github.io/pachideskcloud/`. Para instalarlo en Android: Chrome → menú ⋮ → Agregar a la pantalla principal → Instalar.

Para actualizar, sube los archivos nuevos encima de los anteriores. Tu bóveda no se borra. La versión nueva aparece al abrir la página por segunda vez. Usa siempre la misma dirección: la bóveda local pertenece a esa dirección y a ese navegador.

Para probarlo en tu computadora: `cd docs && python3 -m http.server 8000` y abre `http://localhost:8000`.

## Conectar Telegram (experimental)

Probado contra un canal simulado, todavía no contra Telegram real. Empieza con archivos de prueba.

1. En Telegram, abre @BotFather, envía `/newbot` y copia el token.
2. En https://my.telegram.org/apps crea una app y copia `api_id` y `api_hash`.
3. Crea un canal **privado** y agrega el bot como administrador (publicar, editar y borrar mensajes).
4. En PachiDeskCloud: Ajustes → Conectar Telegram.

No fijes otros mensajes en ese canal ni borres los del bot: el mensaje fijado es el índice de la bóveda.

## Cómo protege tus datos

- Contraseña → Argon2id (64 MiB, 3 pasadas) → abre la llave maestra, que es aleatoria.
- Cada archivo usa su propia llave, derivada con HKDF, y se cifra con AES-256-GCM en bloques de 16 MiB. Cada bloque está atado a su archivo y posición.
- Los nombres, carpetas y fechas van en un índice también cifrado.
- La clave de recuperación (160 bits) abre la misma llave maestra.

Lo que **sí** puede ver quien tenga acceso al canal: cuántos bloques hay, su tamaño y cuándo se subieron. También puede intentar adivinar la contraseña sin límite de intentos, así que usa una larga.

Lo que no puede evitar: un dispositivo infectado, una extensión maliciosa del navegador o que alguien cambie el código publicado en tu repositorio. Activa la verificación en dos pasos en GitHub y en Telegram.

## Código

- `docs/`: la app lista para publicar. `src/` y `static/`: el código fuente.
- Compilar: `npm install && npm run build`.
- Probar: `npm run serve` y, en otra terminal, `python3 test/e2e.py` , `test/apps.py`, `test/zip.py`, `test/desk.py` y `test/new.py`. Necesita Playwright y archivos de muestra en `/tmp/raw` (`a.NEF`, `foto.jpg`, `tono.mp3`, `clip.webm`, `juego.html`).

Licencia GPL-3.0. Bibliotecas incluidas: mtcute, hash-wasm, qrcode-generator, PeerJS y CodeMirror (MIT); PDF.js (Apache 2.0); libraw-wasm (ISC), que contiene LibRaw (LGPL 2.1 / CDDL 1.0, código en https://github.com/LibRaw/LibRaw); OpenJPEG (BSD-2), decodificador JBIG2 y QCMS, distribuidos con PDF.js.
