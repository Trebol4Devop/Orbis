// Registro unificado de los 9 mundos interactivos de Orbis

export const COMPANION_THEMES = {
    voxel: {
        id: "voxel",
        name: "Pradera",
        companionName: "Lobo vóxel",
        treatName: "hueso",
        containerLabel: "Cofre de huesos",
        soundProfile: "wolf",
        renderer: "voxel",
        messages: {
            start: ["Listos para avanzar hoy.", "Un bloque a la vez.", "Vamos con buen ritmo."],
            done: ["Buen trabajo en esta sesión.", "Otro objetivo cumplido.", "Así se suma progreso."],
            correct: ["Muy bien hecho.", "Directo al blanco.", "Excelente avance."],
            errorEncourage: ["Sin prisa, intenta de nuevo.", "Vamos paso a paso.", "Aquí sigo contigo."],
            pet: ["Guau, gracias por el cariño.", "Me encanta eso.", "Eso se siente bien."],
            fetch: ["Allá voy.", "Lo tengo en la mira.", "Voy por el hueso."],
            eat: ["Crujiente y rico.", "Gracias por el hueso.", "Qué buen premio."]
        }
    },
    cherry: {
        id: "cherry",
        name: "Cerezo",
        companionName: "Zorro vóxel",
        treatName: "bayas dulces",
        containerLabel: "Barril de bayas",
        soundProfile: "fox",
        renderer: "voxel",
        messages: {
            start: ["Entre cerezos se piensa mejor.", "Un paso ligero a la vez.", "Aquí te acompaño."],
            done: ["Qué buena sesión.", "Meta lograda con calma.", "Así se avanza."],
            correct: ["Muy ágil.", "Perfecto, sigue así.", "Gran avance."],
            errorEncourage: ["Tranquilo, probemos otra vez.", "Paso a paso sale.", "Sin apuros."],
            pet: ["Qué suaves caricias.", "Me da sueño rico.", "Gracias por el mimo."],
            fetch: ["Saltando por las bayas.", "Ya las alcancé.", "Allá voy."],
            eat: ["Dulces y frescas.", "Mis bayas favoritas.", "Deliciosas."]
        }
    },
    hollow: {
        id: "hollow",
        name: "Abismo",
        companionName: "Caballerito",
        treatName: "orbe de luz",
        containerLabel: "Farol de cristal",
        soundProfile: "hollow",
        renderer: "canvas2d",
        messages: {
            start: ["En silencio también se vence.", "Enfoque firme.", "Adelante sin dudar."],
            done: ["Victoria silenciosa.", "Un reto menos.", "Camino despejado."],
            correct: ["Golpe preciso.", "Muy bien hecho.", "Dominio total."],
            errorEncourage: ["Descansa en el banco y vuelve.", "Cada intento fortalece.", "Seguimos juntos."],
            pet: ["La capa se siente cálida.", "Gracias, viajero.", "Un respiro tranquilo."],
            fetch: ["Voy por ese brillo.", "A por la luz.", "En camino."],
            eat: ["Energía restaurada.", "Luz cálida y pura.", "Listo para continuar."]
        }
    },
    hyrule: {
        id: "hyrule",
        name: "Santuario",
        companionName: "Espíritu hoja",
        treatName: "bellota dorada",
        containerLabel: "Tronco hueco",
        soundProfile: "hyrule",
        renderer: "canvas2d",
        messages: {
            start: ["Me encontraste, a estudiar.", "El viento está a favor.", "Aventura en marcha."],
            done: ["Santuario superado.", "Qué gran logro.", "Celebración del bosque."],
            correct: ["Sonido de éxito.", "Brillante avance.", "Muy bien."],
            errorEncourage: ["El bosque tiene paciencia.", "Intenta por otro camino.", "Tú puedes."],
            pet: ["Jeje, cosquillas en la hojita.", "Qué alegría verte.", "Me encanta."],
            fetch: ["Volando por la bellota.", "Allá voy girando.", "Ya casi la tengo."],
            eat: ["Crujiente del bosque.", "Qué rica bellota.", "Energía natural."]
        }
    },
    dreamland: {
        id: "dreamland",
        name: "Nube",
        companionName: "Puff rosado",
        treatName: "pastel de fresa",
        containerLabel: "Cesta de picnic",
        soundProfile: "dreamland",
        renderer: "canvas2d",
        messages: {
            start: ["Poyo, vamos a empezar.", "Día ligero y feliz.", "A brillar hoy."],
            done: ["Baile de victoria.", "Lo hiciste genial.", "Super estrella."],
            correct: ["Poyo, excelente.", "Dulce progreso.", "Así se hace."],
            errorEncourage: ["Flotamos e intentamos otra vez.", "Sin presión, tú puedes.", "Ánimo."],
            pet: ["Poyo, qué bonito.", "Me pongo súper feliz.", "Gracias."],
            fetch: ["Saltando por el pastel.", "Ya voy, ya voy.", "Qué rico huele."],
            eat: ["Mmm, fresa deliciosa.", "Pastel absorbido.", "Poyo, riquísimo."]
        }
    },
    valley: {
        id: "valley",
        name: "Valle",
        companionName: "Gallina de granja",
        treatName: "maíz dorado",
        containerLabel: "Cajón de envíos",
        soundProfile: "valley",
        renderer: "canvas2d",
        messages: {
            start: ["Cloc, buen día en la granja.", "A sembrar esfuerzo hoy.", "Con calma y ritmo."],
            done: ["Cosecha completada.", "Gran trabajo hoy.", "Otro lote listo."],
            correct: ["Cloc, perfecto.", "Excelente avance.", "Sigue cultivando."],
            errorEncourage: ["Mañana sale mejor, sigamos.", "Todo crece a su ritmo.", "Ánimo."],
            pet: ["Cloc feliz, gracias.", "Me encantan los mimos.", "Qué buen ánimo."],
            fetch: ["Corriendo por el maíz.", "Allá voy aleteando.", "Cloc, ya lo vi."],
            eat: ["Maíz dorado crujiente.", "Picoteo delicioso.", "Qué rico premio."]
        }
    },
    pokemon: {
        id: "pokemon",
        name: "Pokémon",
        companionName: "Pikachu",
        treatName: "Baya Aranja",
        containerLabel: "Poké Ball de bayas",
        soundProfile: "pokemon",
        renderer: "canvas2d",
        messages: {
            start: ["Pika-pi, listos para entrenar.", "Energía al 100 % hoy.", "Vamos por esa medalla."],
            done: ["Subiste de nivel.", "Gran sesión completada.", "Victoria eléctrica."],
            correct: ["Pika, golpe crítico.", "Súper eficaz.", "Imparable."],
            errorEncourage: ["Recargamos chispas y seguimos.", "Cada combate enseña.", "Tú puedes."],
            pet: ["Pika-pika, qué buen cariño.", "Me das chispas felices.", "Me encanta."],
            fetch: ["Ataque Rápido por la baya.", "Allá voy volando.", "Ya la tengo."],
            eat: ["Baya Aranja deliciosa.", "Energía restaurada.", "Pika, riquísima."]
        }
    },
    astro: {
        id: "astro",
        name: "Órbita",
        companionName: "Astro Bot",
        treatName: "batería",
        containerLabel: "Base de carga",
        soundProfile: "astro",
        renderer: "canvas2d",
        messages: {
            start: ["Sistemas en línea.", "Propulsores de enfoque listos.", "Misión iniciada."],
            done: ["Misión cumplida al 100 %.", "Batería emocional llena.", "Excelente órbita."],
            correct: ["Objetivo verificado.", "Señal óptima.", "Gran precisión."],
            errorEncourage: ["Recalculando ruta, vamos.", "Reintento limpio.", "Todo bajo control."],
            pet: ["Bip-bop, circuito feliz.", "Antena contenta.", "Gracias, comandante."],
            fetch: ["Activando propulsores.", "Batería detectada.", "En aproximación."],
            eat: ["Carga al máximo.", "Energía deliciosa.", "Bip-bop, recargado."]
        }
    },
    crew: {
        id: "crew",
        name: "Nave",
        companionName: "Tripulante",
        treatName: "donut",
        containerLabel: "Caja de suministros",
        soundProfile: "crew",
        renderer: "canvas2d",
        messages: {
            start: ["A completar tareas en la nave.", "Lista de misiones lista.", "Sin distracciones hoy."],
            done: ["Todas las tareas al día.", "Tripulación impecable.", "Misión completada."],
            correct: ["Tarea completada.", "Nada sospechoso, excelente.", "Buen avance."],
            errorEncourage: ["Revisemos el panel otra vez.", "Sin pánico, tú puedes.", "Seguimos."],
            pet: ["Mi hojita se mueve feliz.", "Gracias, compañero.", "Choca esos cinco."],
            fetch: ["Corriendo por el donut.", "Suministro detectado.", "Allá voy."],
            eat: ["Mejor que el café de la nave.", "Donut delicioso.", "Energía de tripulante."]
        }
    }
};

export const COMPANION_PALETTE_IDS = Object.keys(COMPANION_THEMES);

export function isCompanionPalette(paletteId) {
    return Object.prototype.hasOwnProperty.call(COMPANION_THEMES, paletteId);
}

export function getCompanionTheme(paletteId) {
    return COMPANION_THEMES[paletteId] || COMPANION_THEMES.voxel;
}
