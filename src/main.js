import './assets/main.css'
import { createApp } from 'vue'
import App from './App.vue'
import router from './presentation/router'

createApp(App).use(router).mount('#app')