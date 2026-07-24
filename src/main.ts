import { createPinia } from 'pinia'
import { createApp } from 'vue'
import 'virtual:uno.css'

import App from './App.vue'
import './styles/main.css'

createApp(App).use(createPinia()).mount('#app')
