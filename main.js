// 1. IMPORTACIÓN DE DATOS
// Carga el array 'canciones' desde el archivo de datos (canciones.js).
// import { canciones } from './canciones.js';  // QUITADO

// --- Tonos y transposición ---
const notas = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
let tonoBase = 0;

// DECLARACIÓN CORREGIDA
let cancionActual = null; 

// --- Variables de estado de navegación ---
let vinoDesdeRepertorio = false; // Nuevo: rastrea de dónde vino el usuario
let posicionListado = 0;

// --- Elementos DOM ---
const lista = document.getElementById("listaCanciones");
const buscador = document.getElementById("buscador");
const btnBuscar = document.getElementById("btnBuscar");
const sugerencias = document.getElementById("sugerencias");
const buscadorListado = document.getElementById("buscadorListado");
const categorias = document.querySelectorAll("#categorias button"); // Selecciona todos los botones
const pantallaCategorias = document.getElementById("pantallaCategorias");
const pantallaListado = document.getElementById("pantallaListado");
const tituloListado = document.getElementById("tituloListado");
const pantallaLetra = document.getElementById("pantallaLetra");

// ¡NUEVOS ELEMENTOS DEL REPERTORIO!
const btnRepertorio = document.getElementById("btnRepertorio");
const pantallaRepertorio = document.getElementById("pantallaRepertorio");
const listaRepertorio = document.getElementById("listaRepertorio");
const btnVolverListado = document.getElementById("btnVolverListado");
const contadorRepertorio = document.getElementById("contadorRepertorio");
const btnNuevaCarpeta = document.getElementById("btnNuevaCarpeta");
const btnVolverCarpetas = document.getElementById("btnVolverCarpetas");
const tituloCarpetaRepertorio = document.getElementById("tituloCarpetaRepertorio");
const dialogoGuardarRepertorio = document.getElementById("dialogoGuardarRepertorio");
const cancionDialogoRepertorio = document.getElementById("cancionDialogoRepertorio");
const selectCarpetaDestino = document.getElementById("selectCarpetaDestino");
const btnNuevaCarpetaDialogo = document.getElementById("btnNuevaCarpetaDialogo");
const btnCancelarDialogoRepertorio = document.getElementById("btnCancelarDialogoRepertorio");
const btnConfirmarDialogoRepertorio = document.getElementById("btnConfirmarDialogoRepertorio");

const tituloCancion = document.getElementById("tituloCancion");
const songContainer = document.getElementById("song-container");
const pantallaOffline = document.getElementById("pantallaOffline");
const btnReintentar = document.getElementById("btnReintentar");

// Controles de estilo
const selectTamanio = document.getElementById("selectTamanio");
const selectFuente = document.getElementById("selectFuente");
const selectColor = document.getElementById("selectColor");
const toggleNegrita = document.getElementById("toggleNegrita");
const btnTuerca = document.getElementById("btnTuerca");
const controlesEstilo = document.getElementById("controles-estilo");
const btnAnadirRepertorioMenu = document.getElementById("btnAnadirRepertorioMenu");
const btnBuscarWeb = document.getElementById("btnBuscarWeb");
const toastCompartir = document.getElementById("toastCompartir");

// Acceso a las canciones desde window
const canciones = window.canciones;

const marcaVistaInternaCorario = "__corarioVistaInterna";

function registrarVistaInterna() {
    if (history.state?.[marcaVistaInternaCorario]) return;
    history.pushState({
        ...(history.state || {}),
        [marcaVistaInternaCorario]: true
    }, "", location.href);
}


// =========================================================
// == LÓGICA DEL REPERTORIO ==
// =========================================================

const claveRepertorio = "repertorioCoros";
const claveCarpetasRepertorio = "repertorioCarpetas";

function leerDatosRepertorio(clave) {
    const valor = localStorage.getItem(clave);
    if (valor === null) return null;
    try {
        return JSON.parse(valor);
    } catch (error) {
        console.error(`No se pudo leer ${clave} desde localStorage.`, error);
        return null;
    }
}

