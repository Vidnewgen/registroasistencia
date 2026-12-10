import { DomainError } from '../../domain/errors/DomainError.js'
import { Estudiante } from '../../domain/entities/Estudiante.js'
import { Inscripcion } from '../../domain/entities/Inscripcion.js'
import { normalizarCarnet, mismoTexto } from '../../domain/texto.js'
import { cursoPropioAbierto } from './_soporte.js'

const mismosDatos = (a, b) =>
    mismoTexto(a.nombres, b.nombres) &&
    mismoTexto(a.apellidoPaterno, b.apellidoPaterno) &&
    mismoTexto(a.apellidoMaterno, b.apellidoMaterno)

export class RegistrarEstudiante {
    constructor({ estudianteRepo, cursoRepo, inscripcionRepo }) {
        Object.assign(this, { estudianteRepo, cursoRepo, inscripcionRepo })
    }

    // Para autocompletar el formulario: ¿el carnet ya está registrado?
    buscarPorCarnet(codigo) {
        const carnet = normalizarCarnet(codigo)
        return carnet ? this.estudianteRepo.buscarPorCodigo(carnet) : Promise.resolve(null)
    }

    async ejecutar({ docenteId, cursoId, codigo, nombres, apellidoPaterno, apellidoMaterno }) {
        const candidato = new Estudiante({ codigo, nombres, apellidoPaterno, apellidoMaterno })   // RN-01, RN-02
            .validarCarnet().validarNombres()
        await cursoPropioAbierto(this.cursoRepo, cursoId, docenteId)                              // RN-14, RN-19

        let estudiante = await this.estudianteRepo.buscarPorCodigo(candidato.codigo)
        if (!estudiante) {
            estudiante = await this.estudianteRepo.guardar(candidato)                             // carnet nuevo → estudiante nuevo
        } else if (!mismosDatos(estudiante, candidato)) {
            throw new DomainError(`El carnet ${candidato.codigo} ya está registrado a nombre de ${estudiante.nombreCompleto}. Verifique el número.`)
        }

        let inscripcion = await this.inscripcionRepo.buscar(estudiante.id, cursoId)
        if (!inscripcion) {
            inscripcion = await this.inscripcionRepo.guardar(new Inscripcion({ estudianteId: estudiante.id, cursoId }))
        } else if (inscripcion.estaActiva()) {
            throw new DomainError('El estudiante ya está inscrito en este curso')                 // RN-15
        } else {
            inscripcion.reactivar()                                                               // RN-16
            inscripcion = await this.inscripcionRepo.actualizar(inscripcion)
        }
        return { estudiante, inscripcion }
    }
}