import { supabase } from '../supabase/client.js'
import { traducir } from '../supabase/errores.js'
import { Docente } from '../../domain/entities/Docente.js'
import { DocenteRepository } from '../../application/ports/contratos.js'

const aEntidad = (r) => r && new Docente({ id: r.id, nombre: r.nombre, ru: r.ru, telefono: r.telefono, correo: r.correo })

export class SupabaseDocenteRepository extends DocenteRepository {
    async buscarPorId(id) {
        const { data, error } = await supabase.from('docente').select('*').eq('id', id).maybeSingle()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async actualizar(d) {
        const { data, error } = await supabase.from('docente')
            .update({ nombre: d.nombre, ru: d.ru, telefono: d.telefono, correo: d.correo }).eq('id', d.id).select().single()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
}