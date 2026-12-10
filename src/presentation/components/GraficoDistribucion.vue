<script setup>
import { computed } from 'vue'

const props = defineProps({
    conteo: { type: Object, required: true },
    total: { type: Number, default: 0 },
})

const FILAS = [
    { clave: 'NORMAL', etiqueta: 'Normal' },
    { clave: 'PRECAUCION', etiqueta: 'Precaución' },
    { clave: 'CRITICO', etiqueta: 'Crítico' },
    { clave: 'SIN_DATOS', etiqueta: 'Sin datos' },
]
const filas = computed(() => FILAS.map((f) => {
    const n = props.conteo[f.clave] ?? 0
    return { ...f, n, pct: props.total ? Math.round((n / props.total) * 100) : 0 }
}))
</script>

<template>
    <p v-if="!total" class="vacio">Este curso no tiene estudiantes inscritos.</p>
    <div v-else class="dist">
        <div v-for="f in filas" :key="f.clave" class="dist-fila">
            <span>{{ f.etiqueta }}</span>
            <div class="barra-prog">
                <div class="relleno" :class="f.clave" :style="{ width: f.pct + '%' }"></div>
            </div>
            <strong>{{ f.n }} ({{ f.pct }} %)</strong>
        </div>
    </div>
</template>