function generarIdCarpeta() {
    return `carpeta-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const repertorioGuardado = leerDatosRepertorio(claveRepertorio);
let repertorio = Array.isArray(repertorioGuardado)
    ? [...new Set(repertorioGuardado.filter(id => typeof id === "string" && id.trim()))]
    : [];
const carpetasGuardadas = leerDatosRepertorio(claveCarpetasRepertorio);
let carpetasRepertorio = Array.isArray(carpetasGuardadas)
    ? carpetasGuardadas
        .filter(carpeta => carpeta && typeof carpeta.nombre === "string" && Array.isArray(carpeta.canciones))
        .map(carpeta => ({
            id: typeof carpeta.id === "string" && carpeta.id ? carpeta.id : generarIdCarpeta(),
            nombre: carpeta.nombre.trim(),
            canciones: [...new Set(carpeta.canciones.filter(id => typeof id === "string" && id.trim()))]
        }))
        .filter(carpeta => carpeta.nombre)
    : [];
let carpetaActivaId = null;
let cancionPendienteRepertorio = null;

function guardarRepertorio() {
    localStorage.setItem(claveRepertorio, JSON.stringify(repertorio));
    localStorage.setItem(claveCarpetasRepertorio, JSON.stringify(carpetasRepertorio));
    actualizarContadorRepertorio();
}

function actualizarContadorRepertorio() {
    contadorRepertorio.textContent = ` (${repertorio.length} Coros)`;
}

function crearRegistroCarpeta(nombre, id = generarIdCarpeta()) {
    return { id, nombre, canciones: [] };
}

function crearCarpetaRepertorio(nombre) {
    const nombreLimpio = String(nombre || "").trim();
    if (!nombreLimpio) {
        alert("Escribe un nombre para la carpeta.");
        return null;
    }
    if (carpetasRepertorio.some(carpeta => normalizarTexto(carpeta.nombre) === normalizarTexto(nombreLimpio))) {
        alert("Ya existe una carpeta con ese nombre.");
        return null;
    }

    const carpeta = crearRegistroCarpeta(nombreLimpio);
    carpetasRepertorio.push(carpeta);
    guardarRepertorio();
    return carpeta;
}

function crearCarpetaGeneral() {
    let carpeta = carpetasRepertorio.find(item => normalizarTexto(item.nombre) === "general");
    if (!carpeta) {
        carpeta = crearRegistroCarpeta("General", "general");
        carpetasRepertorio.push(carpeta);
    }
    return carpeta;
}

function migrarRepertorioACarpetas() {
    let cambiado = false;
    if (carpetasRepertorio.length === 0) {
        carpetasRepertorio.push(crearRegistroCarpeta("General", "general"));
        cambiado = true;
    }

    const idsAsignados = new Set();
    carpetasRepertorio.forEach(carpeta => {
        carpeta.canciones.forEach(id => {
            idsAsignados.add(id);
            if (!repertorio.includes(id)) {
                repertorio.push(id);
                cambiado = true;
            }
        });
    });

    const sinCarpeta = repertorio.filter(id => !idsAsignados.has(id));
    if (sinCarpeta.length) {
        const general = crearCarpetaGeneral();
        sinCarpeta.forEach(id => {
            if (!general.canciones.includes(id)) general.canciones.push(id);
        });
        cambiado = true;
    }

    if (cambiado || localStorage.getItem(claveCarpetasRepertorio) === null) {
        guardarRepertorio();
    }
}

function anadirAlRepertorio(idCancion, idCarpeta) {
    const carpeta = carpetasRepertorio.find(item => item.id === idCarpeta);
    if (!carpeta) {
        alert("Selecciona una carpeta válida.");
        return false;
    }
    if (carpeta.canciones.includes(idCancion)) {
        alert(`“${cancionActual?.titulo || idCancion}” ya está en “${carpeta.nombre}”.`);
        return false;
    }

    carpeta.canciones.push(idCancion);
    if (!repertorio.includes(idCancion)) repertorio.push(idCancion);
    guardarRepertorio();
    alert(`“${cancionActual?.titulo || idCancion}” se guardó en “${carpeta.nombre}”.`);
    return true;
}

function eliminarDeCarpeta(idCancion, idCarpeta) {
    const carpeta = carpetasRepertorio.find(item => item.id === idCarpeta);
    if (!carpeta) return;
    carpeta.canciones = carpeta.canciones.filter(id => id !== idCancion);
    if (!carpetasRepertorio.some(item => item.canciones.includes(idCancion))) {
        repertorio = repertorio.filter(id => id !== idCancion);
    }
    guardarRepertorio();
    renderizarRepertorio();
}

function eliminarCarpetaRepertorio(idCarpeta) {
    const carpeta = carpetasRepertorio.find(item => item.id === idCarpeta);
    if (!carpeta || !confirm(`¿Eliminar la carpeta “${carpeta.nombre}”? Sus canciones se conservarán en otra carpeta.`)) return;

    const restantes = carpetasRepertorio.filter(item => item.id !== idCarpeta);
    let destino = restantes.find(item => normalizarTexto(item.nombre) === "general") || restantes[0];
    if (!destino) {
        destino = crearRegistroCarpeta("General", "general");
        restantes.push(destino);
    }
    carpeta.canciones.forEach(id => {
        if (!destino.canciones.includes(id)) destino.canciones.push(id);
        if (!repertorio.includes(id)) repertorio.push(id);
    });
    carpetasRepertorio = restantes;
    if (carpetaActivaId === idCarpeta) carpetaActivaId = null;
    guardarRepertorio();
    renderizarRepertorio();
}

function renderizarRepertorio() {
    registrarVistaInterna();
    listaRepertorio.replaceChildren();

    categorias.forEach(b => b.classList.remove("activo"));
    if (btnRepertorio) btnRepertorio.classList.add("activo");

    const carpetaActiva = carpetasRepertorio.find(item => item.id === carpetaActivaId);
    if (carpetaActivaId && !carpetaActiva) carpetaActivaId = null;
    const dentroDeCarpeta = Boolean(carpetaActiva);
    btnVolverCarpetas.hidden = !dentroDeCarpeta;
    btnNuevaCarpeta.hidden = dentroDeCarpeta;
    tituloCarpetaRepertorio.hidden = !dentroDeCarpeta;

    if (dentroDeCarpeta) {
        tituloCarpetaRepertorio.textContent = carpetaActiva.nombre;
        if (carpetaActiva.canciones.length === 0) {
            const vacio = document.createElement("li");
            vacio.className = "lista-vacia";
            vacio.textContent = "Esta carpeta todavía no tiene canciones.";
            listaRepertorio.appendChild(vacio);
        }

        carpetaActiva.canciones.forEach(idCancion => {
            const cancion = canciones.find(item => String(item.id || item.titulo) === idCancion);
            const li = document.createElement("li");
            li.className = "cancion-repertorio-item";

            const abrir = document.createElement("button");
            abrir.type = "button";
            abrir.className = "cancion-repertorio-abrir";
            const titulo = document.createElement("span");
            titulo.className = "cancion-repertorio-titulo";
            titulo.textContent = cancion ? cancion.titulo : "Coro no disponible";
            const tonalidad = document.createElement("span");
            tonalidad.className = "cancion-repertorio-tonalidad";
            const coincidenciaTono = cancion && (cancion.titulo.match(/\(([A-G][#b]?m?)\)\s*$/i) || cancion.letra.match(/\[([A-G][#b]?m?(?:\d+)?)\]/i));
            tonalidad.textContent = `Tonalidad: ${coincidenciaTono ? coincidenciaTono[1] : "—"}`;
            abrir.append(titulo, tonalidad);
            abrir.disabled = !cancion;
            abrir.onclick = () => {
                if (cancion) mostrarCancion(cancion, true);
            };

            const quitar = document.createElement("button");
            quitar.type = "button";
            quitar.className = "btn-eliminar-repertorio";
            quitar.textContent = "🗑️";
            quitar.title = "Quitar de esta carpeta";
            quitar.setAttribute("aria-label", `Quitar ${titulo.textContent} de ${carpetaActiva.nombre}`);
            quitar.onclick = () => eliminarDeCarpeta(idCancion, carpetaActiva.id);

            li.append(abrir, quitar);
            listaRepertorio.appendChild(li);
        });
    } else {
        if (carpetasRepertorio.length === 0) {
            const vacio = document.createElement("li");
            vacio.className = "lista-vacia";
            vacio.textContent = "No hay carpetas. Crea una para organizar tu repertorio.";
            listaRepertorio.appendChild(vacio);
        }

        carpetasRepertorio.forEach(carpeta => {
            const li = document.createElement("li");
            li.className = "carpeta-repertorio-item";

            const abrir = document.createElement("button");
            abrir.type = "button";
            abrir.className = "carpeta-repertorio-abrir";
            const icono = document.createElement("span");
            icono.className = "carpeta-repertorio-icono";
            icono.setAttribute("aria-hidden", "true");
            icono.textContent = "▰";
            const nombre = document.createElement("span");
            nombre.className = "carpeta-repertorio-nombre";
            nombre.textContent = carpeta.nombre;
            const contador = document.createElement("span");
            contador.className = "carpeta-repertorio-contador";
            contador.textContent = `${carpeta.canciones.length} ${carpeta.canciones.length === 1 ? "canción" : "canciones"}`;
            abrir.append(icono, nombre, contador);
            abrir.onclick = () => {
                carpetaActivaId = carpeta.id;
                renderizarRepertorio();
            };

            const acciones = document.createElement("div");
            acciones.className = "carpeta-repertorio-acciones";
            const renombrar = document.createElement("button");
            renombrar.type = "button";
            renombrar.textContent = "Renombrar";
            renombrar.onclick = () => {
                const nombreNuevo = prompt("Nuevo nombre para la carpeta:", carpeta.nombre);
                if (nombreNuevo === null) return;
                const limpio = nombreNuevo.trim();
                if (!limpio) {
                    alert("El nombre de la carpeta no puede estar vacío.");
                    return;
                }
                if (carpetasRepertorio.some(item => item.id !== carpeta.id && normalizarTexto(item.nombre) === normalizarTexto(limpio))) {
                    alert("Ya existe una carpeta con ese nombre.");
                    return;
                }
                carpeta.nombre = limpio;
                guardarRepertorio();
                renderizarRepertorio();
            };
            const eliminar = document.createElement("button");
            eliminar.type = "button";
            eliminar.textContent = "Eliminar";
            eliminar.onclick = () => eliminarCarpetaRepertorio(carpeta.id);
            acciones.append(renombrar, eliminar);

            li.append(abrir, acciones);
            listaRepertorio.appendChild(li);
        });
    }

    pantallaListado.style.display = "none";
    pantallaLetra.style.display = "none";
    pantallaRepertorio.style.display = "block";
}


// =========================================================
// == FUNCIONES DE DISPLAY ==
// =========================================================

// --- Renderizar listado de canciones (MODIFICADA para añadir botón Repertorio) ---
// =========================================================
// == FUNCIONES PRINCIPALES ==
// =========================================================

function normalizarTexto(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

migrarRepertorioACarpetas();

function actualizarOpcionesCarpetas(idSeleccionada) {
    selectCarpetaDestino.replaceChildren();
    carpetasRepertorio.forEach(carpeta => {
        const opcion = document.createElement("option");
        opcion.value = carpeta.id;
        opcion.textContent = carpeta.nombre;
        selectCarpetaDestino.appendChild(opcion);
    });
    if (idSeleccionada && carpetasRepertorio.some(carpeta => carpeta.id === idSeleccionada)) {
        selectCarpetaDestino.value = idSeleccionada;
    }
}

function abrirDialogoGuardarRepertorio(idCancion) {
    const cancion = canciones.find(item => String(item.id || item.titulo) === idCancion);
    if (!cancion) {
        console.error(`No se encontró la canción ${idCancion} para guardarla en el repertorio.`);
        alert("No se pudo encontrar esta canción.");
        return;
    }
    cancionPendienteRepertorio = idCancion;
    cancionDialogoRepertorio.textContent = cancion.titulo;
    actualizarOpcionesCarpetas();
    if (typeof dialogoGuardarRepertorio.showModal === "function") {
        dialogoGuardarRepertorio.showModal();
    } else {
        dialogoGuardarRepertorio.setAttribute("open", "");
    }
}

function cerrarDialogoGuardarRepertorio() {
    if (typeof dialogoGuardarRepertorio.close === "function" && dialogoGuardarRepertorio.open) {
        dialogoGuardarRepertorio.close();
    } else {
        dialogoGuardarRepertorio.removeAttribute("open");
    }
    cancionPendienteRepertorio = null;
}

btnNuevaCarpeta.onclick = () => {
    const nombre = prompt("Nombre de la nueva carpeta:");
    if (nombre === null) return;
    const carpeta = crearCarpetaRepertorio(nombre);
    if (carpeta) renderizarRepertorio();
};

btnVolverCarpetas.onclick = () => {
    carpetaActivaId = null;
    renderizarRepertorio();
};

btnNuevaCarpetaDialogo.onclick = () => {
    const nombre = prompt("Nombre de la nueva carpeta:");
    if (nombre === null) return;
    const carpeta = crearCarpetaRepertorio(nombre);
    if (carpeta) actualizarOpcionesCarpetas(carpeta.id);
};

btnCancelarDialogoRepertorio.onclick = cerrarDialogoGuardarRepertorio;

btnConfirmarDialogoRepertorio.onclick = () => {
    if (!cancionPendienteRepertorio) return;
    if (anadirAlRepertorio(cancionPendienteRepertorio, selectCarpetaDestino.value)) {
        cerrarDialogoGuardarRepertorio();
    }
};

function mostrarListado(filtro = "", titulo = "Listado de canciones") {
    registrarVistaInterna();
    tituloListado.textContent = titulo;
    filtroCategoriaListado = buscador.value.trim() ? "" : filtro;
    buscadorListado.value = "";
    renderizarResultadosListado();

    pantallaCategorias.style.display = "none";
    pantallaListado.style.display = "block";
    pantallaLetra.style.display = "none";
    pantallaRepertorio.style.display = "none";
    controlesEstilo.classList.remove("mostrar");

    if (btnRepertorio) btnRepertorio.classList.remove('activo');
}

let filtroCategoriaListado = "";

function renderizarResultadosListado() {
    lista.innerHTML = "";
    const consultaPrincipal = normalizarTexto(buscador.value);
    const consultaListado = normalizarTexto(buscadorListado.value);

    if (!filtroCategoriaListado && !consultaPrincipal && !consultaListado) {
        lista.innerHTML = `
            <li class="lista-vacia">
                <i class="fa-solid fa-music"></i>
                <span>Selecciona una categoría para ver los coros</span>
            </li>`;
    } else {
        const resultados = canciones
            .filter(c => {
                const titulo = normalizarTexto(c.titulo);
                const coincideBusquedaPrincipal = consultaPrincipal
                    ? titulo.includes(consultaPrincipal)
                    : !filtroCategoriaListado || c.categoria === filtroCategoriaListado;
                const coincideBusquedaListado = !consultaListado || titulo.includes(consultaListado);
                return coincideBusquedaPrincipal && coincideBusquedaListado;
            })
            .sort((a, b) => a.titulo.localeCompare(b.titulo, "es", { sensitivity: "base" }));

        if (resultados.length === 0) {
            const mensaje = document.createElement("li");
            mensaje.className = "lista-vacia";
            mensaje.textContent = `No se encontraron canciones para "${buscadorListado.value.trim() || buscador.value.trim()}".`;
            lista.appendChild(mensaje);
        }

        resultados.forEach(c => {
            const idCancion = c.id || c.titulo;
            const li = document.createElement("li");
            const tituloSpan = document.createElement("span");
            tituloSpan.textContent = c.titulo;

            li.onclick = () => mostrarCancion(c, false);

            li.appendChild(tituloSpan);
            lista.appendChild(li);
            });
    }
}

        buscadorListado.addEventListener("input", renderizarResultadosListado);

function mostrarCancion(cancion, desdeRepertorio) {
    cancionActual = cancion;
    vinoDesdeRepertorio = desdeRepertorio;
    if (!desdeRepertorio) posicionListado = window.scrollY;
    registrarVistaInterna();
    tonoBase = 0;
    tituloCancion.textContent = cancion.titulo;
    renderizarLetra();

    const headerAzul = document.querySelector('header');
    if (headerAzul) headerAzul.style.display = "none";

    pantallaListado.style.display = "none";
    pantallaRepertorio.style.display = "none";
    pantallaLetra.style.display = "block";
}

function renderizarLetra() {
    const textoCompleto = cancionActual.letra.trim();
    songContainer.innerHTML = "";
    const estrofas = textoCompleto.split(/\n\s*\n/);

    estrofas.forEach(estrofa => {
        const divEstrofa = document.createElement("div");
        divEstrofa.className = "estrofa";
        const lineas = estrofa.split("\n");

        lineas.forEach(linea => {
            const divLinea = document.createElement("div");
            divLinea.className = "linea";
            divLinea.style.position = "relative";

            const matchIntro = linea.match(/^(.*?):\s*(.+)$/);
            if (matchIntro) {
                const titulo = matchIntro[1];
                const acordesStr = matchIntro[2];
                const texto = document.createElement("span");
                texto.textContent = titulo + ": ";
                const divChords = document.createElement("span");

                acordesStr.split(/\s+/).forEach(acorde => {
                    const span = document.createElement("span");
                    span.textContent = transponer(acorde, tonoBase) + " ";
                    divChords.appendChild(span);
                });

                divLinea.appendChild(texto);
                divLinea.appendChild(divChords);
            } else {
                let pos = 0;
                let buffer = "";
                let chords = [];

                for (let i = 0; i < linea.length; i++) {
                    if (linea[i] === "[") {
                        let j = i + 1;
                        let chord = "";
                        while (linea[j] && linea[j] !== "]") {
                            chord += linea[j];
                            j++;
                        }
                        let chordIndex = pos;
                        // Si hay espacio ANTES del [ → retroceder para ir en el espacio
                        if (i > 0 && linea[i-1] === ' ') {
                            chordIndex = pos - 1;
                        }
                        chords.push({ chord: transponer(chord, tonoBase), index: chordIndex });
                        i = j;
                    } else {
                        buffer += linea[i];
                        pos++;
                    }
                }

                const divChords = document.createElement("div");
                divChords.className = "chords";
                divChords.style.position = "absolute";
                divChords.style.top = "0";
                divChords.style.left = "0";
                divChords.style.width = "100%";

                const songFont = getComputedStyle(songContainer);
                const measureContext = document.createElement("canvas").getContext("2d");
                if (measureContext) {
                    measureContext.font = `${songFont.fontWeight} ${songFont.fontSize} ${songFont.fontFamily}`;
                }

                chords.forEach(c => {
                    const span = document.createElement("span");
                    span.textContent = c.chord;
                    span.style.position = "absolute";
                    const prefix = buffer.slice(0, Math.max(0, c.index));
                    const left = measureContext ? measureContext.measureText(prefix).width : c.index;
                    span.style.left = `${left}px`;
                    divChords.appendChild(span);
                });

                const divLetras = document.createElement("div");
                divLetras.className = "letras";
                divLetras.textContent = buffer;
                divLetras.style.paddingTop = "20px";

                divLinea.appendChild(divChords);
                divLinea.appendChild(divLetras);
            }
            divEstrofa.appendChild(divLinea);
        });
        songContainer.appendChild(divEstrofa);
    });
}

function transponer(chord, steps) {
    const match = chord.match(/^([A-G][b#]?)(.*)$/);
    if (!match) return chord;
    let [, nota, resto] = match;
    const bemolesMap = { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#' };
    let notaNormalizada = bemolesMap[nota] || nota;
    if (notaNormalizada === 'B#') notaNormalizada = 'C';
    if (notaNormalizada === 'E#') notaNormalizada = 'F';

    let i = notas.indexOf(notaNormalizada);
    if (i === -1) return chord;
    let nueva = notas[(i + steps + 12) % 12];
    return nueva + resto;
}

// =========================================================
// == EVENTOS ==
// =========================================================

document.getElementById("subir").onclick = () => {
    if (cancionActual) { tonoBase++; renderizarLetra(); }
};

document.getElementById("bajar").onclick = () => {
    if (cancionActual) { tonoBase--; renderizarLetra(); }
};

document.getElementById("btnVolver").onclick = () => {
    const headerAzul = document.querySelector('header');
    if (headerAzul) headerAzul.style.display = "block";

    if (vinoDesdeRepertorio) {
        renderizarRepertorio();
    } else {
        pantallaLetra.style.display = "none";
        pantallaListado.style.display = "block";
        pantallaRepertorio.style.display = "none";
        requestAnimationFrame(() => window.scrollTo(0, posicionListado));
    }
};

window.addEventListener('popstate', () => {
    const hayVistaInternaAbierta =
        pantallaListado.style.display === 'block' ||
        pantallaRepertorio.style.display === 'block' ||
        pantallaLetra.style.display === 'block';
    if (!hayVistaInternaAbierta) return;

    const headerAzul = document.querySelector('header');
    if (headerAzul) headerAzul.style.display = 'block';
    controlesEstilo.classList.remove("mostrar");
    pantallaLetra.style.display = 'none';
    pantallaListado.style.display = 'none';
    pantallaRepertorio.style.display = 'none';
    pantallaCategorias.style.display = 'block';
    categorias.forEach(b => b.classList.remove('activo'));
    buscador.value = '';
    window.scrollTo(0, 0);
});

document.getElementById("btnImprimir").onclick = () => window.print();

function obtenerTonalidadActual() {
    const tonalidadEnTitulo = String(cancionActual?.titulo || "").match(/\(([A-G][#b]?m?)\)/i);
    if (tonalidadEnTitulo) return transponer(tonalidadEnTitulo[1], tonoBase);

    const acordeVisible = songContainer.querySelector(".chords span")?.textContent.trim();
    if (acordeVisible) return acordeVisible;

    const acordeOriginal = String(cancionActual?.letra || "").match(/\[([A-G][#b]?(?:m|maj|min|dim|aug)?\d*)\]/i);
    return acordeOriginal ? transponer(acordeOriginal[1], tonoBase) : "No indicada";
}

let temporizadorToastCompartir;

function mostrarAvisoCompartir(mensaje) {
    window.clearTimeout(temporizadorToastCompartir);
    toastCompartir.textContent = mensaje;
    toastCompartir.classList.add("is-visible");
    temporizadorToastCompartir = window.setTimeout(() => {
        toastCompartir.classList.remove("is-visible");
    }, 3000);
}

function esDispositivoMovilOTablet() {
    const userAgent = navigator.userAgent || "";
    return /Android|iPhone|iPad|iPod|Mobile|Tablet|Windows Phone/i.test(userAgent)
        || (/Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1);
}

function envolverTextoCanvas(contexto, texto, anchoMaximo) {
    const palabras = texto.split(/\s+/);
    const lineas = [];
    let linea = "";
    palabras.forEach(palabra => {
        const prueba = linea ? `${linea} ${palabra}` : palabra;
        if (linea && contexto.measureText(prueba).width > anchoMaximo) {
            lineas.push(linea);
            linea = palabra;
        } else {
            linea = prueba;
        }
    });
    if (linea) lineas.push(linea);
    return lineas;
}

function generarCanvasCancion() {
    const padding = 28;
    const escalaBase = 2.5;
    const rectContenedor = songContainer.getBoundingClientRect();
    const anchoContenido = Math.max(songContainer.scrollWidth, songContainer.clientWidth, 320);
    const altoContenido = Math.max(songContainer.scrollHeight, songContainer.clientHeight);
    const anchoLogico = anchoContenido + padding * 2;
    const canvas = document.createElement("canvas");
    const contextoMedida = canvas.getContext("2d");
    if (!contextoMedida) throw new Error("No se pudo crear el contexto de dibujo.");

    const titulo = String(cancionActual.titulo || tituloCancion.textContent || "Canto").trim();
    const estiloTitulo = getComputedStyle(tituloCancion);
    const tamanoTitulo = Math.max(parseFloat(estiloTitulo.fontSize) || 16, 22);
    const fuenteTitulo = `${estiloTitulo.fontWeight} ${tamanoTitulo}px ${estiloTitulo.fontFamily}`;
    contextoMedida.font = fuenteTitulo;
    const lineasTitulo = envolverTextoCanvas(contextoMedida, titulo, anchoContenido);
    const altoTitulo = Math.max(lineasTitulo.length, 1) * (tamanoTitulo * 1.3);
    const yTonalidad = padding + altoTitulo + 8;
    const yContenido = yTonalidad + 30;

    let desplazamientoAcumulado = 0;
    let limiteInferiorAnterior = 0;
    const filasCancion = Array.from(songContainer.querySelectorAll(".linea")).map(linea => {
        const rectLinea = linea.getBoundingClientRect();
        const yOriginal = rectLinea.top - rectContenedor.top + songContainer.scrollTop;
        let yFila = yOriginal + desplazamientoAcumulado;
        if (limiteInferiorAnterior && yFila < limiteInferiorAnterior + 4) {
            yFila = limiteInferiorAnterior + 4;
            desplazamientoAcumulado = yFila - yOriginal;
        }

        const letra = linea.querySelector(".letras");
        const acordes = Array.from(linea.querySelectorAll(".chords span")).map(elemento => ({
            elemento,
            rect: elemento.getBoundingClientRect(),
            estilo: getComputedStyle(elemento)
        }));
        const textos = Array.from(linea.querySelectorAll("span, .letras"))
            .filter(elemento => (elemento.classList.contains("letras") || !elemento.querySelector("span")) && elemento.textContent.length)
            .map(elemento => ({
                elemento,
                rect: elemento.getBoundingClientRect(),
                estilo: getComputedStyle(elemento)
            }));

        let yLetra = null;
        let yAcordes = null;
        let limiteInferiorFila = yFila;
        if (letra && acordes.length) {
            const rectLetra = letra.getBoundingClientRect();
            const estiloLetra = getComputedStyle(letra);
            const paddingSuperiorLetra = parseFloat(estiloLetra.paddingTop) || 0;
            const altoAcorde = Math.max(...acordes.map(acorde => (parseFloat(acorde.estilo.fontSize) || 16) * 1.2));
            const desfaseAcorde = Math.min(...acordes.map(acorde => acorde.rect.top - rectLinea.top));
            const yLetraOriginal = yFila + rectLetra.top - rectLinea.top + paddingSuperiorLetra;
            yAcordes = yFila + desfaseAcorde;
            yLetra = Math.max(yLetraOriginal, yAcordes + altoAcorde + 5);
            const estiloAcordeLetra = getComputedStyle(letra);
            const altoLetra = parseFloat(estiloAcordeLetra.lineHeight) || (parseFloat(estiloAcordeLetra.fontSize) || 16) * 1.25;
            limiteInferiorFila = Math.max(yAcordes + altoAcorde, yLetra + altoLetra);
        } else {
            textos.forEach(texto => {
                const paddingLetra = texto.elemento.classList.contains("letras")
                    ? parseFloat(texto.estilo.paddingTop) || 0
                    : 0;
                const yTexto = yFila + texto.rect.top - rectLinea.top + paddingLetra;
                const altoTexto = parseFloat(texto.estilo.lineHeight) || (parseFloat(texto.estilo.fontSize) || 16) * 1.25;
                limiteInferiorFila = Math.max(limiteInferiorFila, yTexto + altoTexto);
            });
        }

        limiteInferiorAnterior = limiteInferiorFila;
        return { linea, rectLinea, yFila, yLetra, yAcordes, acordes, textos, limiteInferiorFila };
    });

    const altoDibujado = filasCancion.length
        ? Math.max(altoContenido, ...filasCancion.map(fila => fila.limiteInferiorFila))
        : altoContenido;
    const altoLogico = yContenido + altoDibujado + padding;
    const escala = Math.min(
        escalaBase,
        16000 / Math.max(anchoLogico, altoLogico),
        Math.sqrt(40000000 / (anchoLogico * altoLogico))
    );

    canvas.width = Math.ceil(anchoLogico * escala);
    canvas.height = Math.ceil(altoLogico * escala);
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("No se pudo preparar la imagen de la canción.");
    contexto.scale(escala, escala);
    contexto.textBaseline = "top";

    contexto.fillStyle = "#EEF6FF";
    contexto.fillRect(0, 0, anchoLogico, altoLogico);
    contexto.fillStyle = "#FFFFFF";
    if (typeof contexto.roundRect === "function") {
        contexto.beginPath();
        contexto.roundRect(10, 10, anchoLogico - 20, altoLogico - 20, 16);
        contexto.fill();
    } else {
        contexto.fillRect(10, 10, anchoLogico - 20, altoLogico - 20);
    }

    contexto.font = fuenteTitulo;
    contexto.fillStyle = estiloTitulo.color;
    lineasTitulo.forEach((linea, index) => {
        contexto.fillText(linea, padding, padding + index * tamanoTitulo * 1.3);
    });

    contexto.font = "600 16px system-ui, sans-serif";
    contexto.fillStyle = "#126FC2";
    contexto.fillText(`Tonalidad: ${obtenerTonalidadActual()}`, padding, yTonalidad);

    const dibujarTexto = ({ elemento, rect, estilo }, y) => {
        contexto.font = `${estilo.fontStyle} ${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
        contexto.fillStyle = estilo.color;
        const x = padding + rect.left - rectContenedor.left + songContainer.scrollLeft;
        contexto.fillText(elemento.textContent, x, yContenido + y);
    };

    filasCancion.forEach(fila => {
        if (fila.yLetra !== null) {
            fila.acordes.forEach(acorde => {
                const yAcorde = fila.yAcordes + acorde.rect.top - fila.rectLinea.top;
                dibujarTexto(acorde, yAcorde);
            });
            dibujarTexto({
                elemento: fila.linea.querySelector(".letras"),
                rect: fila.linea.querySelector(".letras").getBoundingClientRect(),
                estilo: getComputedStyle(fila.linea.querySelector(".letras"))
            }, fila.yLetra);
            return;
        }

        fila.textos.forEach(texto => {
            const paddingLetra = texto.elemento.classList.contains("letras")
                ? parseFloat(texto.estilo.paddingTop) || 0
                : 0;
            const y = fila.yFila + texto.rect.top - fila.rectLinea.top + paddingLetra;
            dibujarTexto(texto, y);
        });
    });

    return canvas;
}

