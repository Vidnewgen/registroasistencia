import { DomainError } from '../../domain/errors/DomainError.js'

export class CerrarCurso {
    constructor({ cursoRepo }) { this.cursoRepo = cursoRepo }

    async ejecutar({ docenteId, cursoId }) {
        const curso = await this.cursoRepo.buscarPorId(cursoId)                                          // RN-07
        if (!curso) throw new DomainError('El curso no existe')
        if (!curso.esPropietario(docenteId)) throw new DomainError('El curso no pertenece al Docente')  // RN-14
        curso.cerrar()                                                                                   // RN-19 (definitivo)
        return this.cursoRepo.actualizar(curso)
    }
}