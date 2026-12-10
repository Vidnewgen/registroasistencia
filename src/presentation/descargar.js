// Descarga un texto como archivo (usado por la exportación a CSV)
export function descargarArchivo(nombre, contenido, tipo = 'text/csv;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}