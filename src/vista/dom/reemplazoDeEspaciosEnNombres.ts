export class ReemplazoDeEspaciosEnNombres {
    constructor(private readonly elementoRaíz: HTMLElement) {}

    activar(): void {
        this.elementoRaíz.addEventListener("beforeinput", (evento: InputEvent) => this._alEscribir(evento));
        this.elementoRaíz.addEventListener("paste", (evento: ClipboardEvent) => this._alPegar(evento));
    }

    private _alEscribir(evento: InputEvent): void {
        if (!this._esCampoDeTexto(evento.target) || !this._tieneEspacios(evento.data)) return;
        evento.preventDefault();
        this._pegarEn(evento.target, evento.data!);
    }

    private _alPegar(evento: ClipboardEvent): void {
        if (!this._esCampoDeTexto(evento.target)) return;
        evento.preventDefault();
        this._pegarEn(evento.target, evento.clipboardData?.getData("text") ?? "");
    }

    private _esCampoDeTexto(elemento: EventTarget | null): elemento is HTMLInputElement {
        return elemento instanceof HTMLInputElement;
    }

    private _tieneEspacios(texto: string | null): boolean {
        return /\s/.test(texto ?? "");
    }

    private _pegarEn(campo: HTMLInputElement, texto: string): void {
        campo.setRangeText(texto.replace(/\s/g, "_"), campo.selectionStart ?? 0, campo.selectionEnd ?? 0, "end");
        campo.dispatchEvent(new Event("input", {bubbles: true}));
    }
}
