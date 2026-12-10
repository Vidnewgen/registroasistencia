import { supabase } from '../supabase/client.js'
import { traducir } from '../supabase/errores.js'
import { Estudiante } from '../../domain/entities/Estudiante.js'
import { EstudianteRepository } from '../../application/ports/contratos.js'

const aEntidad = (r) => r && new Estudiante({
    id: r.id, codigo: r.codigo, nombres: r.nombres,
    apellidoPaterno: r.apellido_paterno, apellidoMaterno: r.apellido_materno, usuarioId: r.usuario_id,
})
const ordenar = (q) => q.order('apellido_paterno').order('apellido_materno').order('nombres')

export class SupabaseEstudianteRepository extends EstudianteRepository {
    async guardar(e) {
        const { data, error } = await supabase.from('estudiante')
            .insert({ codigo: e.codigo, nombres: e.nombres, apellido_paterno: e.apellidoPaterno, apellido_materno: e.apellidoMaterno })
            .select().single()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async buscarPorId(id) {
        const { data, error } = await supabase.from('estudiante').select('*').eq('id', id).maybeSingle()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async buscarPorIds(ids) {
        if (!ids.length) return []
        const { data, error } = await ordenar(supabase.from('estudiante').select('*').in('id', ids))
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
    async buscarPorCodigo(codigo) {
        const { data, error } = await supabase.from('estudiante').select('*').eq('codigo', codigo).maybeSingle()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async buscarTexto(texto) {
        const t = texto.replace(/[,()%]/g, ' ').trim()
        const { data, error } = await ordenar(supabase.from('estudiante').select('*')
            .or(`codigo.ilike.%${t}%,nombres.ilike.%${t}%,apellido_paterno.ilike.%${t}%,apellido_materno.ilike.%${t}%`))
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
    async actualizar(e) {
        const { data, error } = await supabase.from('estudiante')
            .update({ nombres: e.nombres, apellido_paterno: e.apellidoPaterno, apellido_materno: e.apellidoMaterno })
            .eq('id', e.id).select().single()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async buscarPorUsuarioId(usuarioId) {
        const { data, error } = await supabase.from('estudiante').select('*').eq('usuario_id', usuarioId).maybeSingle()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
}