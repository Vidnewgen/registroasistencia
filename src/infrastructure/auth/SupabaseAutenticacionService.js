import { supabase } from '../supabase/client.js'
import { DomainError } from '../../domain/errors/DomainError.js'
import { AutenticacionService } from '../../application/ports/contratos.js'

export class SupabaseAutenticacionService extends AutenticacionService {
    async registrarDocente({ correo, password, nombre, ru, telefono }) {
        const { data, error } = await supabase.auth.signUp({
            email: correo, password,
            options: { data: { rol: 'docente', nombre, ru, telefono: telefono ?? '' } },
        })
        if (error) throw new DomainError(error.message)
        return { requiereConfirmacion: !data.session }
    }
    async registrarEstudiante({ correo, password, codigo }) {
        const { data, error } = await supabase.auth.signUp({
            email: correo, password, options: { data: { rol: 'estudiante', codigo } },
        })
        if (error) throw new DomainError('No se pudo crear la cuenta: verifique que el código esté registrado y no tenga cuenta')
        return { requiereConfirmacion: !data.session }
    }
    async iniciarSesion(correo, password) {
        const { error } = await supabase.auth.signInWithPassword({ email: correo, password })
        if (error) throw new DomainError('Correo o contraseña incorrectos')
    }
    async cerrarSesion() { await supabase.auth.signOut() }
    async usuarioActual() {
        const { data } = await supabase.auth.getSession()
        const u = data.session?.user
        if (!u) return null
        return { id: u.id, correo: u.email, rol: u.user_metadata?.rol ?? null, nombre: u.user_metadata?.nombre ?? null }
    }
    async cambiarPassword(nueva) {
        const { error } = await supabase.auth.updateUser({ password: nueva })
        if (error) throw new DomainError(error.message)
    }
    async actualizarDatos(datos) {
        const { error } = await supabase.auth.updateUser({ data: datos })
        if (error) throw new DomainError(error.message)
    }
    async cambiarCorreo(correo) {
        const { error } = await supabase.auth.updateUser({ email: correo })
        if (error) {
            if (/already|registered|exists/i.test(error.message)) throw new DomainError('Ese correo ya está en uso')
            throw new DomainError(error.message)
        }
    }
    alCambiarSesion(callback) { supabase.auth.onAuthStateChange(() => callback()) }
}