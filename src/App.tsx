import { Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Home from "./pages/Home";
import SecretSanta from "./pages/SecretSanta";
import Footer from "./components/Footer";
import About from "./pages/About";
import Polls from "./pages/Polls";
import ChristmasIdeas from "./pages/ChristmasIdeas";
import ChristmasJokes from "./pages/ChristmasJokes";
import Login from "./pages/Login";

function App() {
  return (
    <>
      <Header />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/secret-santa" element={<SecretSanta />} />
        <Route path="/about" element={<About />} />
        <Route path="/polls" element={<Polls />} />
        <Route path="/christmas-ideas" element={<ChristmasIdeas />} />
        <Route path="/christmas-jokes" element={<ChristmasJokes />} />
      </Routes>

      <Footer />
    </>
  );
}

export default App;
