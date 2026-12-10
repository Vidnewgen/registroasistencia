import { DomainError } from '../../domain/errors/DomainError.js'

export class ConsultarHistorial {
    constructor({ estudianteRepo, asistenciaRepo, cursoRepo, inscripcionRepo }) {
        Object.assign(this, { estudianteRepo, asistenciaRepo, cursoRepo, inscripcionRepo })
    }

    cursosVisibles() { return this.cursoRepo.listarVisibles() }

    async estudiantesDelCurso(cursoId) {
        const inscritas = await this.inscripcionRepo.listarActivasPorCurso(cursoId)
        return this.estudianteRepo.buscarPorIds(inscritas.map((i) => i.estudianteId))
    }

    // Por estudiante (con rango opcional) o por sesión (fecha)
    async ejecutar({ cursoId, estudianteId = null, fecha = null, desde = null, hasta = null }) {
        if (!(await this.cursoRepo.buscarPorId(cursoId))) throw new DomainError('El curso no existe')      // RN-07
        if (desde && hasta && desde > hasta) throw new DomainError('El inicio del rango no puede ser posterior al fin') // RN-08

        let registros
        if (estudianteId) {
            if (!(await this.estudianteRepo.buscarPorId(estudianteId))) throw new DomainError('El estudiante no existe') // RN-03
            registros = await this.asistenciaRepo.listarPorEstudiante(estudianteId, cursoId, { desde, hasta })
        } else {
            if (!fecha) throw new DomainError('Indique un estudiante o la fecha de la sesión')
            registros = await this.asistenciaRepo.listarPorSesion(cursoId, fecha)
        }
        return [...registros].sort((a, b) => b.fecha.localeCompare(a.fecha))                                 // RN-08
    }
}