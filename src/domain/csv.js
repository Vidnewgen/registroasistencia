// Utilidades de CSV (RN-24): UTF-8 con BOM para que Excel respete las tildes
export const SEPARADOR = ';' // Excel en español (es-BO) usa «;» como separador de lista
export const DECIMAL = ','   // y «,» como separador decimal

const PELIGROSA = /^[=+\-@\t\r]/
const NUMERO = /^-?\d+([.,]\d+)?$/

// Escapa una celda y evita que Excel la interprete como fórmula
export function celdaCsv(valor) {
    let t = valor === null || valor === undefined ? '' : String(valor)
    if (PELIGROSA.test(t) && !NUMERO.test(t)) t = `'${t}`
    return t.includes(SEPARADOR) || /["\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}

export const decimal = (n) => Number(n).toFixed(2).replace('.', DECIMAL)

export function aCsv(encabezados, filas) {
    const linea = (celdas) => celdas.map(celdaCsv).join(SEPARADOR)
    return '\uFEFF' + [linea(encabezados), ...filas.map(linea)].join('\r\n') + '\r\n'
}