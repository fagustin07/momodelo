import {MóduloMomodelo} from "../tipos/tipos.ts";
import {createElement} from "./dom/createElement.ts";
import {VistaEditorMER} from "./vistaEditorMER.ts";
import {VistaEditorMR} from "./vistaEditorMR.ts";

export class GestorModulos {
    private readonly _elementoRaíz: HTMLElement;
    private _modulos: Map<MóduloMomodelo, HTMLElement> = new Map();
    private _modoActivo: MóduloMomodelo | null = null;
    private readonly _elementoNavegación: HTMLElement;
    private readonly _vistaMER: VistaEditorMER;
    private readonly _vistaMR: VistaEditorMR;

    constructor(
        elementoRaíz: HTMLElement,
        vistaMER: VistaEditorMER,
        vistaMR: VistaEditorMR
    ) {
        this._elementoRaíz = elementoRaíz;
        this._vistaMER = vistaMER;
        this._vistaMR = vistaMR;

        this._registrarMódulo("MER", vistaMER.elementoContenedor);
        this._registrarMódulo("MR", vistaMR.elementoContenedor);

        this._vistaMR.registrarCambioAR((activo) => {
            if (this._modoActivo === "MER/MR") {
                this._cambiarVistasDeModoMERMR(activo);
                if (!activo) this._vistaMER.redibujar();
            }
        });

        this._vistaMER.alCambiarModelo(() => {
            if (this._vistaMR.getModeloER() !== null)
                this._vistaMR.setModeloER(this._vistaMER.modeloER);
        });

        document.addEventListener("keydown", (evento: KeyboardEvent) => {
            if (this._modoActivo === "MER") this._vistaMER.borrarSeleccionadoConAtajo(evento);
        });

        this._elementoNavegación = this._crearNavegación();
        this._elementoRaíz.append(this._elementoNavegación);

        this.mostrarModulo("MER");
    }

    private mostrarModulo(módulo: MóduloMomodelo) {
        if (this._modoActivo === módulo) return;

        if (módulo === 'MER/MR') {
            this._vistaMER.activarModoLectura();
            this._vistaMR.setModeloER(this._vistaMER.modeloER);
            this._activarModoMERMR();
        } else if (módulo === 'MR') {
            this._vistaMER.desactivarModoLectura();
            this._vistaMR.setModeloER(null);
            this._activarModoÚnico(módulo);
        } else {
            this._vistaMER.desactivarModoLectura();
            this._activarModoÚnico(módulo);
        }

        this._actualizarEstadoPestañas(módulo);
        this._modoActivo = módulo;

        if (módulo === 'MER' || módulo === 'MER/MR') {
            this._vistaMER.redibujar();
        }
    }

    private _registrarMódulo(id: MóduloMomodelo, elemento: HTMLElement) {
        this._modulos.set(id, elemento);
        this._elementoRaíz.append(elemento);
        elemento.classList.add("vista-oculta");
    }

    private _crearNavegación(): HTMLElement {
        const opciones: MóduloMomodelo[] = ["MER", "MER/MR", "MR"];
        return createElement("nav", {className: "tabs-modulos"},
            opciones.map(id => createElement("button", {
                className: "tab-boton",
                textContent: id,
                onclick: () => this.mostrarModulo(id)
            }))
        );
    }

    private _activarModoMERMR() {
        this._elementoRaíz.classList.add("layout-mer-mr");
        this._modulos.forEach(el => el.classList.remove("vista-oculta"));
        this._cambiarVistasDeModoMERMR(this._vistaMR.arActivo());
    }

    private _cambiarVistasDeModoMERMR(consultasActivas: boolean) {
        this._elementoRaíz.classList.toggle("layout-mer-mr--mr-ar", consultasActivas);
        this._modulos.get("MER")!.classList.toggle("vista-oculta", consultasActivas);
    }

    private _activarModoÚnico(id: MóduloMomodelo) {
        this._elementoRaíz.classList.remove("layout-mer-mr", "layout-mer-mr--mr-ar");
        this._modulos.forEach((elementoContenedorMódulo, key) => {
            if (key === id) {
                elementoContenedorMódulo.classList.remove("vista-oculta");
            } else {
                elementoContenedorMódulo.classList.add("vista-oculta");
            }
        });
    }

    private _actualizarEstadoPestañas(idActivo: string) {
        const botones = this._elementoNavegación.querySelectorAll(".tab-boton");
        botones.forEach(botón => {
            if (botón.textContent === idActivo) {
                botón.classList.add("activa");
            } else {
                botón.classList.remove("activa");
            }
        });
    }
}
