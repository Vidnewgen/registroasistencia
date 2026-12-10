import { DomainError } from '../../domain/errors/DomainError.js'
import { Docente } from '../../domain/entities/Docente.js'

export class GestionarPerfil {
    constructor({ auth, docenteRepo }) { Object.assign(this, { auth, docenteRepo }) }

    async _sesion() {
        const u = await this.auth.usuarioActual()
        if (!u) throw new DomainError('Debe iniciar sesión')                                      // RN-17
        return u
    }

    // Usuario con sesión y, si es Docente, su perfil
    async obtener() {
        const usuario = await this._sesion()
        const docente = usuario.rol === 'docente' ? await this.docenteRepo.buscarPorId(usuario.id) : null
        return { usuario, docente }
    }

    // RF-14: nombre, RU, teléfono y correo
    async actualizarDatos({ nombre, ru, telefono, correo }) {
        const u = await this._sesion()
        if (u.rol !== 'docente') throw new DomainError('Solo el Docente edita estos datos')
        const docente = new Docente({ id: u.id, nombre, ru, telefono, correo: u.correo }).validarFormato() // RN-22
        const nuevoCorreo = (correo ?? '').trim().toLowerCase()
        if (!/^\S+@\S+\.\S+$/.test(nuevoCorreo)) throw new DomainError('El correo no es válido')  // RN-22

        let correoPendiente = null
        if (nuevoCorreo !== (u.correo ?? '').toLowerCase()) {                                      // primero lo que puede fallar (correo repetido)
            await this.auth.cambiarCorreo(nuevoCorreo)
            correoPendiente = nuevoCorreo
        }
        const guardado = await this.docenteRepo.actualizar(docente)
        await this.auth.actualizarDatos({ nombre: guardado.nombre, ru: guardado.ru, telefono: guardado.telefono ?? '' })
        return { docente: guardado, correoPendiente }
    }

    async cambiarPassword({ nueva, confirmacion }) {
        await this._sesion()
        if ((nueva ?? '').length < 6) throw new DomainError('La contraseña debe tener al menos 6 caracteres')
        if (nueva !== confirmacion) throw new DomainError('La confirmación no coincide con la nueva contraseña')
        return this.auth.cambiarPassword(nueva)
    }
}