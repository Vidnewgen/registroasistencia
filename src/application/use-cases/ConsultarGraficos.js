import { DomainError } from '../../domain/errors/DomainError.js'
import { EstadoAsistencia } from '../../domain/enums/EstadoAsistencia.js'
import { MINIMO_POR_DEFECTO, redondear2 } from './CalcularPorcentaje.js'
import { SIN_DATOS } from './ConsultarResumen.js'

// CU-14 · RF-15: datos para los gráficos de evolución y de distribución por niveles
export class ConsultarGraficos {
    constructor({ estudianteRepo, asistenciaRepo, cursoRepo, consultarResumen }) {
        Object.assign(this, { estudianteRepo, asistenciaRepo, cursoRepo, consultarResumen })
    }

    // Porcentaje acumulado sesión a sesión (mismas reglas RN-09 a RN-11)
    async evolucion({ cursoId, estudianteId, minimo = MINIMO_POR_DEFECTO }) {
        if (!(await this.cursoRepo.buscarPorId(cursoId))) throw new DomainError('El curso no existe')               // RN-07
        const estudiante = await this.estudianteRepo.buscarPorId(estudianteId)
        if (!estudiante) throw new DomainError('El estudiante no existe')                                            // RN-03
        if (!(minimo >= 0 && minimo <= 100)) throw new DomainError('El mínimo debe estar entre 0 y 100')            // RN-12

        const registros = (await this.asistenciaRepo.listarPorEstudiante(estudianteId, cursoId, {}))
            .sort((a, b) => a.fecha.localeCompare(b.fecha))
        let presentes = 0
        let computables = 0
        const puntos = registros.map((r) => {
            if (r.estado !== EstadoAsistencia.JUSTIFICADO) {
                computables++
                if (r.esPresente()) presentes++
            }
            return {
                fecha: r.fecha, estado: r.estado,
                porcentaje: computables ? redondear2((presentes / computables) * 100) : null,
            }
        })
        return { estudiante, minimo, puntos }
    }

    // Cantidad de estudiantes por nivel (más «sin datos»)
    async distribucion({ cursoId, minimo = MINIMO_POR_DEFECTO }) {
        const filas = await this.consultarResumen.ejecutar({ cursoId, minimo })
        const conteo = { NORMAL: 0, PRECAUCION: 0, CRITICO: 0, [SIN_DATOS]: 0 }
        for (const f of filas) conteo[f.sinDatos ? SIN_DATOS : f.nivel]++
        return { total: filas.length, conteo, minimo }
    }
}