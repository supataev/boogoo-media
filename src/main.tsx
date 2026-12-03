import { render } from 'preact'
import './styles.css'
import './lib/track' // starts the session and automatic events before the app renders
import { App } from './app'

render(<App />, document.getElementById('app')!)