function crearBlobPNG(canvas) {
    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error("El navegador no pudo codificar la imagen PNG."));
        }, "image/png");
    });
}

function descargarImagenCancion(blob) {
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "corario-cancion.png";
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    mostrarAvisoCompartir("Imagen PNG descargada: corario-cancion.png");
}

async function compartirCancionActual() {
    if (!cancionActual) return;

    try {
        const canvas = generarCanvasCancion();
        const blob = await crearBlobPNG(canvas);

        if (esDispositivoMovilOTablet()
            && typeof File === "function"
            && typeof navigator.share === "function"
            && typeof navigator.canShare === "function") {
            const archivo = new File([blob], "corario-cancion.png", { type: "image/png" });
            try {
                if (navigator.canShare({ files: [archivo] })) {
                    await navigator.share({
                        title: String(cancionActual.titulo || tituloCancion.textContent || "Canto"),
                        files: [archivo]
                    });
                    return;
                }
            } catch (error) {
                if (error.name === "AbortError") return;
                console.error("No se pudo compartir el archivo PNG.", error);
            }
        }

        descargarImagenCancion(blob);
    } catch (error) {
        console.error("No se pudo generar o descargar el PNG de la canción.", error);
        mostrarAvisoCompartir("No se pudo generar la imagen de la canción.");
    }
}

