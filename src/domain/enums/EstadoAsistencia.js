export const EstadoAsistencia = Object.freeze({
    PRESENTE: 'PRESENTE', AUSENTE: 'AUSENTE', JUSTIFICADO: 'JUSTIFICADO',
})
export const esEstadoValido = (e) => Object.values(EstadoAsistencia).includes(e)