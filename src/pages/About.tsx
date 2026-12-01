import { Link } from "react-router-dom";

function About() {
  return (
    <main className="min-h-screen bg-cream px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* HERO */}

        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-red-950 via-red-900 to-green-950 px-6 py-14 text-center text-white shadow-2xl sm:px-10">
          <div className="text-6xl">🎄</div>

          <p className="mt-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-300">
            Our Family Christmas
          </p>

          <h1 className="mt-3 text-4xl font-bold sm:text-5xl md:text-6xl">
            Secret Santa 2026
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-red-100 sm:text-lg">
            One place for our family to celebrate Christmas together, organise
            Secret Santa, vote on Christmas favourites and enjoy a little
            festive fun.
          </p>
        </section>

        {/* ABOUT */}

        <section className="mx-auto -mt-6 max-w-4xl rounded-3xl bg-white p-7 shadow-xl sm:p-10">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-red-800">
              About the site
            </p>

            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              Our Christmas Hub
            </h2>

            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-gray-600">
              Secret Santa 2026 was created as a fun family Christmas space
              where everything can be kept together. Instead of messages, scraps
              of paper and forgotten decisions, we can use one place for our
              Christmas traditions.
            </p>
          </div>

          {/* FEATURES */}

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
              <div className="text-4xl">🎅</div>

              <h3 className="mt-4 text-xl font-bold text-gray-900">
                Secret Santa
              </h3>

              <p className="mt-2 text-gray-600">
                Everyone can privately reveal who they are buying a Christmas
                present for.
              </p>
            </div>

            <div className="rounded-2xl border border-green-100 bg-green-50 p-6">
              <div className="text-4xl">🗳️</div>

              <h3 className="mt-4 text-xl font-bold text-gray-900">
                Family Polls
              </h3>

              <p className="mt-2 text-gray-600">
                Vote on Christmas films, food, games and all the important
                festive family debates.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-amber-50 p-6">
              <div className="text-4xl">🎁</div>

              <h3 className="mt-4 text-xl font-bold text-gray-900">
                Gift Ideas
              </h3>

              <p className="mt-2 text-gray-600">
                A place for Christmas inspiration and ideas for what everyone
                might like.
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
              <div className="text-4xl">😂</div>

              <h3 className="mt-4 text-xl font-bold text-gray-900">
                Christmas Fun
              </h3>

              <p className="mt-2 text-gray-600">
                Jokes, games and other little Christmas extras to make the site
                fun to come back to.
              </p>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}

        <section className="mx-auto mt-14 max-w-5xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-green-800">
            Made for us
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            Christmas made a little easier
          </h2>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl bg-white p-7 shadow-md">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-900 text-2xl text-white">
                1
              </div>

              <h3 className="mt-5 text-xl font-bold">Join in</h3>

              <p className="mt-2 text-gray-600">
                Everyone can use the site from their phone, tablet or computer.
              </p>
            </div>

            <div className="rounded-3xl bg-white p-7 shadow-md">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-800 text-2xl text-white">
                2
              </div>

              <h3 className="mt-5 text-xl font-bold">Have fun</h3>

              <p className="mt-2 text-gray-600">
                Take part in Secret Santa, polls and our Christmas activities.
              </p>
            </div>

            <div className="rounded-3xl bg-white p-7 shadow-md">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-500 text-2xl text-white">
                3
              </div>

              <h3 className="mt-5 text-xl font-bold">Enjoy Christmas</h3>

              <p className="mt-2 text-gray-600">
                Keep the organising simple and concentrate on the fun part.
              </p>
            </div>
          </div>
        </section>

        {/* CTA */}

        <section className="mx-auto mt-14 max-w-4xl rounded-3xl bg-green-900 px-6 py-10 text-center text-white shadow-xl sm:px-10">
          <div className="text-5xl">🎁</div>

          <h2 className="mt-4 text-3xl font-bold">Ready for Christmas?</h2>

          <p className="mx-auto mt-3 max-w-xl text-green-100">
            Head back to the Christmas Hub and choose what you want to do next.
          </p>

          <Link
            to="/"
            className="mt-7 inline-block rounded-full bg-white px-7 py-3 font-bold text-green-900 shadow-lg transition hover:-translate-y-1 hover:bg-amber-50"
          >
            Back to Christmas Hub 🎄
          </Link>
        </section>
      </div>
    </main>
  );
}

export default About;