document.getElementById("btnCompartir").addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    if (controlesEstilo.classList.contains("mostrar")) controlesEstilo.classList.remove("mostrar");
    void compartirCancionActual();
});

function ejecutarBusqueda() {
    sugerencias.classList.remove("visible");
    sugerencias.replaceChildren();
    categorias.forEach(b => b.classList.remove('activo'));
    const termino = buscador.value.trim();
    mostrarListado(termino, termino ? `Búsqueda: ${termino}` : 'Listado de canciones');
}

btnBuscar.onclick = ejecutarBusqueda;

buscador.addEventListener("input", () => {
    const consulta = normalizarTexto(buscador.value);
    sugerencias.replaceChildren();

    if (!consulta) {
        sugerencias.classList.remove("visible");
        return;
    }

    const resultados = canciones
        .filter(c => normalizarTexto(c.titulo).includes(consulta))
        .sort((a, b) => a.titulo.localeCompare(b.titulo, "es", { sensitivity: "base" }))
        .slice(0, 8);

    resultados.forEach(cancion => {
        const opcion = document.createElement("li");
        opcion.setAttribute("role", "option");

        const titulo = document.createElement("span");
        titulo.className = "titulo-sug";
        titulo.textContent = cancion.titulo;

        const categoria = document.createElement("span");
        categoria.className = "categoria-sug";
        categoria.textContent = cancion.categoria;

        opcion.append(titulo, categoria);
        opcion.addEventListener("click", () => {
            buscador.value = cancion.titulo;
            ejecutarBusqueda();
        });
        sugerencias.appendChild(opcion);
    });

    sugerencias.classList.toggle("visible", resultados.length > 0);
});

