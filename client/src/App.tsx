import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import Profile from './pages/Profile';
import DraftRoom from './pages/DraftRoom';
import Results from './pages/Results';
import History from './pages/History';

function App() {
    return (
        <Router>
            <div className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
                <Navbar />
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route
                        path="/draft/create/:value"
                        element={<DraftRoom mode="create" />}
                    />
                    <Route
                        path="/draft/join/:value"
                        element={<DraftRoom mode="join" />}
                    />
                    <Route path="/results/:id" element={<Results />} />
                    <Route path="/history" element={<History />} />
                </Routes>
            </div>
        </Router>
    );
}

export default App;
