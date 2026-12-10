import { DomainError } from '../../domain/errors/DomainError.js'
import { EstadoAsistencia } from '../../domain/enums/EstadoAsistencia.js'
import { ResumenAsistencia } from '../dto/ResumenAsistencia.js'
import { MINIMO_POR_DEFECTO, redondear2, clasificarNivel } from './CalcularPorcentaje.js'

export const SIN_DATOS = 'SIN_DATOS'
const NIVELES = ['NORMAL', 'PRECAUCION', 'CRITICO', SIN_DATOS]
const enRango = (x) => Number.isFinite(x) && x >= 0 && x <= 100

// CU-09 · RF-09 y RF-10: resumen del curso con porcentaje y nivel de cada estudiante inscrito
export class ConsultarResumen {
    constructor({ estudianteRepo, asistenciaRepo, cursoRepo, inscripcionRepo }) {
        Object.assign(this, { estudianteRepo, asistenciaRepo, cursoRepo, inscripcionRepo })
    }

    async ejecutar({ cursoId, minimo = MINIMO_POR_DEFECTO, nivel = null, pctDesde = null, pctHasta = null }) {
        if (!(await this.cursoRepo.buscarPorId(cursoId))) throw new DomainError('El curso no existe')   // RN-07
        if (!enRango(minimo)) throw new DomainError('El mínimo debe estar entre 0 y 100')               // RN-12
        const hayRango = pctDesde !== null || pctHasta !== null
        const desde = pctDesde ?? 0
        const hasta = pctHasta ?? 100
        if (hayRango && (!enRango(desde) || !enRango(hasta) || desde > hasta)) {
            throw new DomainError('El rango de porcentaje debe estar entre 0 y 100 y su inicio no puede superar al fin') // RN-25
        }
        if (nivel && !NIVELES.includes(nivel)) throw new DomainError('Nivel de asistencia inválido')

        const inscritas = await this.inscripcionRepo.listarActivasPorCurso(cursoId)
        if (!inscritas.length) return []
        const estudiantes = await this.estudianteRepo.buscarPorIds(inscritas.map((i) => i.estudianteId))
        const registros = await this.asistenciaRepo.listarPorCurso(cursoId)

        const porEstudiante = new Map()
        for (const r of registros) {
            const lista = porEstudiante.get(r.estudianteId)
            if (lista) lista.push(r)
            else porEstudiante.set(r.estudianteId, [r])
        }

        const filas = estudiantes.map((estudiante) => {
            const lista = porEstudiante.get(estudiante.id) ?? []
            const presentes = lista.filter((r) => r.estado === EstadoAsistencia.PRESENTE).length
            const ausentes = lista.filter((r) => r.estado === EstadoAsistencia.AUSENTE).length
            const justificados = lista.filter((r) => r.estado === EstadoAsistencia.JUSTIFICADO).length
            const computables = lista.length - justificados                                          // RN-09
            const base = { estudiante, presentes, ausentes, justificados, computables }
            if (computables === 0) return new ResumenAsistencia({ ...base, porcentaje: 0, nivel: null, sinDatos: true }) // RN-10
            const porcentaje = redondear2((presentes / computables) * 100)                           // RN-11
            return new ResumenAsistencia({ ...base, porcentaje, nivel: clasificarNivel(porcentaje, minimo), sinDatos: false })
        })

        return filas.filter((f) => {
            if (nivel === SIN_DATOS && !f.sinDatos) return false
            if (nivel && nivel !== SIN_DATOS && f.nivel !== nivel) return false
            if (hayRango && (f.sinDatos || f.porcentaje < desde || f.porcentaje > hasta)) return false // sin datos no tiene porcentaje
            return true
        })
    }
}