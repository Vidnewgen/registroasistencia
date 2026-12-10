import './assets/main.css'
import { createApp } from 'vue'
import App from './App.vue'
import router from './presentation/router'
import { filtro } from './presentation/directivas/filtro.js'

createApp(App).use(router).directive('filtro', filtro).mount('#app')