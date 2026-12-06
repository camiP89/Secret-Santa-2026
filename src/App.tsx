import { Routes, Route, useLocation } from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import SecretSantaRoute from "./components/SecretSantaRoute";

import Home from "./pages/Home";
import SecretSanta from "./pages/SecretSanta";
import SecretSantaGiftIdeas from "./pages/SecretSantaGiftIdeas";
import About from "./pages/About";
import Polls from "./pages/Polls";
import ChristmasIdeas from "./pages/ChristmasIdeas";
import ChristmasJokes from "./pages/ChristmasJokes";
import Login from "./pages/Login";
import ChangePassword from "./pages/ChangePassword";
import PollArchive from "./pages/PollArchive";

function App() {
  const location = useLocation();

  const isLoginPage = location.pathname === "/login";

  return (
    <>
      {!isLoginPage && <Header />}

      <Routes>
        {/* LOGIN */}
        <Route
          path="/login"
          element={
            <GuestRoute>
              <Login />
            </GuestRoute>
          }
        />

        {/* HOME */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />

        {/* ADULT-ONLY SECRET SANTA */}
        <Route
          path="/secret-santa"
          element={
            <ProtectedRoute>
              <SecretSantaRoute>
                <SecretSanta />
              </SecretSantaRoute>
            </ProtectedRoute>
          }
        />

        {/* ADULT-ONLY SECRET SANTA GIFT IDEAS */}
        <Route
          path="/secret-santa/gift-ideas"
          element={
            <ProtectedRoute>
              <SecretSantaRoute>
                <SecretSantaGiftIdeas />
              </SecretSantaRoute>
            </ProtectedRoute>
          }
        />

        {/* POLLS */}
        <Route
          path="/polls"
          element={
            <ProtectedRoute>
              <Polls />
            </ProtectedRoute>
          }
        />

        <Route
          path="/polls/archive"
          element={
            <ProtectedRoute>
              <PollArchive />
            </ProtectedRoute>
          }
        />

        {/* CHRISTMAS IDEAS */}
        <Route
          path="/christmas-ideas"
          element={
            <ProtectedRoute>
              <ChristmasIdeas />
            </ProtectedRoute>
          }
        />

        {/* CHRISTMAS JOKES */}
        <Route
          path="/christmas-jokes"
          element={
            <ProtectedRoute>
              <ChristmasJokes />
            </ProtectedRoute>
          }
        />

        {/* ABOUT */}
        <Route
          path="/about"
          element={
            <ProtectedRoute>
              <About />
            </ProtectedRoute>
          }
        />

        {/* CHANGE PASSWORD */}
        <Route
          path="/change-password"
          element={
            <ProtectedRoute>
              <ChangePassword />
            </ProtectedRoute>
          }
        />
      </Routes>

      {!isLoginPage && <Footer />}
    </>
  );
}

export default App;
