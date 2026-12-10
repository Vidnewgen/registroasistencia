import { DomainError } from '../../domain/errors/DomainError.js'
import { Asistencia } from '../../domain/entities/Asistencia.js'
import { cursoPropioAbierto } from './_soporte.js'
import { hoy } from '../../domain/fechas.js'

export class RegistrarAsistencia {
    constructor({ estudianteRepo, asistenciaRepo, cursoRepo, inscripcionRepo }) {
        Object.assign(this, { estudianteRepo, asistenciaRepo, cursoRepo, inscripcionRepo })
    }

    // Lista temporal: inscritos activos que aún no tienen registro en la fecha
    async listarPendientes({ docenteId, cursoId, fecha }) {
        await cursoPropioAbierto(this.cursoRepo, cursoId, docenteId)
        const inscritas = await this.inscripcionRepo.listarActivasPorCurso(cursoId)
        const registradas = await this.asistenciaRepo.listarPorSesion(cursoId, fecha)
        const marcados = new Set(registradas.map((a) => a.estudianteId))
        const ids = inscritas.map((i) => i.estudianteId).filter((id) => !marcados.has(id))
        return this.estudianteRepo.buscarPorIds(ids)
    }

    async ejecutar({ docenteId, cursoId, estudianteId, fecha, estado }) {
        const asistencia = new Asistencia({ estudianteId, cursoId, fecha, estado })          // RN-04, RN-06
        if (fecha !== hoy()) throw new DomainError('Solo se puede registrar la asistencia del día de hoy')  // regla del equipo (más estricta que RN-06)
        const curso = await cursoPropioAbierto(this.cursoRepo, cursoId, docenteId)            // RN-07, RN-14, RN-19
        if (!curso.estaVigente(fecha)) throw new DomainError('La fecha está fuera de la vigencia del curso') // RN-06

        const estudiante = await this.estudianteRepo.buscarPorId(estudianteId)
        if (!estudiante) throw new DomainError('El estudiante no existe')                    // RN-03

        const inscripcion = await this.inscripcionRepo.buscar(estudianteId, cursoId)
        if (!inscripcion || !inscripcion.estaActiva()) {
            throw new DomainError('El estudiante no tiene inscripción activa en el curso')     // RN-15
        }
        if (await this.asistenciaRepo.existe(estudianteId, cursoId, fecha)) {
            throw new DomainError('Ya existe un registro para ese estudiante y fecha')         // RN-05
        }
        return this.asistenciaRepo.guardar(asistencia)
    }
}