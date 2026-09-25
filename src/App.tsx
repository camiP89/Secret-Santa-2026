import { Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Home from "./pages/Home";
import SecretSanta from "./pages/SecretSanta";
import Footer from "./components/Footer";
import About from "./pages/About";

function App() {
  return (
    <>
      <Header title="Secret Santa 2026" />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/secret-santa" element={<SecretSanta />} />
        <Route path="/About" element={<About />} />
      </Routes>
      <Footer></Footer>
    </>
  );
}

export default App;
