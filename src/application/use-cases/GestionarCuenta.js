import { DomainError } from '../../domain/errors/DomainError.js'
import { Docente } from '../../domain/entities/Docente.js'
import { normalizarCarnet } from '../../domain/texto.js'
import { exigirFormato } from '../../domain/validaciones.js'

export class GestionarCuenta {
    constructor({ auth }) { this.auth = auth }

    async crearCuentaDocente({ correo, password, nombre, ru, telefono }) {
        new Docente({ nombre, ru, telefono, correo }).validarFormato()                 // RN-22
        if ((password ?? '').length < 6) throw new DomainError('La contraseña debe tener al menos 6 caracteres')
        return this.auth.registrarDocente({ correo, password, nombre, ru, telefono })
    }

    async crearCuentaEstudiante({ correo, password, codigo }) {
        const carnet = normalizarCarnet(codigo)
        if (!carnet) throw new DomainError('El carnet de identidad es obligatorio')
        exigirFormato('carnet', carnet)
        if (!/^\S+@\S+\.\S+$/.test(correo ?? '')) throw new DomainError('El correo no es válido')
        if ((password ?? '').length < 6) throw new DomainError('La contraseña debe tener al menos 6 caracteres')
        return this.auth.registrarEstudiante({ correo, password, codigo: carnet })   // RN-23
    }

    iniciarSesion(correo, password) { return this.auth.iniciarSesion(correo, password) }
    cerrarSesion() { return this.auth.cerrarSesion() }
    sesionActual() { return this.auth.usuarioActual() }
}