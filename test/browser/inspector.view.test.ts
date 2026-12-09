import {beforeEach, describe, expect, it} from "vitest";
import {fireEvent, screen, within} from "@testing-library/dom";
import {init} from "../../src/vista";
import {Entidad} from "../../src/modelo/entidad";
import {coordenada} from "../../src/posicion";
import {Relacion} from "../../src/modelo/relacion";
import {Atributo} from "../../src/modelo/atributo.ts";
import "../../src/style.css";


function getElementoEntidades(): HTMLElement[] {
    return [...document.querySelectorAll<HTMLElement>(".entidad")];
}

function getInputRelaciones(): HTMLInputElement[] {
    return [...document.querySelectorAll<HTMLInputElement>('input[title="Nombre Relacion"]')!];
}

function campoNombreDe(elementoEntidad: HTMLElement): HTMLInputElement {
    return within(elementoEntidad).getByTitle<HTMLInputElement>("Nombre Entidad");
}

function getAtributoVisualDe(elementoEntidad: HTMLElement): HTMLElement[] {
    return within(elementoEntidad).getAllByTitle<HTMLInputElement>("Nombre de atributo").map(i => i.closest('.atributo')!);
}

function getAtributoInputDe(elementoAtributo: HTMLElement): HTMLInputElement {
    return within(elementoAtributo).getByTitle<HTMLInputElement>("Nombre de atributo");
}

function agregarAtributoEn(elementoEntidad: HTMLElement, nombreAtributoNuevo: string): HTMLInputElement {
    const botonAgregarAtributo = within(elementoEntidad).getByTitle<HTMLButtonElement>("Agregar atributo");

    botonAgregarAtributo.click();

    const camposDeAtributos = within(elementoEntidad).getAllByTitle<HTMLInputElement>("Nombre de atributo");
    const nuevoAtributo = camposDeAtributos[camposDeAtributos.length - 1];
    fireEvent.input(nuevoAtributo, { target: { value: nombreAtributoNuevo } });
    return nuevoAtributo;
}

function getInputInspector(): HTMLInputElement {
    const inspector = document.getElementById("panel-inspector");
    if (!inspector) throw new Error("Panel inspector no encontrado");
    return within(inspector).getByTitle<HTMLInputElement>("Nombre Elemento Inspeccionado");
}

function getTítuloInspector(): string {
    const inspector = document.getElementById("panel-inspector");
    if (!inspector) throw new Error("Panel inspector no encontrado");
    return within(inspector).getByTitle<HTMLElement>("Tipo Elemento Inspeccionado").textContent!;
}

function getBotonBorrarInspector(): HTMLButtonElement {
    const inspector = document.getElementById("panel-inspector")!;
    return within(inspector).getByTitle<HTMLButtonElement>("Borrar elemento seleccionado");
}

function elInspectorEstáVisible(): boolean {
    const inspector = document.getElementById("panel-inspector");
    if (!inspector) return false;
    return inspector.style.display === "block";
}


