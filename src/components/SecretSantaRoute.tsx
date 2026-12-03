import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";

import { supabase } from "../lib/supabaseClient";

type SecretSantaRouteProps = {
  children: ReactNode;
};

function SecretSantaRoute({ children }: SecretSantaRouteProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [canAccess, setCanAccess] = useState(false);

  useEffect(() => {
    let isActive = true;

    async function checkSecretSantaAccess() {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (!isActive) {
        return;
      }

      if (userError || !user) {
        setCanAccess(false);
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("family_members")
        .select("can_access_secret_santa")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!isActive) {
        return;
      }

      if (error) {
        console.error("Error checking Secret Santa access:", error.message);

        setCanAccess(false);
        setIsLoading(false);
        return;
      }

      setCanAccess(data?.can_access_secret_santa === true);

      setIsLoading(false);
    }

    void checkSecretSantaAccess();

    return () => {
      isActive = false;
    };
  }, []);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream">
        <div className="text-center">
          <div className="text-5xl">🎅</div>

          <p className="mt-4 font-bold text-red-900">
            Checking Secret Santa access...
          </p>
        </div>
      </main>
    );
  }

  if (!canAccess) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default SecretSantaRoute;
