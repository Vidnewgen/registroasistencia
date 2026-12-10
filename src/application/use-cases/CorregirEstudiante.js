import { DomainError } from '../../domain/errors/DomainError.js'
import { Estudiante } from '../../domain/entities/Estudiante.js'

// CU-16 · RF-17: corrige nombres y apellidos; el CI no cambia
export class CorregirEstudiante {
    constructor({ estudianteRepo, cursoRepo, inscripcionRepo }) {
        Object.assign(this, { estudianteRepo, cursoRepo, inscripcionRepo })
    }

    // ¿El estudiante está (o estuvo) inscrito en algún curso del Docente?
    async _esDelDocente(estudianteId, docenteId) {
        const inscripciones = await this.inscripcionRepo.listarPorEstudiante(estudianteId)
        if (!inscripciones.length) return false
        const cursos = await this.cursoRepo.listarPorIds(inscripciones.map((i) => i.cursoId))
        return cursos.some((c) => c.esPropietario(docenteId))
    }

    async ejecutar({ docenteId, estudianteId, nombres, apellidoPaterno, apellidoMaterno }) {
        const actual = await this.estudianteRepo.buscarPorId(estudianteId)
        if (!actual) throw new DomainError('El estudiante no existe')                                     // RN-03
        if (!(await this._esDelDocente(estudianteId, docenteId))) {
            throw new DomainError('Solo puede corregir a estudiantes inscritos en sus cursos')            // RN-14
        }
        const corregido = new Estudiante({                                                                // RN-02
            id: actual.id, codigo: actual.codigo, nombres, apellidoPaterno, apellidoMaterno, usuarioId: actual.usuarioId,
        }).validarNombres()
        return this.estudianteRepo.actualizar(corregido)
    }
}