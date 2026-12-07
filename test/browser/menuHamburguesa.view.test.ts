import {beforeEach, describe, expect, it} from "vitest";
import {fireEvent, screen, within} from "@testing-library/dom";
import {init} from "../../src/vista";
import {Entidad} from "../../src/modelo/entidad";
import {coordenada} from "../../src/posicion";
import {AlmacenamientoEnMemoria, AlmacenamientoLocal} from "../../src/servicios/almacenamientoLocal";
import "../../src/style.css";

const MENSAJE_DE_ERROR = "No se pudo importar el trabajo porque el archivo no es válido.";

function importarArchivoCon(contenido: string): void {
    const input = document.querySelector<HTMLInputElement>("#vista-mr .menu-hamburguesa-input")!;
    const archivo = new File([contenido], "trabajo.json", {type: "application/json"});
    fireEvent.change(input, {target: {files: [archivo]}});
}

async function empezarNuevoTrabajo(): Promise<void> {
    const menúMER = document.querySelector<HTMLElement>("#vista-mer")!;
    fireEvent.click(within(menúMER).getByRole("button", {name: "Menú de opciones"}));
    fireEvent.click(await within(menúMER).findByRole("button", {name: "Nuevo trabajo"}));
}

function textoDeLosEditores(): string {
    return [...document.querySelectorAll("#vista-mr .cm-content")].map(editor => editor.textContent).join("");
}

describe("[Trabajos] Menú de opciones", () => {
    let almacenamiento: AlmacenamientoLocal;

    beforeEach(() => {
        document.body.innerHTML = "";
        almacenamiento = new AlmacenamientoLocal(new AlmacenamientoEnMemoria());
        const elementoRaíz = document.createElement("div");
        document.body.appendChild(elementoRaíz);

        init(elementoRaíz, [new Entidad("PIRATA", [], coordenada(10, 10))], [], "PIRATA < nombre(PK) >", "PIRATA", almacenamiento);
    });

    it("Informa el error si el archivo no contiene un JSON", async () => {
        importarArchivoCon("esto no es un JSON");

        expect(await screen.findByText(MENSAJE_DE_ERROR)).toBeVisible();
    });

    it("Informa el error si el JSON no tiene la estructura de un trabajo", async () => {
        importarArchivoCon("{}");

        expect(await screen.findByText(MENSAJE_DE_ERROR)).toBeVisible();
    });

    it("Conserva el diagrama si el modelo del archivo no se puede construir", async () => {
        const entidad = (id: number) => ({id, nombre: `E${id}`, atributos: [], posicion: {x: 0, y: 0}});
        const relación = {
            nombre: "R",
            entidadOrigen: 1,
            entidadDestino: 2,
            cardinalidadOrigen: ["1", "1"],
            cardinalidadDestino: ["1", "N"],
            posicion: {x: 0, y: 0},
        };

        importarArchivoCon(JSON.stringify({
            atributos: [],
            entidades: [entidad(1), entidad(2)],
            relaciones: [relación, relación],
        }));

        await screen.findByText(MENSAJE_DE_ERROR);
        expect(document.querySelectorAll(".entidad")).toHaveLength(1);
    });

    it("Al no guardar, se vacían el MER, el MR y el AR", async () => {
        await empezarNuevoTrabajo();
        fireEvent.click(screen.getByRole("button", {name: "No guardar"}));

        expect(document.querySelectorAll(".entidad")).toHaveLength(0);
        expect(textoDeLosEditores()).toEqual("");
    });

    it("Al guardar y empezar, el trabajo actual queda en Mis trabajos con su nombre y se empieza uno vacío", async () => {
        await empezarNuevoTrabajo();
        fireEvent.input(screen.getByPlaceholderText("Nombre del trabajo..."), {target: {value: "Piratas"}});
        fireEvent.click(screen.getByRole("button", {name: "Guardar y empezar"}));

        const [trabajoGuardado] = almacenamiento.listarTrabajos();
        expect(trabajoGuardado.nombre).toEqual("Piratas");
        expect(trabajoGuardado.datos.mr).toEqual("PIRATA < nombre(PK) >");
        expect(document.querySelectorAll(".entidad")).toHaveLength(0);
    });

    it("Al cancelar, se conserva el trabajo actual", async () => {
        await empezarNuevoTrabajo();
        fireEvent.click(screen.getByRole("button", {name: "Cancelar"}));

        expect(document.querySelectorAll(".entidad")).toHaveLength(1);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});
