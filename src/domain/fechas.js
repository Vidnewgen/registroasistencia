// Fecha de hoy en Bolivia (YYYY-MM-DD)
export const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' })

export function esFechaValida(f) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f ?? '')) return false
    const d = new Date(`${f}T00:00:00Z`)
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f
}