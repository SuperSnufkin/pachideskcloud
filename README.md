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

## Conectar Telegram paso a paso

Toma unos 10 minutos y se hace una sola vez. La misma guía aparece dentro de la app: **Ajustes → Conectar Telegram paso a paso**. Ahí pegas cada dato en el paso donde lo consigues.

No compartas con nadie el token del bot ni el `api_hash`: son como contraseñas.

**1. Crea tu bot**

1. En Telegram abre [@BotFather](https://t.me/BotFather) y toca **Iniciar**.
2. Envía `/newbot`.
3. Escribe un nombre, el que quieras.
4. Escribe un usuario que termine en `bot`. Apúntalo: lo usarás en el paso 3.
5. Copia el **token** que te responde.

**2. Consigue tus dos claves**

1. Entra a [my.telegram.org/apps](https://my.telegram.org/apps) y escribe tu número con el código de tu país (por ejemplo, +52).
2. El código llega **como mensaje dentro de Telegram**, no por SMS.
3. Si te pide crear una aplicación, pon un título y un nombre corto de 5 letras o más, sin espacios. Lo demás puede quedar vacío.
4. Copia `api_id` y `api_hash`.

**3. Crea el canal y agrega tu bot**

1. En Telegram toca el lápiz → **Nuevo canal** y ponle un nombre.
2. Elige **Canal privado**. No invites a nadie.
3. Abre el canal, toca su nombre → **Administradores** → **Añadir administrador**.
4. Con la lupa busca el **usuario** de tu bot y tócalo.
5. Deja activado publicar, editar y eliminar mensajes, y guarda.

**4. Copia el enlace del canal**

1. Dentro del canal, no en el chat del bot, escribe `hola`.
2. Toca ese mensaje → **Copiar enlace**. Debe empezar con `https://t.me/c/`.
3. Pégalo en la app y toca **Conectar**. Al terminar dice «Telegram conectado».

### Si algo falla

| Qué pasa | Qué hacer |
| --- | --- |
| No llega el código de my.telegram.org | Búscalo en Telegram, en el chat oficial llamado «Telegram». |
| Dice que hubo demasiados intentos | Espera varias horas y pídelo una sola vez. |
| No encuentras el bot al agregarlo | Búscalo por su usuario, el que termina en `bot`. Si no lo recuerdas, envía `/mybots` a @BotFather. |
| El bot no contesta | Es normal: solo guarda archivos. |
| Dice que el bot no puede usar el canal | Revisa que sea administrador, con los tres permisos del paso 3. |
| El enlace no empieza con `https://t.me/c/` | El canal es público o copiaste otro enlace. Usa un canal privado. |

No borres los archivos `.ycd` del canal ni fijes otros mensajes después de conectar: el mensaje fijado es el índice de tu bóveda.

Estado: la conexión del bot, y la subida, lectura y borrado de una prueba, ya funcionaron con Telegram real. La sincronización completa se ha probado solo con un canal simulado. Conserva una copia de tus archivos importantes.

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
