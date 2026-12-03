import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ChristmasCountdown from "../components/ChristmasCountdown";
import { supabase } from "../lib/supabaseClient";

function Home() {
  const [canAccessSecretSanta, setCanAccessSecretSanta] = useState(false);

  useEffect(() => {
    async function loadSecretSantaPermission() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setCanAccessSecretSanta(false);
        return;
      }

      const { data, error } = await supabase
        .from("family_members")
        .select("can_access_secret_santa")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Could not load Secret Santa permission:", error);

        setCanAccessSecretSanta(false);
        return;
      }

      setCanAccessSecretSanta(data?.can_access_secret_santa === true);
    }

    void loadSecretSantaPermission();
  }, []);

  return (
    <main className="min-h-screen bg-cream px-6 py-10 text-center">
      <section className="mx-auto max-w-5xl">
        <h1 className="text-5xl font-medium">
          Welcome to our Christmas Hub 🎄
        </h1>

        <p className="mt-4 text-lg font-mono">
          Christmas fun, gift ideas and Secret Santa all in one place.
        </p>

        <ChristmasCountdown />

        <section className="mt-12">
          <h2 className="mb-8 text-3xl font-bold">Christmas Fun</h2>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {canAccessSecretSanta && (
              <Link
                to="/secret-santa"
                className="rounded-2xl bg-red-900 p-8 text-white shadow-lg transition hover:-translate-y-1"
              >
                <div className="text-5xl">🎁</div>

                <h3 className="mt-4 text-2xl font-bold">Secret Santa</h3>

                <p className="mt-3">
                  Find out who you are buying a Christmas present for.
                </p>
              </Link>
            )}

            <Link
              to="/polls"
              className="rounded-2xl bg-green-800 p-8 text-white shadow-lg transition hover:-translate-y-1"
            >
              <div className="text-5xl">🗳️</div>

              <h3 className="mt-4 text-2xl font-bold">Christmas Polls</h3>

              <p className="mt-3">
                Vote on Christmas food, films, games and family favourites.
              </p>
            </Link>

            <Link
              to="/christmas-jokes"
              className="rounded-2xl bg-white p-8 shadow-lg transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="text-5xl">😂</div>

              <h3 className="mt-4 text-2xl font-bold text-red-900">
                Christmas Jokes
              </h3>

              <p className="mt-3 text-gray-700">
                A collection of terrible Christmas jokes for the family.
              </p>

              <p className="mt-4 font-bold text-green-800">Tell me a joke →</p>
            </Link>
          </div>
        </section>
      </section>
    </main>
  );
}

export default Home;