describe("[MER] Inspector de Elementos", () => {
    let elementoRaíz: HTMLElement;
    let entidadPirata: Entidad;
    let entidadBarco: Entidad;
    let relacionNavega: Relacion;
    let atributoNombre: Atributo;

    beforeEach(() => {
        document.body.innerHTML = '';
        elementoRaíz = document.createElement('div');
        document.body.append(elementoRaíz);

        entidadPirata = new Entidad("Pirata", [], coordenada(10, 10));
        entidadBarco = new Entidad("Barco", [], coordenada(300, 10));
        relacionNavega = new Relacion(entidadPirata, entidadBarco, "Navega");
        atributoNombre = entidadPirata.agregarAtributo("Nombre", coordenada(20, 20));

        init(elementoRaíz, [entidadPirata, entidadBarco], [relacionNavega]);

        fireEvent.click(screen.getByRole("button", {name: "MER"}));
    });

    it("Al seleccionar una Entidad el Inspector muestra las propiedades del elemento", () => {
        const [elementoPirata] = getElementoEntidades();
        fireEvent.click(elementoPirata);

        expect(elInspectorEstáVisible()).toBeTruthy();
        expect(getTítuloInspector()).toContain("Entidad");
        expect(getInputInspector().value).toBe("Pirata");
    });

    it("Al seleccionar un Atributo el Inspector muestra las propiedades del elemento", () => {
        const [elementoPirata] = getElementoEntidades();
        const inputAtributo = agregarAtributoEn(elementoPirata, "Parche");

        fireEvent.click(inputAtributo);

        expect(elInspectorEstáVisible()).toBeTruthy();
        expect(getTítuloInspector()).toContain("Atributo");
        expect(getInputInspector().value).toBe("Parche");
    });

    it("Al seleccionar una Relación, el Inspector muestra las propiedades del elemento", () => {
        const [inputRelacion] = getInputRelaciones();
        fireEvent.click(inputRelacion);

        const inspector = document.getElementById("panel-inspector")!;

        expect(elInspectorEstáVisible()).toBeTruthy();
        expect(getTítuloInspector()).toContain("Relaciones");
        expect(getInputInspector().value).toBe("Navega");
        expect(inspector.innerHTML).toContain("Pirata");
        expect(inspector.innerHTML).toContain("Barco");
    });

    it("Al crear una relación, entonces la participación de ambas entidades es la menos restrictiva", () => {
        const [inputRelacion] = getInputRelaciones();
        fireEvent.click(inputRelacion);

        const inspector = document.getElementById("panel-inspector")!;

        const contenedorOrigen = within(inspector).getByRole("group", {name: /Para las instancias de Pirata/i});
        const contenedorDestino = within(inspector).getByRole("group", {name: /Para las instancias de Barco/i});

        const radioParcialOrigen = within(contenedorOrigen).getByRole("radio", {name: /Parcial/i});
        const radioMuchasOrigen = within(contenedorOrigen).getByRole("radio", {name: /Muchas veces/i});

        const radioParcialDestino = within(contenedorDestino).getByRole("radio", {name: /Parcial/i});
        const radioMuchasDestino = within(contenedorDestino).getByRole("radio", {name: /Muchas veces/i});

        expect(radioParcialOrigen).toBeChecked();
        expect(radioMuchasOrigen).toBeChecked();

        expect(radioParcialDestino).toBeChecked();
        expect(radioMuchasDestino).toBeChecked();
    });

    it("Al deseleccionar un elemento, el Inspector se oculta", () => {
        const [elementoPirata] = getElementoEntidades();
        fireEvent.click(elementoPirata);

        fireEvent.keyDown(elementoRaíz, { key: 'Escape' });

        expect(elInspectorEstáVisible()).toBeFalsy;
    });

    it("Al presionar Borrar en el Inspector con un Atributo seleccionado, entonces se borra solo el atributo", () => {
        const [elementoPirata] = getElementoEntidades();
        const inputAtributo = agregarAtributoEn(elementoPirata, "Parche");
        fireEvent.click(inputAtributo);

        fireEvent.click(getBotonBorrarInspector());

        expect(entidadPirata.atributos()).toHaveLength(1);
        expect(elInspectorEstáVisible()).toBeFalsy();
    });

    it("Al presionar Borrar en el Inspector con una Relación seleccionada, entonces se borra la relación", () => {
        const [inputRelacion] = getInputRelaciones();
        fireEvent.click(inputRelacion);

        fireEvent.click(getBotonBorrarInspector());

        expect(getInputRelaciones()).toHaveLength(0);
    });

    it("El botón Borrar del Inspector muestra su atajo de teclado", () => {
        const [elementoPirata] = getElementoEntidades();
        fireEvent.click(elementoPirata);

        expect(getBotonBorrarInspector().textContent).toBe("Borrar (Ctrl+Supr)");
    });

    it("Renombrar Entidad desde el Inspector actualiza la Vista y el Modelo", () => {
        const [elementoPirata] = getElementoEntidades();
        fireEvent.click(elementoPirata);

        const inputInspector = getInputInspector();
        const nuevoNombre = "Capitán";

        fireEvent.input(inputInspector, { target: { value: nuevoNombre } });

        expect(campoNombreDe(elementoPirata).value).toBe(nuevoNombre);
        expect(entidadPirata.nombre()).toBe(nuevoNombre);
        expect(inputInspector.value).toBe(nuevoNombre);
    });

    it("Renombrar Atributo desde el Inspector actualiza la Vista y el Modelo", () => {
        const [elementoPirata] = getElementoEntidades();
        const inputAtributo = agregarAtributoEn(elementoPirata, "Parche");
        fireEvent.click(inputAtributo);
        const posiciónDeAtributoBuscado = entidadPirata.atributos().length - 1;

        const inputInspector = getInputInspector();
        const nuevoNombre = "Garfio";

        fireEvent.input(inputInspector, { target: { value: nuevoNombre } });

        const atributoPirata = entidadPirata.atributos()[posiciónDeAtributoBuscado];

        expect(getAtributoInputDe(getAtributoVisualDe(elementoPirata)[posiciónDeAtributoBuscado]).value).toBe(nuevoNombre);
        expect(atributoPirata.nombre()).toBe(nuevoNombre);
        expect(inputInspector.value).toBe(nuevoNombre);
    });

    it("Renombrar Entidad desde la Figura actualiza el Modelo y el Inspector", () => {
        const [elementoPirata] = getElementoEntidades();
        fireEvent.click(elementoPirata);

        const inputFigura = campoNombreDe(elementoPirata);
        const nuevoNombre = "Marinero";

        fireEvent.input(inputFigura, { target: { value: nuevoNombre } });

        expect(entidadPirata.nombre()).toBe(nuevoNombre);

        expect(getInputInspector().value).toBe(nuevoNombre);
    });

    it("Renombrar Atributo desde la Figura actualiza el Modelo y el Inspector", () => {
        const [elementoPirata] = getElementoEntidades();
        agregarAtributoEn(elementoPirata, "Parche");
        const posiciónDeAtributoBuscado = entidadPirata.atributos().length - 1;
        const elementoAtributoVisual = getAtributoVisualDe(elementoPirata)[posiciónDeAtributoBuscado];
        fireEvent.click(elementoAtributoVisual);

        const inputFigura = getAtributoInputDe(elementoAtributoVisual);
        const nuevoNombre = "Espada";

        fireEvent.input(inputFigura, { target: { value: nuevoNombre } });

        const atributoPirata = entidadPirata.atributos()[posiciónDeAtributoBuscado];

        expect(atributoPirata.nombre()).toBe(nuevoNombre);
        expect(getInputInspector().value).toBe(nuevoNombre);
    });

    it("Cambiar la selección entre tipos de Elementos actualiza correctamente el contenido del inspector", () => {
        const [elementoPirata] = getElementoEntidades();
        const [inputRelacion] = getInputRelaciones();
        fireEvent.click(elementoPirata);

        fireEvent.click(inputRelacion);

        expect(getTítuloInspector()).toContain("Relaciones");
        expect(getInputInspector().value).toBe("Navega");
    });

    it("Se pueden marcar atributos como parte de la clave primaria de una entidad", () => {
        const [elementoPirata] = getElementoEntidades();

        const atributoVisual = getAtributoVisualDe(elementoPirata)[0];
        fireEvent.click(atributoVisual);

        const inspector = document.getElementById("panel-inspector")!;
        const botonPK = within(inspector).getByRole("radio", { name: /clave primaria/i });

        fireEvent.click(botonPK);

        expect(atributoNombre.esPK()).toBeTruthy();
        expect(atributoVisual.classList.contains("atributo-pk")).toBeTruthy();
    });

    it("Se pueden desmarcar atributos como parte de la clave primaria de una entidad", () => {
        const [elementoPirata] = getElementoEntidades();

        const atributoVisual = getAtributoVisualDe(elementoPirata)[0];
        fireEvent.click(atributoVisual);

        const inspector = document.getElementById("panel-inspector")!;
        const botonPK = within(inspector).getByRole("radio", { name: /clave primaria/i });
        const botonSimple = within(inspector).getByRole("radio", { name: /simple/i });

        fireEvent.click(botonPK);
        expect(atributoNombre.esPK()).toBeTruthy();
        expect(atributoVisual.classList.contains("atributo-pk")).toBeTruthy();

        fireEvent.click(botonSimple);
        expect(atributoNombre.esPK()).toBeFalsy();
        expect(atributoVisual.classList.contains("atributo-pk")).toBeFalsy();
    });

    it("Se pueden marcar atributos como multivaluados", () => {
        const [elementoPirata] = getElementoEntidades();

        const atributoVisual = getAtributoVisualDe(elementoPirata)[0];
        fireEvent.click(atributoVisual);

        const inspector = document.getElementById("panel-inspector")!;
        const botonMultivaluado = within(inspector).getByRole("radio", { name: /multivaluado/i });

        fireEvent.click(botonMultivaluado);

        expect(atributoNombre.esMultivaluado()).toBeTruthy();
        expect(atributoVisual.classList.contains("atributo-multivaluado")).toBeTruthy();
    });

    it("Se pueden desmarcar atributos multivaluados", () => {
        const [elementoPirata] = getElementoEntidades();

        const atributoVisual = getAtributoVisualDe(elementoPirata)[0];
        fireEvent.click(atributoVisual);

        const inspector = document.getElementById("panel-inspector")!;
        const botonMultivaluado = within(inspector).getByRole("radio", { name: /multivaluado/i });
        const botonSimple = within(inspector).getByRole("radio", { name: /simple/i });

        fireEvent.click(botonMultivaluado);
        expect(atributoNombre.esMultivaluado()).toBeTruthy();
        expect(atributoVisual.classList.contains("atributo-multivaluado")).toBeTruthy();

        fireEvent.click(botonSimple);
        expect(atributoNombre.esMultivaluado()).toBeFalsy();
        expect(atributoVisual.classList.contains("atributo-multivaluado")).toBeFalsy();
    });

    it("Marcar atributo como PK desmarca multivaluado automáticamente", () => {
        const [elementoPirata] = getElementoEntidades();
        const atributoVisual = getAtributoVisualDe(elementoPirata)[0];
        fireEvent.click(atributoVisual);

        const inspector = document.getElementById("panel-inspector")!;
        const botonMultivaluado = within(inspector).getByRole("radio", { name: /multivaluado/i });
        const botonPK = within(inspector).getByRole("radio", { name: /clave primaria/i });

        fireEvent.click(botonMultivaluado);
        expect(atributoNombre.esMultivaluado()).toBeTruthy();

        fireEvent.click(botonPK);
        expect(atributoNombre.esPK()).toBeTruthy();
        expect(atributoNombre.esMultivaluado()).toBeFalsy();
        expect(atributoVisual.classList.contains("atributo-pk")).toBeTruthy();
        expect(atributoVisual.classList.contains("atributo-multivaluado")).toBeFalsy();
    });

    it("Marcar atributo como multivaluado desmarca PK automáticamente", () => {
        const [elementoPirata] = getElementoEntidades();
        const atributoVisual = getAtributoVisualDe(elementoPirata)[0];
        fireEvent.click(atributoVisual);

        const inspector = document.getElementById("panel-inspector")!;
        const botonMultivaluado = within(inspector).getByRole("radio", { name: /multivaluado/i });
        const botonPK = within(inspector).getByRole("radio", { name: /clave primaria/i });

        fireEvent.click(botonPK);
        expect(atributoNombre.esPK()).toBeTruthy();

        fireEvent.click(botonMultivaluado);
        expect(atributoNombre.esMultivaluado()).toBeTruthy();
        expect(atributoNombre.esPK()).toBeFalsy();
        expect(atributoVisual.classList.contains("atributo-multivaluado")).toBeTruthy();
        expect(atributoVisual.classList.contains("atributo-pk")).toBeFalsy();
    });

    it("Al seleccionar una relación débil, el inspector muestra los controles correctos", () => {
        const relacionDebil = new Relacion(entidadPirata, entidadBarco, "Depende", ['1','1'], ['0','N'], undefined, 'débil');
        entidadPirata.marcarComoDebil();

        document.body.innerHTML = '';
        elementoRaíz = document.createElement('div');
        document.body.append(elementoRaíz);
        init(elementoRaíz, [entidadPirata, entidadBarco], [relacionDebil]);

        const [inputRelacion] = getInputRelaciones();
        fireEvent.click(inputRelacion);

        const inspector = document.getElementById("panel-inspector")!;
        const botonDebil = within(inspector).getByText("Débil") as HTMLButtonElement;

        expect(botonDebil).toBeInTheDocument();
        expect(relacionDebil.esDebil()).toBe(true);
    });

    it("Al cambiar una relación de fuerte a débil desde el inspector, la entidad origen se marca como débil", () => {
        const [inputRelacion] = getInputRelaciones();
        fireEvent.click(inputRelacion);

        const inspector = document.getElementById("panel-inspector")!;
        const botonDebil = within(inspector).getByText("Débil") as HTMLButtonElement;

        expect(relacionNavega.esDebil()).toBe(false);
        expect(entidadPirata.esDebil()).toBe(false);

        fireEvent.click(botonDebil);

        expect(relacionNavega.esDebil()).toBe(true);
        expect(entidadPirata.esDebil()).toBe(true);
    });

    it("Al cambiar una relación de débil a fuerte, la entidad origen se marca como fuerte si no tiene otras relaciones débiles", () => {
        const relacionDebil = new Relacion(entidadPirata, entidadBarco, "Depende", ['1','1'], ['0','N'], undefined, 'débil');
        entidadPirata.marcarComoDebil();

        document.body.innerHTML = '';
        elementoRaíz = document.createElement('div');
        document.body.append(elementoRaíz);
        init(elementoRaíz, [entidadPirata, entidadBarco], [relacionDebil]);

        const [inputRelacion] = getInputRelaciones();
        fireEvent.click(inputRelacion);

        const inspector = document.getElementById("panel-inspector")!;
        const botonFuerte = within(inspector).getByText("Fuerte") as HTMLButtonElement;

        expect(relacionDebil.esDebil()).toBe(true);

        fireEvent.click(botonFuerte);

        expect(relacionDebil.esDebil()).toBe(false);
        expect(entidadPirata.esDebil()).toBe(false);
    });

    it("Al intentar crear una relación débil que crearía un ciclo, se muestra un error", () => {
        const entidadNaruto = new Entidad("Naruto", [], coordenada(100, 100));
        const entidadSasuke = new Entidad("Sasuke", [], coordenada(300, 100));
        const entidadSakura = new Entidad("Sakura", [], coordenada(500, 100));

        const relEquipo7A = new Relacion(entidadSasuke, entidadNaruto, "Equipo7A", ['1','1'], ['0','N'], undefined, 'débil');
        const relEquipo7B = new Relacion(entidadSakura, entidadSasuke, "Equipo7B", ['1','1'], ['0','N'], undefined, 'débil');
        const relRival = new Relacion(entidadNaruto, entidadSakura, "Rival");

        entidadSasuke.marcarComoDebil();
        entidadSakura.marcarComoDebil();

        document.body.innerHTML = '';
        elementoRaíz = document.createElement('div');
        document.body.append(elementoRaíz);
        init(elementoRaíz, [entidadNaruto, entidadSasuke, entidadSakura], [relEquipo7A, relEquipo7B, relRival]);

        const inputRelaciones = getInputRelaciones();
        const inputRelacionRival = inputRelaciones.find(input => input.value === "Rival")!;
        fireEvent.click(inputRelacionRival);

        const inspector = document.getElementById("panel-inspector")!;
        const botonDebil = within(inspector).getByText("Débil") as HTMLButtonElement;

        fireEvent.click(botonDebil);


        const toast = document.querySelector('.toast');
        expect(relRival.esDebil()).toBeFalsy();
        expect(toast).toBeInTheDocument();
        expect(toast?.textContent).toContain("Ciclo de relaciones débiles no permitido");
    });

    it("Permite seguir cambiando el tipo de una relación después de convertir en débil y fuerte varias veces una relación", () => {
        const cliente = new Entidad("Cliente", [], coordenada(100, 100));
        const pedido = new Entidad("Pedido", [], coordenada(300, 100));
        const producto = new Entidad("Producto", [], coordenada(500, 100));
        const realiza = new Relacion(pedido, cliente, "REALIZA", ['1', '1'], ['0', 'N'], undefined, 'débil');
        const contiene = new Relacion(pedido, producto, "CONTIENE");
        pedido.marcarComoDebil();

        document.body.innerHTML = "";
        elementoRaíz = document.createElement("div");
        document.body.append(elementoRaíz);
        init(elementoRaíz, [cliente, pedido, producto], [realiza, contiene]);

        fireEvent.click(screen.getByRole("button", {name: "MER"}));

        const inputContiene = getInputRelaciones().find(input => input.value === "CONTIENE")!;
        fireEvent.click(inputContiene);
        fireEvent.click(within(document.getElementById("panel-inspector")!)
            .getByRole("radio", {name: /débil/i}));

        let inspector = document.getElementById("panel-inspector")!;
        fireEvent.click(within(inspector).getByRole("radio", {name: /fuerte/i}));
        fireEvent.click(within(inspector).getByRole("radio", {name: /débil/i}));

        inspector = document.getElementById("panel-inspector")!;
        expect(within(inspector).getByRole("radio", {name: /débil/i})).toBeChecked();
        expect(within(inspector).getByText(/para su identificación/i)).toBeInTheDocument();
        expect(document.querySelector(".toast")).not.toBeInTheDocument();
    });
});