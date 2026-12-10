import { DomainError } from '../../domain/errors/DomainError.js'

const MENSAJES = {
    '23505': 'Ya existe un registro con esos datos',
    '23503': 'Referencia inexistente (por ejemplo, el estudiante no está inscrito)',
    '23514': 'Dato fuera de lo permitido',
    '42501': 'No tiene permiso para esta operación',
}
export function traducir(error) {
    if (error.code === 'P0001') return new DomainError(error.message)   // reglas lanzadas por los triggers
    return new DomainError(MENSAJES[error.code] ?? error.message)
}