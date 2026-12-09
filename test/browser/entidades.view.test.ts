import {beforeEach, describe, expect, it} from "vitest";
import {fireEvent, screen, within} from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import {init} from "../../src/vista";
import {Entidad} from "../../src/modelo/entidad";
import {coordenada, Posicion} from "../../src/posicion";
import "../../src/style.css";
import {VistaEditorMER} from "../../src/vista/vistaEditorMER.ts";
import {ModeloER} from "../../src/servicios/modeloER.ts";
import {Relacion} from "../../src/modelo/relacion.ts";

export function getElementoEntidades() {
    return [...document.getElementById("vista-mer")!.querySelectorAll<HTMLElement>(".entidad")];
}

function campoNombreDe(elementoEntidad: HTMLElement) {
    return within(elementoEntidad).getByTitle<HTMLInputElement>("Nombre Entidad");
}

function cambiarNombreEntidadPor(elementoEntidad: HTMLElement, nuevoValor: string) {
    const campoNombre = campoNombreDe(elementoEntidad);
    fireEvent.input(campoNombre, {target: {value: nuevoValor}});
}

function realizarGestoEliminarSobre(elemento: HTMLElement) {
    const botonBorrar = screen.getByRole('button', {name: /borrar/i});
    fireEvent.click(botonBorrar);
    fireEvent.click(elemento);
}

function agregarAtributoEn(elementoEntidad: HTMLElement, nombreAtributoNuevo: string) {
    const botonAgregarAtributo = within(elementoEntidad).getByTitle<HTMLButtonElement>("Agregar atributo");

    botonAgregarAtributo.click();

    const camposDeAtributos = within(elementoEntidad).getAllByTitle<HTMLInputElement>("Nombre de atributo");
    const nuevoAtributo = camposDeAtributos[camposDeAtributos.length - 1];
    fireEvent.input(nuevoAtributo, {target: {value: nombreAtributoNuevo}});
    return nuevoAtributo;
}

function realizarGestoParaAgregarEntidadEn(elementoRaiz: HTMLElement, posicion: Posicion) {
    const botonAgregarEntidad = screen.getByRole('button', {name: /\+entidad/i});
    const contenedorMER = elementoRaiz.querySelector("#vista-mer") as HTMLElement;

    botonAgregarEntidad.click();

    fireEvent.click(contenedorMER, posicion);

    const entidades = getElementoEntidades();
    const nuevaEntidad = entidades[entidades.length - 1];
    const campoNombre = within(nuevaEntidad).getByTitle<HTMLInputElement>("Nombre Entidad");
    return {nuevaEntidad, campoNombre};
}

function realizarGestoParaAgregarEntidadLlamadaEn(nombreEntidad: string, elementoRaiz: HTMLElement, posicion: Posicion) {
    const {nuevaEntidad, campoNombre} = realizarGestoParaAgregarEntidadEn(elementoRaiz, posicion);
    fireEvent.input(campoNombre, {target: {value: nombreEntidad}});

    return nuevaEntidad;
}

function nombresDeLosAtributosDe(elementoEntidad: HTMLElement): HTMLInputElement[] {
    return within(elementoEntidad).getAllByTitle<HTMLInputElement>("Nombre de atributo");
}

