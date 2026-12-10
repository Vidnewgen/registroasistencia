import { DomainError } from '../errors/DomainError.js'

export class Inscripcion {
    constructor({ id = null, estudianteId, cursoId, activa = true, fechaAlta = null, fechaBaja = null }) {
        Object.assign(this, { id, estudianteId, cursoId, activa, fechaAlta, fechaBaja })
    }
    estaActiva() { return this.activa }
    retirar(fecha) {                                                                                 // RN-16
        if (!this.activa) throw new DomainError('La inscripción ya está inactiva')
        this.activa = false
        this.fechaBaja = fecha
    }
    reactivar() { this.activa = true; this.fechaBaja = null }                                        // RN-16
}