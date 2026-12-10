import { supabase } from '../supabase/client.js'
import { traducir } from '../supabase/errores.js'
import { Materia } from '../../domain/entities/Materia.js'
import { MateriaRepository } from '../../application/ports/contratos.js'

const aEntidad = (r) => r && new Materia({ id: r.id, codigo: r.codigo, nombre: r.nombre })

export class SupabaseMateriaRepository extends MateriaRepository {
    async listar() {
        const { data, error } = await supabase.from('materia').select('*').order('nombre')
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
    async buscarPorId(id) {
        const { data, error } = await supabase.from('materia').select('*').eq('id', id).maybeSingle()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
}