buscador.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        ejecutarBusqueda();
    } else if (event.key === "Escape") {
        sugerencias.classList.remove("visible");
    }
});

document.addEventListener("click", event => {
    if (!event.target.closest("#buscador-container")) {
        sugerencias.classList.remove("visible");
    }
});

categorias.forEach(btn => {
    if (btn.hasAttribute('data-cat')) {
        btn.onclick = () => {
            const categoriaFiltro = btn.dataset.cat;
            categorias.forEach(b => b.classList.remove('activo'));
            btn.classList.add('activo');
            buscador.value = "";
            const titulo = btn.textContent + "";
            mostrarListado(categoriaFiltro, titulo);
        };
    }
});

if (btnRepertorio) {
    btnRepertorio.onclick = () => {
        categorias.forEach(b => b.classList.remove('activo'));
        btnRepertorio.classList.add('activo');

        // CAMBIO DE PANTALLA: Mostramos repertorio, ocultamos lo demás
        pantallaRepertorio.style.display = "block";
        pantallaListado.style.display = "none";
        pantallaCategorias.style.display = "none";
        pantallaLetra.style.display = "none";
        renderizarRepertorio();
    };
}

if (btnVolverListado) {
    btnVolverListado.onclick = () => {
        if (history.state?.[marcaVistaInternaCorario]) history.back();
        pantallaRepertorio.style.display = "none";
        pantallaListado.style.display = "none";
        pantallaLetra.style.display = "none";
        pantallaCategorias.style.display = "block";
        categorias.forEach(b => b.classList.remove('activo'));
        buscador.value = "";
    };
}

