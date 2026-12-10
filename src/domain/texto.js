// Carnet de identidad: sin espacios y en mayúsculas (ej. "1234567-1A")
export const normalizarCarnet = (v) => (v ?? '').toString().replace(/\s+/g, '').toUpperCase()

// Comparación de textos sin tildes, sin mayúsculas y sin espacios repetidos
export const mismoTexto = (a, b) => {
    const n = (s) => (s ?? '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ').trim().toLowerCase()
    return n(a) === n(b)
}