import { DomainError } from '../../domain/errors/DomainError.js'
import { hoy } from '../../domain/fechas.js'
import { cursoPropioAbierto } from './_soporte.js'

// CU-07 · RF-07 (opcional): baja lógica, la inscripción no se borra
export class RetirarEstudiante {
    constructor({ estudianteRepo, cursoRepo, inscripcionRepo }) {
        Object.assign(this, { estudianteRepo, cursoRepo, inscripcionRepo })
    }

    async ejecutar({ docenteId, cursoId, estudianteId }) {
        await cursoPropioAbierto(this.cursoRepo, cursoId, docenteId)                        // RN-07, RN-14, RN-19
        if (!(await this.estudianteRepo.buscarPorId(estudianteId))) throw new DomainError('El estudiante no existe') // RN-03
        const inscripcion = await this.inscripcionRepo.buscar(estudianteId, cursoId)
        if (!inscripcion || !inscripcion.estaActiva()) {
            throw new DomainError('El estudiante no tiene inscripción activa en el curso')  // RN-15
        }
        inscripcion.retirar(hoy())                                                          // RN-16
        return this.inscripcionRepo.actualizar(inscripcion)
    }
}