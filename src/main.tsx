import { createRoot } from 'react-dom/client'
import '@fontsource-variable/nunito'
import './style.css'
import App from './App'
import { checkUpdate, confirmStart } from './update'
createRoot(document.getElementById('root')!).render(<App />)
confirmStart()
// Sans réseau, on réessaiera au prochain démarrage.
checkUpdate().catch(() => {})
