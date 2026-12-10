import { PATRONES, MENSAJES } from '../../domain/validaciones.js'

// v-filtro="'nombre' | 'digitos' | 'telefono' | 'carnet' | 'paralelo' | 'entero'"
// Quita al escribir (o pegar) los caracteres no permitidos y pone `pattern`/`title` para que el
// navegador marque el campo con el estilo :user-invalid que ya existe en main.css.
const LIMPIEZA = {
    nombre: (v) => v.replace(/[^\p{L}\p{M}' -]/gu, '').replace(/^[^\p{L}]+/u, ''),
    digitos: (v) => v.replace(/\D/g, ''),
    telefono: (v) => v.replace(/\D/g, ''),
    carnet: (v) => v.toUpperCase().replace(/[^0-9A-Z-]/g, ''),
    paralelo: (v) => v.replace(/[^A-Za-z0-9]/g, ''),
}

// Teclas que un <input type="number"> deja escribir pero que no son un entero positivo
const NO_ENTERO = new Set(['-', '+', 'e', 'E', '.', ','])

function limpiarAlEscribir(e) {
    const el = e.target
    if (e.isComposing || el.composing) return
    const antes = el.value
    const despues = LIMPIEZA[el._filtro](antes)
    if (despues === antes) return
    const cursor = Math.max(0, (el.selectionStart ?? despues.length) - (antes.length - despues.length))
    el.value = despues
    el.setSelectionRange?.(cursor, cursor)
    el.dispatchEvent(new Event('input', { bubbles: true }))   // v-model recibe el valor limpio
}

const bloquearTecla = (e) => { if (NO_ENTERO.has(e.key)) e.preventDefault() }
const bloquearPegado = (e) => {
    if (!/^\d+$/.test(e.clipboardData?.getData('text').trim() ?? '')) e.preventDefault()
}

export const filtro = {
    mounted(el, { value: tipo }) {
        if (tipo === 'entero') {
            el.addEventListener('keydown', bloquearTecla)
            el.addEventListener('paste', bloquearPegado)
            el.addEventListener('drop', (e) => e.preventDefault())
            return
        }
        el._filtro = tipo
        if (!el.hasAttribute('pattern')) el.setAttribute('pattern', PATRONES[tipo])
        if (!el.hasAttribute('title')) el.setAttribute('title', MENSAJES[tipo])
        if (tipo !== 'nombre' && tipo !== 'paralelo') el.setAttribute('inputmode', tipo === 'carnet' ? 'text' : 'numeric')
        el.addEventListener('input', limpiarAlEscribir)
    },
}
