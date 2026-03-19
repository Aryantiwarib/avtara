import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Avatar from './AvtarUI/Avatar.jsx'
// import AppWithAvtara from './Avtara/AppWithAvatar.jsx'
import AppWithAvatar from './AvtarUI/AVVOICE.jsx'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* <App /> */}
    <AppWithAvatar/>
    {/* <Avatar/> */}
  </StrictMode>,
)
