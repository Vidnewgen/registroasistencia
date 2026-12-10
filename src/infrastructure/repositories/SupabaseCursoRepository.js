import { supabase } from '../supabase/client.js'
import { traducir } from '../supabase/errores.js'
import { Curso } from '../../domain/entities/Curso.js'
import { CursoRepository } from '../../application/ports/contratos.js'

const aEntidad = (r) => r && new Curso({
    id: r.id, materiaId: r.materia_id, docenteId: r.docente_id, paralelo: r.paralelo, gestion: r.gestion,
    fechaInicio: r.fecha_inicio, fechaFin: r.fecha_fin, cerrado: r.cerrado,
})
const aFila = (c) => ({
    materia_id: c.materiaId, docente_id: c.docenteId, paralelo: c.paralelo, gestion: c.gestion,
    fecha_inicio: c.fechaInicio, fecha_fin: c.fechaFin, cerrado: c.cerrado
})

export class SupabaseCursoRepository extends CursoRepository {
    async guardar(c) {
        const { data, error } = await supabase.from('curso').insert(aFila(c)).select().single()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async actualizar(c) {
        const { data, error } = await supabase.from('curso').update(aFila(c)).eq('id', c.id).select().single()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async buscarPorId(id) {
        const { data, error } = await supabase.from('curso').select('*').eq('id', id).maybeSingle()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async listarPorDocente(docenteId) {
        const { data, error } = await supabase.from('curso').select('*').eq('docente_id', docenteId).order('fecha_inicio', { ascending: false })
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
    async listarVisibles() {
        const { data, error } = await supabase.from('curso').select('*').order('fecha_inicio', { ascending: false })
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
    async existeDuplicado(c) {
        let q = supabase.from('curso').select('id', { count: 'exact', head: true })
            .eq('materia_id', c.materiaId).eq('docente_id', c.docenteId).eq('gestion', c.gestion)
        q = c.paralelo ? q.eq('paralelo', c.paralelo) : q.is('paralelo', null)
        const { count, error } = await q
        if (error) throw traducir(error)
        return count > 0
    }
    async listarPorIds(ids) {
        if (!ids.length) return []
        const { data, error } = await supabase.from('curso').select('*').in('id', ids).order('fecha_inicio', { ascending: false })
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
}