import { Outlet } from 'react-router-dom'
import ChatWidget from '../features/chatbot/ChatWidget'
import Footer from './Footer'
import Header from './Header'

function Layout() {
    return (
        <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-1">
                <Outlet />
            </main>
            <Footer />
            <ChatWidget />
        </div>
    )
}

export default Layout