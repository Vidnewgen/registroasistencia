import { DomainError } from '../../domain/errors/DomainError.js'

// Curso existente, del Docente y abierto (RN-07, RN-14, RN-19)
export async function cursoPropioAbierto(cursoRepo, cursoId, docenteId) {
    const curso = await cursoRepo.buscarPorId(cursoId)
    if (!curso) throw new DomainError('El curso no existe')
    if (!curso.esPropietario(docenteId)) throw new DomainError('El curso no pertenece al Docente')
    if (curso.cerrado) throw new DomainError('El curso está cerrado')
    return curso
}