const btnVolverCategorias = document.getElementById("btnVolverCategorias");
if (btnVolverCategorias) {
    btnVolverCategorias.onclick = () => {
        if (history.state?.[marcaVistaInternaCorario]) history.back();
        pantallaRepertorio.style.display = "none";
        pantallaListado.style.display = "none";
        pantallaLetra.style.display = "none";
        pantallaCategorias.style.display = "block";
        categorias.forEach(b => b.classList.remove('activo'));
        buscador.value = "";
    };
}

function aplicarEstilos(guardar = true) {
    songContainer.style.fontSize = selectTamanio.value;
    songContainer.style.fontFamily = selectFuente.value;
    songContainer.style.setProperty("--song-font-family", selectFuente.value);
    songContainer.style.color = selectColor.value;
    songContainer.style.fontWeight = toggleNegrita.checked ? "700" : "400";
    controlesEstilo.classList.remove("mostrar");

    if (cancionActual) renderizarLetra();

    if (guardar) {
        localStorage.setItem("preferenciasEstiloCorario", JSON.stringify({
            tamanio: selectTamanio.value,
            fuente: selectFuente.value,
            color: selectColor.value,
            negrita: toggleNegrita.checked
        }));
    }
}

selectTamanio.onchange = aplicarEstilos;
selectFuente.onchange = aplicarEstilos;
selectColor.onchange = aplicarEstilos;
toggleNegrita.onchange = aplicarEstilos;

