import { DomainError } from '../../domain/errors/DomainError.js'
import { EstadoAsistencia } from '../../domain/enums/EstadoAsistencia.js'
import { NivelAsistencia } from '../../domain/enums/NivelAsistencia.js'
import { ResultadoPorcentaje } from '../dto/ResultadoPorcentaje.js'

export const MINIMO_POR_DEFECTO = 75
export const MARGEN = 10

export const redondear2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100        // RN-11 (half-up)

export function clasificarNivel(porcentaje, minimo) {                                // RN-12
    if (porcentaje >= minimo) return NivelAsistencia.NORMAL
    if (porcentaje >= Math.max(0, minimo - MARGEN)) return NivelAsistencia.PRECAUCION
    return NivelAsistencia.CRITICO
}

export class CalcularPorcentaje {
    constructor({ estudianteRepo, asistenciaRepo, cursoRepo }) {
        Object.assign(this, { estudianteRepo, asistenciaRepo, cursoRepo })
    }

    async ejecutar({ cursoId, estudianteId, minimo = MINIMO_POR_DEFECTO }) {
        if (!(await this.cursoRepo.buscarPorId(cursoId))) throw new DomainError('El curso no existe')               // RN-07
        if (!(await this.estudianteRepo.buscarPorId(estudianteId))) throw new DomainError('El estudiante no existe') // RN-03
        if (!(minimo >= 0 && minimo <= 100)) throw new DomainError('El mínimo debe estar entre 0 y 100')            // RN-12

        const registros = await this.asistenciaRepo.listarPorEstudiante(estudianteId, cursoId, {})
        const justificados = registros.filter((r) => r.estado === EstadoAsistencia.JUSTIFICADO).length
        const presentes = registros.filter((r) => r.esPresente()).length
        const computables = registros.length - justificados                                                          // RN-09

        if (computables === 0) {                                                                                     // RN-10
            return new ResultadoPorcentaje({ porcentaje: 0, presentes, computables, minimo, sinDatos: true, nivel: null })
        }
        const porcentaje = redondear2((presentes / computables) * 100)
        return new ResultadoPorcentaje({
            porcentaje, presentes, computables, minimo, sinDatos: false,
            nivel: clasificarNivel(porcentaje, minimo)
        })
    }
}