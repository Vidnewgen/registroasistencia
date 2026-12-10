import { DomainError } from '../../domain/errors/DomainError.js'

const norm = (s) => (s ?? '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// CU-10 · RF-11: búsqueda por CI o por nombre, sin distinguir mayúsculas ni tildes
export class BuscarEstudiantes {
    constructor({ estudianteRepo, inscripcionRepo }) {
        Object.assign(this, { estudianteRepo, inscripcionRepo })
    }

    // Filtro inmediato sobre una lista ya cargada: todas las palabras deben coincidir
    filtrar(estudiantes, texto) {
        const palabras = norm(texto).split(/\s+/).filter(Boolean)
        if (!palabras.length) return estudiantes
        return estudiantes.filter((e) => {
            const base = norm(`${e.codigo} ${e.nombreCompleto}`)
            return palabras.every((p) => base.includes(p))
        })
    }

    // Búsqueda completa entre los inscritos activos de un curso
    async ejecutar({ cursoId, texto }) {
        if (!(texto ?? '').trim()) throw new DomainError('Ingrese un texto para buscar')
        const inscritas = await this.inscripcionRepo.listarActivasPorCurso(cursoId)
        const estudiantes = await this.estudianteRepo.buscarPorIds(inscritas.map((i) => i.estudianteId))
        return this.filtrar(estudiantes, texto)
    }
}