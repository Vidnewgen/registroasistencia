import { DomainError } from '../errors/DomainError.js'
import { EstadoAsistencia, esEstadoValido } from '../enums/EstadoAsistencia.js'
import { esFechaValida, hoy } from '../fechas.js'

export class Asistencia {
    constructor({ id = null, estudianteId, cursoId, fecha, estado, motivo = null,
        creadoPor = null, creadoEn = null, modificadoPor = null, modificadoEn = null }) {
        if (!esEstadoValido(estado)) throw new DomainError('Estado de asistencia inválido')          // RN-04
        if (!esFechaValida(fecha)) throw new DomainError('La fecha es obligatoria y debe ser válida') // RN-06
        if (fecha > hoy()) throw new DomainError('La fecha no puede ser futura')                      // RN-06
        Object.assign(this, {
            id, estudianteId, cursoId, fecha, estado, motivo,
            creadoPor, creadoEn, modificadoPor, modificadoEn
        })
    }
    esPresente() { return this.estado === EstadoAsistencia.PRESENTE }
    esComputable() { return this.estado !== EstadoAsistencia.JUSTIFICADO }                          // RN-09
    cambiarEstado(nuevo) {                                                                          // RF-08 (fase 2)
        if (!esEstadoValido(nuevo)) throw new DomainError('Estado de asistencia inválido')
        this.estado = nuevo
    }
    justificar(motivo) {                                                                            // RF-18 (fase 3)
        if (this.estado !== EstadoAsistencia.AUSENTE) throw new DomainError('Solo se justifica una ausencia')
        if (!(motivo ?? '').trim()) throw new DomainError('El motivo es obligatorio')
        this.estado = EstadoAsistencia.JUSTIFICADO
        this.motivo = motivo.trim()
    }
}