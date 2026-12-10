import { DomainError } from '../../domain/errors/DomainError.js'
import { aCsv, decimal } from '../../domain/csv.js'
import { hoy } from '../../domain/fechas.js'
import { MINIMO_POR_DEFECTO } from './CalcularPorcentaje.js'

const fmt = (f) => f.split('-').reverse().join('/')
const NIVEL = { NORMAL: 'Normal', PRECAUCION: 'Precaución', CRITICO: 'Crítico' }
const slug = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()

// CU-15 · RF-16: CSV con los mismos datos que muestra la pantalla (RN-24)
export class ExportarCsv {
    constructor({ estudianteRepo, asistenciaRepo, cursoRepo, consultarResumen }) {
        Object.assign(this, { estudianteRepo, asistenciaRepo, cursoRepo, consultarResumen })
    }

    async historial({ cursoId, estudianteId, desde = null, hasta = null, estado = null }) {
        if (desde && hasta && desde > hasta) throw new DomainError('El inicio del rango no puede ser posterior al fin') // RN-25
        if (!(await this.cursoRepo.buscarPorId(cursoId))) throw new DomainError('El curso no existe')                  // RN-07
        const estudiante = await this.estudianteRepo.buscarPorId(estudianteId)
        if (!estudiante) throw new DomainError('El estudiante no existe')                                               // RN-03

        let registros = await this.asistenciaRepo.listarPorEstudiante(estudianteId, cursoId, { desde, hasta })
        if (estado) registros = registros.filter((r) => r.estado === estado)
        if (!registros.length) throw new DomainError('No hay datos para exportar')
        registros = [...registros].sort((a, b) => b.fecha.localeCompare(a.fecha))                                       // RN-08

        const contenido = aCsv(
            ['Fecha', 'CI', 'Estudiante', 'Estado', 'Motivo'],
            registros.map((r) => [fmt(r.fecha), estudiante.codigo, estudiante.nombreCompleto, r.estado, r.motivo ?? '']),
        )
        return { nombreArchivo: `historial-${slug(estudiante.codigo)}-${hoy()}.csv`, contenido }
    }

    async resumen({ cursoId, minimo = MINIMO_POR_DEFECTO, nivel = null, pctDesde = null, pctHasta = null }) {
        const curso = await this.cursoRepo.buscarPorId(cursoId)
        if (!curso) throw new DomainError('El curso no existe')                                                         // RN-07
        const filas = await this.consultarResumen.ejecutar({ cursoId, minimo, nivel, pctDesde, pctHasta })
        if (!filas.length) throw new DomainError('No hay datos para exportar')

        const contenido = aCsv(
            ['CI', 'Estudiante', 'Presentes', 'Ausentes', 'Justificados', 'Sesiones computables', 'Porcentaje', 'Nivel'],
            filas.map((f) => [
                f.estudiante.codigo, f.estudiante.nombreCompleto, f.presentes, f.ausentes, f.justificados, f.computables,
                f.sinDatos ? 'Sin datos' : decimal(f.porcentaje), f.sinDatos ? '—' : NIVEL[f.nivel],
            ]),
        )
        const sufijo = slug(`${curso.gestion}${curso.paralelo ? '-' + curso.paralelo : ''}`)
        return { nombreArchivo: `resumen-${sufijo}-${hoy()}.csv`, contenido }
    }
}