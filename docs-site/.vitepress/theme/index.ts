import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import CardGroup from './components/CardGroup.vue'
import Card from './components/Card.vue'
import Tabs from './components/Tabs.vue'
import Tab from './components/Tab.vue'
import Steps from './components/Steps.vue'
import Step from './components/Step.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('CardGroup', CardGroup)
    app.component('Card', Card)
    app.component('Tabs', Tabs)
    app.component('Tab', Tab)
    app.component('Steps', Steps)
    app.component('Step', Step)
  }
} satisfies Theme
