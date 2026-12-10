import { DomainError } from '../../domain/errors/DomainError.js'
import { Curso } from '../../domain/entities/Curso.js'

export class RegistrarCurso {
    constructor({ materiaRepo, cursoRepo }) { Object.assign(this, { materiaRepo, cursoRepo }) }

    listarCatalogo() { return this.materiaRepo.listar() }
    listarMisCursos(docenteId) { return this.cursoRepo.listarPorDocente(docenteId) }

    async ejecutar({ docenteId, materiaId, paralelo, gestion, fechaInicio, fechaFin }) {
        const curso = new Curso({ materiaId, docenteId, paralelo, gestion, fechaInicio, fechaFin }).validarParalelo()   // RN-13
        if (!(await this.materiaRepo.buscarPorId(materiaId))) throw new DomainError('La materia no está en el catálogo')
        if (await this.cursoRepo.existeDuplicado(curso)) throw new DomainError('Ya tiene ese curso con la misma materia, paralelo y gestión')
        return this.cursoRepo.guardar(curso)
    }
}