describe("[MER] Vista Modelo tests", () => {
    let entidad: Entidad;
    let elementoRaiz: HTMLElement;
    let entidadesEnModelo: Entidad[];
    let vistaEditorMER: VistaEditorMER;

    beforeEach(() => {
        document.body.innerHTML = '';
        elementoRaiz = document.createElement('div');
        document.body.append(elementoRaiz);
        entidad = new Entidad("Pirata", [], coordenada(10, 10));
        entidadesEnModelo = [entidad];
        vistaEditorMER = init(elementoRaiz, entidadesEnModelo, []);

        fireEvent.click(screen.getByRole("button", {name: "MER"}));
    });

    it("Dada una inicializacion con una entidad, entonces la misma se encuentra en el DOM", () => {
        const elementoEntidades = getElementoEntidades();
        expect(elementoEntidades.length).toEqual(1);

        const [elementoEntidad] = elementoEntidades;
        expect(campoNombreDe(elementoEntidad).value).toEqual("Pirata");
    });

    it('Dada una entidad, cuando su nombre es cambiado desde la vista, entonces el cambio se refleja en el modelo', () => {
        const [elementoEntidad] = getElementoEntidades();

        cambiarNombreEntidadPor(elementoEntidad, "Marinero");

        expect(vistaEditorMER.modeloER.entidades[0].nombre()).toEqual("Marinero");
    });

    it("Cuando se escribe un espacio en el nombre de una entidad, entonces se escribe un guion bajo", () => {
        const campoNombre = campoNombreDe(getElementoEntidades()[0]);
        campoNombre.setSelectionRange(campoNombre.value.length, campoNombre.value.length);

        campoNombre.dispatchEvent(new InputEvent("beforeinput", {
            data: " ",
            inputType: "insertText",
            bubbles: true,
            cancelable: true
        }));

        expect(vistaEditorMER.modeloER.entidades[0].nombre()).toEqual("Pirata_");
    });

    it("Cuando se pega un texto con espacios en el nombre de una entidad, entonces los espacios se pegan como guiones bajos", () => {
        const campoNombre = campoNombreDe(getElementoEntidades()[0]);

        campoNombre.setSelectionRange(campoNombre.value.length, campoNombre.value.length);
        const portapapeles = new DataTransfer();
        portapapeles.setData("text/plain", " Fantasma");
        campoNombre.dispatchEvent(new ClipboardEvent("paste", {
            clipboardData: portapapeles,
            bubbles: true,
            cancelable: true
        }));

        expect(vistaEditorMER.modeloER.entidades[0].nombre()).toEqual("Pirata_Fantasma");
    });

    it("Cuando se escribe un nombre en la entidad creada, el modelo se actualiza correctamente", async () => {
        realizarGestoParaAgregarEntidadLlamadaEn("Marinero", elementoRaiz, coordenada(100, 100));
        const elementoEntidades = getElementoEntidades();
        expect(elementoEntidades.length).toBe(2);
        const nuevaEntidad = elementoEntidades[1];
        const campoNombre = campoNombreDe(nuevaEntidad);

        fireEvent.input(campoNombre, {target: {value: "Capitán"}});

        expect(campoNombre.value).toBe("Capitán");
    });

    it("Cuando se crea una entidad, se puede escribir el nombre en ella inmediatamente", async () => {
        realizarGestoParaAgregarEntidadLlamadaEn("Marinero", elementoRaiz, coordenada(100, 100));
        const elementoEntidad = getElementoEntidades()[1];

        const campoAtributo = within(elementoEntidad).getByTitle<HTMLButtonElement>("Nombre Entidad");
        expect(document.activeElement).toEqual(campoAtributo);
    });

    it("Cuando se crea una entidad, se puede escribir el nombre en ella inmediatamente y reemplaza el texto por defecto", async () => {
        realizarGestoParaAgregarEntidadEn(elementoRaiz, coordenada(100, 100));
        const campoNombre = document.activeElement as HTMLInputElement;

        await userEvent.type(campoNombre, "Capitán", {
            skipClick: true
        });

        expect(campoNombre.value).toBe("Capitán");
    });

    it("Se puede eliminar entidades del MER", () => {
        const elementoEntidades = getElementoEntidades();
        expect(elementoEntidades.length).toBe(1);

        const [elementoEntidad] = elementoEntidades;

        realizarGestoEliminarSobre(elementoEntidad);

        expect(getElementoEntidades().length).toBe(0);
        expect(vistaEditorMER.modeloER.entidades.length).toBe(0);
    });

    it("Cuando se realiza el gesto de borrar sobre una entidad y luego se clickea en otra, entonces solo se borra la primer entidad", () => {
        const elementoEntidades = getElementoEntidades();
        const [elementoEntidad] = elementoEntidades;
        const elementoEntidadBarco = realizarGestoParaAgregarEntidadLlamadaEn("BARCO", elementoRaiz, coordenada(100, 100));
        realizarGestoEliminarSobre(elementoEntidad);

        fireEvent.click(elementoEntidadBarco);

        expect(elementoEntidadBarco).toBeInTheDocument();
        expect(vistaEditorMER.modeloER.entidades.length).toBe(1);
    });

    it("Se puede agregar un atributo a una entidad existente", () => {
        const [elementoEntidad] = getElementoEntidades();

        agregarAtributoEn(elementoEntidad, "nombre");

        const nombreAtributosDOM = nombresDeLosAtributosDe(elementoEntidad)
            .map(nombreAtributoInput => nombreAtributoInput.value);

        expect(nombreAtributosDOM).toEqual(["nombre"]);
    });

    it("Cuando se agrega un atributo, se enfoca el campo para nombrarlo", () => {
        const [elementoEntidad] = getElementoEntidades();

        const botonAgregarAtributo = within(elementoEntidad).getByTitle<HTMLButtonElement>("Agregar atributo");
        botonAgregarAtributo.click();

        const [campoAtributo] = within(elementoEntidad).getAllByTitle<HTMLInputElement>("Nombre de atributo");
        expect(document.activeElement).toEqual(campoAtributo);
    });

    it("Cuando se elimina un atributo, este deja de existir en el MER", () => {
        const [elementoEntidad] = getElementoEntidades();
        agregarAtributoEn(elementoEntidad, "nombre");

        const [campoAtributo] = within(elementoEntidad).getAllByTitle<HTMLInputElement>("Nombre de atributo");

        realizarGestoEliminarSobre(campoAtributo);

        expect(entidad.atributos()).toHaveLength(0);
        expect(elementoEntidad).toBeInTheDocument();
    });

    it("Cuando se elimina un atributo y se clickea en otro, entonces solo se borra el primer atributo", () => {
        const [elementoEntidad] = getElementoEntidades();
        const atributoNombre = agregarAtributoEn(elementoEntidad, "nombre");
        const atributoApellido = agregarAtributoEn(elementoEntidad, "apellido");
        realizarGestoEliminarSobre(atributoNombre);

        fireEvent.click(atributoApellido);

        expect(entidad.atributos()).toHaveLength(1);
        expect(atributoApellido).toBeInTheDocument();
    });

    it("Al seleccionar una entidad, entonces la misma queda seleccionada", async () => {
        const [elementoPirata] = getElementoEntidades();

        fireEvent.click(elementoPirata);

        expect(vistaEditorMER.hayUnaInteraccionEnProceso()).toBeFalsy;
        expect(elementoPirata).toHaveClass("seleccionado");
    });

    it("Cuando se presiona Ctrl+Supr con una entidad seleccionada, entonces se borra", () => {
        const [elementoPirata] = getElementoEntidades();
        fireEvent.click(elementoPirata);

        fireEvent.keyDown(campoNombreDe(elementoPirata), {key: "Delete", ctrlKey: true});

        expect(vistaEditorMER.modeloER.entidades).toHaveLength(0);
        expect(getElementoEntidades()).toHaveLength(0);
    });

    it("Cuando se presiona Ctrl+Supr con un atributo seleccionado, entonces se borra solo el atributo", () => {
        const [elementoEntidad] = getElementoEntidades();
        const atributoNombre = agregarAtributoEn(elementoEntidad, "nombre");
        fireEvent.click(atributoNombre);

        fireEvent.keyDown(atributoNombre, {key: "Delete", ctrlKey: true});

        expect(entidad.atributos()).toHaveLength(0);
        expect(vistaEditorMER.modeloER.entidades).toHaveLength(1);
    });

    it("Cuando se presiona Supr sin Ctrl con una entidad seleccionada, entonces no se borra", () => {
        const [elementoPirata] = getElementoEntidades();
        fireEvent.click(elementoPirata);

        fireEvent.keyDown(campoNombreDe(elementoPirata), {key: "Delete"});

        expect(vistaEditorMER.modeloER.entidades).toHaveLength(1);
    });

    it("Cuando se presiona Ctrl+Supr en la pestaña MR, entonces no se borra lo seleccionado en el MER", () => {
        const [elementoPirata] = getElementoEntidades();
        fireEvent.click(elementoPirata);
        fireEvent.click(screen.getByRole("button", {name: "MR"}));

        fireEvent.keyDown(document.body, {key: "Delete", ctrlKey: true});

        expect(vistaEditorMER.modeloER.entidades).toHaveLength(1);
    });

    it("Cuando se clickea en un atributo, entonces el mismo queda seleccionado", () => {
        const [elementoEntidad] = getElementoEntidades();
        const atributoNombre = agregarAtributoEn(elementoEntidad, "nombre");
        const atributoApellido = agregarAtributoEn(elementoEntidad, "apellido");

        fireEvent.click(atributoApellido);

        expect(vistaEditorMER.hayUnaInteraccionEnProceso()).toBeFalsy;
        expect(atributoNombre.parentElement!).not.toHaveClass("seleccionado");
        expect(atributoApellido.parentElement!).toHaveClass("seleccionado");
    });

    it("Una Entidad sabe identificar el punto de intersección y su orientación a derecha según la ubicación del destino", () => {
        const vistaEntidad = vistaEditorMER.vistaDeEntidad(entidad);
        const centro = vistaEntidad.centro();
        const destinoADerecha = coordenada(centro.x + 1000, centro.y);
        const bordeDerechoEsperado = entidad.posicion().x + vistaEntidad.ancho();

        const resultado = vistaEntidad.puntoDeConexion(destinoADerecha);

        expect(resultado.x).toBeCloseTo(bordeDerechoEsperado, 0);
    });

    it("Una Entidad sabe identificar el punto de intersección y su orientación a izquierda según la ubicación del destino", () => {
        const vistaEntidad = vistaEditorMER.vistaDeEntidad(entidad);
        const centro = vistaEntidad.centro();
        const destinoAIzquierda = coordenada(centro.x - 1000, centro.y);
        const bordeIzquierdoEsperado = entidad.posicion().x;

        const resultado = vistaEntidad.puntoDeConexion(destinoAIzquierda);

        expect(resultado.x).toBeCloseTo(bordeIzquierdoEsperado, 0);
    });

    it("Una entidad sabe identificar el punto de intersección y su orientación sobre su cara superior si el destino está por este lado de la figura", () => {
        const vistaEntidad = vistaEditorMER.vistaDeEntidad(entidad);
        const centro = vistaEntidad.centro();
        const destinoArriba = coordenada(centro.x, centro.y - 1000);
        const bordeSuperiorEsperado = entidad.posicion().y;

        const resultado = vistaEntidad.puntoDeConexion(destinoArriba);

        expect(resultado.y).toBeCloseTo(bordeSuperiorEsperado, 0);
    });

    it("Una entidad sabe identificar el punto de intersección y su orientación sobre su cara inferior si el destino está por este lado de la figura", () => {
        const vistaEntidad = vistaEditorMER.vistaDeEntidad(entidad);
        const centro = vistaEntidad.centro();
        const destinoAbajo = coordenada(centro.x, centro.y + 1000);
        const bordeInferiorEsperado = entidad.posicion().y + vistaEntidad.alto();

        const resultado = vistaEntidad.puntoDeConexion(destinoAbajo);

        expect(resultado.y).toBeCloseTo(bordeInferiorEsperado, 0);
    });

    it("Al reemplazar el modelo con una entidad débil, la vista debe mostrar el doble rectángulo", () => {
        const entidadDebil = new Entidad("Débil", [], coordenada(50, 50));
        entidadDebil.marcarComoDebil();
        const entidadFuerte = new Entidad("Fuerte", [], coordenada(200, 200));

        vistaEditorMER.reemplazarModelo([entidadDebil, entidadFuerte], []);

        const elementosEntidad = getElementoEntidades();
        expect(elementosEntidad[0]).toHaveClass("entidad-debil");
        expect(elementosEntidad[1]).not.toHaveClass("entidad-debil");
    });

    it("Se notifica correctamente el cambio de Modelo Entidad Relación", () => {
        let modeloDeseado: ModeloER;
        vistaEditorMER.alCambiarModelo(() => {
            modeloDeseado = vistaEditorMER.modeloER;
        });
        const nuevaEntidad = new Entidad("Cliente", [], coordenada(0, 0));

        vistaEditorMER.reemplazarModelo([nuevaEntidad], []);

        expect(modeloDeseado!.entidades[0]).toBe(nuevaEntidad);
    });

    it("Se puede ver la relación de la cual depende una entidad al marcarla como débil desde el inspector", () => {
        const entidadFuerte = new Entidad("Barco", [], coordenada(300, 10));
        const relacion = new Relacion(entidad, entidadFuerte, "NAVEGA");
        vistaEditorMER.reemplazarModelo([entidad, entidadFuerte], [relacion]);

        const elementoEntidad = getElementoEntidades()[0];
        fireEvent.click(elementoEntidad);
        const inspector = document.getElementById("panel-inspector")!;
        fireEvent.click(within(inspector).getByRole("radio", {name: /débil/i}));

        const inspectorActualizado = document.getElementById("panel-inspector")!;
        expect(elementoEntidad).toHaveClass("entidad-debil");
        expect(document.querySelectorAll(".relacion polygon")).toHaveLength(2);
        expect(within(inspectorActualizado).getByText(
            "Esta entidad se identifica a través de la relación..."
        )).toBeInTheDocument();
        expect(within(inspectorActualizado)
            .getByTitle<HTMLSelectElement>("Relación identificadora")
        ).toHaveDisplayValue("NAVEGA, con Barco");
    });

    it("Una entidad no tiene relación débil configurable si se vuelve fuerte", () => {
        const entidadFuerte = new Entidad("Barco", [], coordenada(300, 10));
        const relacion = new Relacion(entidad, entidadFuerte, "NAVEGA");
        vistaEditorMER.reemplazarModelo([entidad, entidadFuerte], [relacion]);

        const elementoEntidad = getElementoEntidades()[0];
        fireEvent.click(elementoEntidad);
        let inspector = document.getElementById("panel-inspector")!;
        fireEvent.click(within(inspector).getByRole("radio", {name: /débil/i}));

        inspector = document.getElementById("panel-inspector")!;
        fireEvent.click(within(inspector).getByRole("radio", {name: /fuerte/i}));

        inspector = document.getElementById("panel-inspector")!;
        expect(elementoEntidad).not.toHaveClass("entidad-debil");
        expect(document.querySelectorAll(".relacion polygon")).toHaveLength(1);
        expect(within(inspector).queryByTitle("Relación identificadora")).not.toBeInTheDocument();
        expect(within(inspector).getByRole("radio", {name: /fuerte/i})).toBeChecked();
    });

    it("Se da un feedback de error al querer marcar como débil una entidad sin relaciones", () => {
        const elementoEntidad = getElementoEntidades()[0];
        fireEvent.click(elementoEntidad);
        const inspector = document.getElementById("panel-inspector")!;

        fireEvent.click(within(inspector).getByRole("radio", {name: /débil/i}));

        const inspectorActualizado = document.getElementById("panel-inspector")!;
        const toast = document.querySelector(".toast");
        expect(toast?.textContent).toContain(
            "La entidad necesita tener al menos una relación para poder marcarse como débil."
        );
        expect(elementoEntidad).not.toHaveClass("entidad-debil");
        expect(within(inspectorActualizado).getByRole("radio", {name: /fuerte/i})).toBeChecked();
        expect(within(inspectorActualizado).queryByTitle("Relación identificadora"))
            .not.toBeInTheDocument();
    });
});
