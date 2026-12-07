import {createElement} from "../vista/dom/createElement.ts";

interface OpcionesModalNuevoTrabajo {
    alGuardarYEmpezar: (nombre: string) => void;
    alEmpezarSinGuardar: () => void;
}

export function mostrarModalNuevoTrabajo(opciones: OpcionesModalNuevoTrabajo): void {
    const {alGuardarYEmpezar, alEmpezarSinGuardar} = opciones;

    const cerrarY = (acción: () => void) => {
        document.removeEventListener("keydown", cerrarConEscape, {capture: true});
        overlay.remove();
        acción();
    };

    const cancelar = () => cerrarY(() => {});

    const cerrarConEscape = (evento: KeyboardEvent) => {
        if (evento.key !== "Escape") return;
        evento.preventDefault();
        evento.stopImmediatePropagation();
        cancelar();
    };

    const campoNombre = createElement("input", {
        type: "text",
        className: "modal-mis-trabajos-input-nombre",
        placeholder: "Nombre del trabajo...",
    });

    const botón = (texto: string, estilo: string, alClickear: () => void) => createElement("button", {
        className: `modal-confirmacion-boton modal-confirmacion-boton--${estilo}`,
        textContent: texto,
        onclick: alClickear,
    });

    const panel = createElement("div", {
        className: "modal-confirmacion-panel modal-nuevo-trabajo",
        role: "dialog",
        ariaModal: "true",
        ariaLabel: "Empezar un trabajo nuevo",
    }, [
        createElement("h2", {className: "modal-nuevo-trabajo-titulo", textContent: "Empezar un trabajo nuevo"}),
        createElement("p", {
            className: "modal-confirmacion-mensaje",
            textContent: "¿Querés guardar el trabajo actual en Mis trabajos? Si no, se va a perder.",
        }),
        createElement("div", {className: "modal-nuevo-trabajo-nombre"}, [campoNombre]),
        createElement("div", {className: "modal-confirmacion-acciones"}, [
            botón("No guardar", "confirmar", () => cerrarY(alEmpezarSinGuardar)),
            botón("Cancelar", "cancelar", cancelar),
            botón("Guardar y empezar", "guardar", () => cerrarY(() => alGuardarYEmpezar(campoNombre.value))),
        ]),
    ]);

    const overlay = createElement("div", {
        className: "modal-confirmacion-overlay",
        onclick: (evento: MouseEvent) => {
            if (evento.target === overlay) cancelar();
        },
    }, [panel]);

    document.addEventListener("keydown", cerrarConEscape, {capture: true});
    document.body.append(overlay);
    campoNombre.focus();
}