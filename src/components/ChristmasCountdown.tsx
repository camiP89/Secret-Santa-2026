import { useEffect, useState } from "react";

type CountdownTime = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function getTimeUntilChristmas(): CountdownTime {
  const now = new Date();
  const currentYear = now.getFullYear();

  let christmas = new Date(currentYear, 11, 25);

  if (now > christmas) {
    christmas = new Date(currentYear + 1, 11, 25);
  }

  const difference = christmas.getTime() - now.getTime();

  return {
    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((difference / (1000 * 60)) % 60),
    seconds: Math.floor((difference / 1000) % 60),
  };
}

function ChristmasCountdown() {
  const [timeLeft, setTimeLeft] = useState<CountdownTime>(
    getTimeUntilChristmas(),
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(getTimeUntilChristmas());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section className="mt-8 text-center">
      <h2 className="mb-6 text-3xl font-bold">Christmas Countdown</h2>

      <div className="flex flex-wrap justify-center gap-4">
        <div className="rounded-xl bg-deep-red p-5 text-white ring-2 ring-gold shadow-[0_0_10px_rgba(210,157,63,1),0_0_25px_rgba(210,157,63,0.8),0_0_45px_rgba(210,157,63,0.55)]">
          <div className="text-4xl font-bold">{timeLeft.days}</div>
          <div>Days</div>
        </div>

        <div className="rounded-xl bg-deep-red p-5 text-white ring-2 ring-gold shadow-[0_0_10px_rgba(210,157,63,1),0_0_25px_rgba(210,157,63,0.8),0_0_45px_rgba(210,157,63,0.55)]">
          <div className="text-4xl font-bold">{timeLeft.hours}</div>
          <div>Hours</div>
        </div>

        <div className="rounded-xl bg-deep-red p-5 text-white ring-2 ring-gold shadow-[0_0_10px_rgba(210,157,63,1),0_0_25px_rgba(210,157,63,0.8),0_0_45px_rgba(210,157,63,0.55)]">
          <div className="text-4xl font-bold">{timeLeft.minutes}</div>
          <div>Minutes</div>
        </div>

        <div className="rounded-xl bg-deep-red p-5 text-white ring-2 ring-gold shadow-[0_0_10px_rgba(210,157,63,1),0_0_25px_rgba(210,157,63,0.8),0_0_45px_rgba(210,157,63,0.55)]">
          <div className="text-4xl font-bold">{timeLeft.seconds}</div>
          <div>Seconds</div>
        </div>
      </div>

      <p className="mt-6 text-xl font-bold">until Christmas! 🎄</p>
    </section>
  );
}

export default ChristmasCountdown;
