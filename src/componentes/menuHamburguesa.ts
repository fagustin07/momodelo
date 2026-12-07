import {createElement, createSvgElement} from "../vista/dom/createElement.ts";
import {exportar, JsonModelo} from "../servicios/exportador.ts";
import {importar} from "../servicios/importador.ts";
import {AlmacenamientoLocal} from "../servicios/almacenamientoLocal.ts";
import {ModalMisTrabajos} from "./modalMisTrabajos.ts";
import {ModeloER} from "../servicios/modeloER.ts";
import {Entidad} from "../modelo/entidad.ts";
import {Relacion} from "../modelo/relacion.ts";
import {renderizarToast} from "./toast.ts";
import {mostrarModalNuevoTrabajo} from "./modalNuevoTrabajo.ts";

export interface ProveedorDeTrabajo {
    getModeloER(): ModeloER | null;
    getTextoMR(): string;
    getTextoAR(): string;
    reemplazarModelo(entidades: Entidad[], relaciones: Relacion[]): void;
    setTextoMR(texto: string): void;
    setTextoAR(texto: string): void;
    cancelarInteraccion(): void;
    hayInteraccionEnProceso(): boolean;
}

export class MenuHamburguesa {
    private readonly _proveedor: ProveedorDeTrabajo;
    private readonly _menúContainer: HTMLElement;
    private readonly _menuDesplegable: HTMLElement;
    private readonly _inputJson: HTMLInputElement;
    private readonly _almacenamiento: AlmacenamientoLocal;
    private readonly _modalMisTrabajos: ModalMisTrabajos;
    private _menuAbierto = false;

    constructor(proveedor: ProveedorDeTrabajo, almacenamiento: AlmacenamientoLocal) {
        this._proveedor = proveedor;
        this._almacenamiento = almacenamiento;
        this._modalMisTrabajos = new ModalMisTrabajos(proveedor, this._almacenamiento);

        this._inputJson = createElement("input", {
            type: "file",
            accept: ".json",
            className: "menu-hamburguesa-input",
            onchange: async (event: Event) => this._handlearImportacion(event)
        });

        this._menuDesplegable = this._crearMenuDesplegable();
        const icono = this._crearIconoHamburguesa();

        this._menúContainer = createElement("div", {
            className: "menu-hamburguesa-container"
        }, [icono, this._menuDesplegable, this._inputJson]);

        document.addEventListener("click", (e) => this._handlearClickFuera(e));
    }

    representarseEn(elementoRaíz: HTMLElement): void {
        elementoRaíz.prepend(this._menúContainer);
    }

    setVisible(visible: boolean): void {
        this._menúContainer.style.display = visible ? "" : "none";
    }

    private _crearIconoHamburguesa(): HTMLElement {
        const linea1 = createSvgElement("line", {
            x1: 3,
            y1: 6,
            x2: 21,
            y2: 6
        });

        const linea2 = createSvgElement("line", {
            x1: 3,
            y1: 12,
            x2: 21,
            y2: 12
        });

        const linea3 = createSvgElement("line", {
            x1: 3,
            y1: 18,
            x2: 21,
            y2: 18
        });

        const svg = createSvgElement("svg", {
            viewBox: "0 0 24 24",
            width: 24,
            height: 24,
            fill: "none",
            stroke: "currentColor",
            "stroke-width": 2,
        }, [linea1, linea2, linea3]);

        return createElement("button", {
            className: "menu-hamburguesa-icono",
            onclick: (e: MouseEvent) => this._toggleMenu(e),
            ariaLabel: "Menú de opciones"
        }, [svg]);
    }

    private _crearMenuDesplegable(): HTMLElement {
        const botonNuevo = createElement("button", {
            className: "menu-item",
            textContent: "Nuevo trabajo",
            onclick: () => this._empezarNuevoTrabajo()
        });

        const botonExportar = createElement("button", {
            className: "menu-item",
            textContent: "Exportar trabajo",
            onclick: () => this._exportarTrabajo()
        });

        const botonImportar = createElement("button", {
            className: "menu-item",
            textContent: "Importar trabajo",
            onclick: () => this._importarTrabajo()
        });

        const botonMisTrabajos = createElement("button", {
            className: "menu-item",
            textContent: "Mis trabajos",
            onclick: () => this._abrirMisTrabajos()
        });

        return createElement("div", {
            className: "menu-hamburguesa-desplegable"
        }, [botonNuevo, botonMisTrabajos, botonExportar, botonImportar]);
    }

    private _toggleMenu(e: MouseEvent): void {
        e.stopPropagation();
        if (this._proveedor.hayInteraccionEnProceso()) return;
        this._menuAbierto = !this._menuAbierto;

        if (this._menuAbierto) {
            this._menuDesplegable.classList.add("abierto");
        } else {
            this._menuDesplegable.classList.remove("abierto");
        }
    }

    private _cerrarMenu(): void {
        this._menuAbierto = false;
        this._menuDesplegable.classList.remove("abierto");
    }

    private _handlearClickFuera(e: Event): void {
        if (!this._menúContainer.contains(e.target as Node)) {
            this._cerrarMenu();
        }
    }

    private _exportarTrabajo(): void {
        this._cerrarMenu();
        this._proveedor.cancelarInteraccion();

        const blob = new Blob([JSON.stringify(this._trabajoActual(), null, 2)], {type: "application/json"});
        const url = URL.createObjectURL(blob);

        const timestamp = new Date().toISOString()
            .replace(/T/, "_")
            .replace(/:/g, "-")
            .replace(/\..+/, "");

        const a = document.createElement("a");
        a.href = url;
        a.download = `Momodelo_${timestamp}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    private _empezarNuevoTrabajo(): void {
        this._cerrarMenu();
        this._proveedor.cancelarInteraccion();
        mostrarModalNuevoTrabajo({
            alGuardarYEmpezar: nombre => {
                this._almacenamiento.guardarTrabajo(nombre, this._trabajoActual());
                this._vaciarTrabajo();
            },
            alEmpezarSinGuardar: () => this._vaciarTrabajo(),
        });
    }

    private _trabajoActual(): JsonModelo {
        const modeloER = this._proveedor.getModeloER() ?? new ModeloER([], []);
        return exportar(modeloER, this._proveedor.getTextoMR(), this._proveedor.getTextoAR());
    }

    private _vaciarTrabajo(): void {
        this._proveedor.reemplazarModelo([], []);
        this._proveedor.setTextoMR("");
        this._proveedor.setTextoAR("");
    }

    private _importarTrabajo(): void {
        this._cerrarMenu();
        this._proveedor.cancelarInteraccion();
        this._inputJson.click();
    }

    private async _handlearImportacion(event: Event): Promise<void> {
        const input = event.target as HTMLInputElement;
        if (!input.files?.length) return;

        const file = input.files[0];

        try {
            const text = await file.text();
            const json = JSON.parse(text) as JsonModelo;

            const {entidades, relaciones} = importar(json);
            this._proveedor.reemplazarModelo(entidades, relaciones);
            this._proveedor.setTextoMR(json.mr ?? "");
            this._proveedor.setTextoAR(json.ar ?? "");
        } catch {
            renderizarToast(document.body, "No se pudo importar el trabajo porque el archivo no es válido.");
        }

        input.value = "";
    }

    private _abrirMisTrabajos(): void {
        this._cerrarMenu();
        this._proveedor.cancelarInteraccion();
        this._modalMisTrabajos.abrir();
    }
}