// ================== INICIALIZAR Y PWA ==================
document.addEventListener("DOMContentLoaded", () => {
    canciones.forEach(c => { if (!c.id) c.id = c.titulo; });
    pantallaLetra.style.display = "none";
    if (pantallaRepertorio) pantallaRepertorio.style.display = "none";
    if (pantallaListado) pantallaListado.style.display = "none";
    if (pantallaCategorias) pantallaCategorias.style.display = "block";
    actualizarContadorRepertorio();

    let preferenciasEstilo = {};
    try {
        preferenciasEstilo = JSON.parse(localStorage.getItem("preferenciasEstiloCorario") || "{}");
    } catch {
        localStorage.removeItem("preferenciasEstiloCorario");
    }
    if ([...selectTamanio.options].some(option => option.value === preferenciasEstilo.tamanio)) {
        selectTamanio.value = preferenciasEstilo.tamanio;
    }
    if ([...selectFuente.options].some(option => option.value === preferenciasEstilo.fuente)) {
        selectFuente.value = preferenciasEstilo.fuente;
    }
    if ([...selectColor.options].some(option => option.value === preferenciasEstilo.color)) {
        selectColor.value = preferenciasEstilo.color;
    }
    toggleNegrita.checked = preferenciasEstilo.negrita ?? true;
    aplicarEstilos(false);

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js');
        });
    }
});

