import { supabase } from '../supabase/client.js'
import { traducir } from '../supabase/errores.js'
import { Inscripcion } from '../../domain/entities/Inscripcion.js'
import { InscripcionRepository } from '../../application/ports/contratos.js'

const aEntidad = (r) => r && new Inscripcion({
    id: r.id, estudianteId: r.estudiante_id, cursoId: r.curso_id, activa: r.activa, fechaAlta: r.fecha_alta, fechaBaja: r.fecha_baja,
})

export class SupabaseInscripcionRepository extends InscripcionRepository {
    async guardar(i) {
        const { data, error } = await supabase.from('inscripcion')
            .insert({ estudiante_id: i.estudianteId, curso_id: i.cursoId, activa: i.activa }).select().single()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async actualizar(i) {
        const { data, error } = await supabase.from('inscripcion')
            .update({ activa: i.activa, fecha_baja: i.fechaBaja }).eq('id', i.id).select().single()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async buscar(estudianteId, cursoId) {
        const { data, error } = await supabase.from('inscripcion').select('*')
            .eq('estudiante_id', estudianteId).eq('curso_id', cursoId).maybeSingle()
        if (error) throw traducir(error)
        return aEntidad(data)
    }
    async listarActivasPorCurso(cursoId) {
        const { data, error } = await supabase.from('inscripcion').select('*').eq('curso_id', cursoId).eq('activa', true)
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
    async listarPorEstudiante(estudianteId) {
        const { data, error } = await supabase.from('inscripcion').select('*').eq('estudiante_id', estudianteId)
        if (error) throw traducir(error)
        return data.map(aEntidad)
    }
}