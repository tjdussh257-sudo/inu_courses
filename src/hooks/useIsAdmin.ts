"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

export function useIsAdmin() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    let isMounted = true;

    async function checkAdmin() {
      try {
        setLoading(true);
        const res = await fetch("/api/admin/check");
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setIsAdmin(Boolean(data.isAdmin));
          }
        } else {
          if (isMounted) setIsAdmin(false);
        }
      } catch {
        if (isMounted) setIsAdmin(false);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    checkAdmin();

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  return { isAdmin, loading };
}
