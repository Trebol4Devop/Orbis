# Atribución de audio local — Orbis

Los archivos MP3 en esta carpeta son grabaciones reales con licencia abierta, recortadas y normalizadas con `ffmpeg` (`loudnorm`) para el sistema de audio híbrido de Orbis (`app/core/sfx.js`):

1. **`voice.mp3`** (`0.56 s`, `-16 LUFS`, ladrido de perro/lobo)
   - **Fuente:** Wikimedia Commons — [File:Barking of a dog.ogg](https://commons.wikimedia.org/wiki/File:Barking_of_a_dog.ogg)
   - **Autor:** Amada44
   - **Licencia:** [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
   - **Modificaciones:** Recorte a un ladrido limpio (`0.04s–0.60s`), filtro paso-alto `90 Hz`, fundidos suaves y normalización a `-16 LUFS`.

2. **`affection.mp3`** (`2.5 s`, `-19 LUFS`, sonido afectivo/satisfecho de perro)
   - **Fuente:** Wikimedia Commons — [File:Dog.ogg](https://commons.wikimedia.org/wiki/File:Dog.ogg)
   - **Autor:** soerena
   - **Licencia:** Dominio público (`Public domain`)
   - **Modificaciones:** Recorte (`52.3s–54.8s`), filtro paso-alto `85 Hz`, fundidos suaves y normalización a `-19 LUFS`.

3. **`pant.mp3`** (`2.1 s`, `-19 LUFS`, resoplido/jadeo suave de perro)
   - **Fuente:** Wikimedia Commons — [File:Dog.ogg](https://commons.wikimedia.org/wiki/File:Dog.ogg)
   - **Autor:** soerena
   - **Licencia:** Dominio público (`Public domain`)
   - **Modificaciones:** Recorte (`48.8s–50.9s`), filtro paso-alto `120 Hz`, fundidos suaves y normalización a `-19 LUFS`.

El resto de perfiles temáticos (`fox`, `hollow`, `hyrule`, `dreamland`, `valley`, `slime`, `astro`, `crew`) y efectos de interfaz (`playFlip`, `playCorrect`, `playCombo`, `playWrong`, `playMunch`, `playLessonComplete`) utilizan síntesis musical limpia mediante Web Audio API.