function ocultarTodasLasPantallas() {
    if (pantallaCategorias) pantallaCategorias.style.display = 'none';
    if (pantallaListado) pantallaListado.style.display = 'none';
    if (pantallaRepertorio) pantallaRepertorio.style.display = 'none';
    if (pantallaLetra) pantallaLetra.style.display = 'none';
    if (pantallaOffline) pantallaOffline.style.display = 'none';
}

function mostrarOffline() {
    ocultarTodasLasPantallas();
    if (pantallaOffline) pantallaOffline.style.display = 'block';
}

function ocultarOffline() {
    if (pantallaOffline) pantallaOffline.style.display = 'none';
}

window.addEventListener('offline', () => {
    mostrarOffline();
});

window.addEventListener('online', () => {
    if (pantallaOffline) {
        ocultarOffline();
        if (pantallaCategorias) pantallaCategorias.style.display = 'block';
    }
});

if (btnReintentar) {
    btnReintentar.onclick = () => {
        if (navigator.onLine) {
            ocultarOffline();
            if (pantallaCategorias) pantallaCategorias.style.display = 'block';
        } else {
            window.location.reload();
        }
    };
}

let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;

    let btnInstalar = document.getElementById('btnInstalarApp');
    if (!btnInstalar) {
        btnInstalar = document.createElement('button');
        btnInstalar.type = 'button';
        btnInstalar.id = 'btnInstalarApp';
        btnInstalar.className = 'btn-instalar-app';
        btnInstalar.innerHTML = '📲 Instalar App';

        btnInstalar.onclick = async (event) => {
            event.stopPropagation();
            if (!deferredPrompt) return;
            deferredPrompt.prompt();
            const choiceResult = await deferredPrompt.userChoice;
            deferredPrompt = null;
            if (choiceResult.outcome === 'accepted') {
                btnInstalar.style.display = 'none';
            }
        };

        controlesEstilo.appendChild(btnInstalar);
    }
});

// --- Lógica de la Tuerca / Configuración ---
btnTuerca.onclick = () => {
    controlesEstilo.classList.toggle("mostrar");
    if (!controlesEstilo.classList.contains("mostrar")) return;

    if (controlesEstilo.classList.contains("mostrar") && cancionActual) {
        const yaEnRepertorio = repertorio.includes(cancionActual.id || cancionActual.titulo);
        btnAnadirRepertorioMenu.textContent = yaEnRepertorio ? "+ Añadir a otra carpeta" : "+ Añadir al Repertorio";
        btnAnadirRepertorioMenu.onclick = (e) => {
            e.stopPropagation();
            controlesEstilo.classList.remove("mostrar");
            abrirDialogoGuardarRepertorio(String(cancionActual.id || cancionActual.titulo));
        };
        btnBuscarWeb.onclick = (e) => {
            e.stopPropagation();
            const titulo = cancionActual.titulo;
            const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(titulo)}`;
            window.open(url, '_blank');
            controlesEstilo.classList.remove("mostrar");
        };
    }
};

// ESTE ES EL CÓDIGO NUEVO QUE DEBES PEGAR:
document.addEventListener("click", (e) => {
    if (!btnTuerca.contains(e.target) && !controlesEstilo.contains(e.target)) {
        controlesEstilo.classList.remove("mostrar");
    }
});