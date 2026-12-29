import { useCallback, useEffect, useState } from "react";
import { museById, type MuseId } from "../domain/muses";

export type Route = { name: "cover" } | { name: "page"; id: MuseId };

function readRoute(): Route {
  const match = window.location.hash.match(/^#\/page\/([a-z-]+)$/i);
  const muse = match?.[1] ? museById(match[1]) : undefined;
  return muse ? { name: "page", id: muse.id } : { name: "cover" };
}

/** Hash routing keeps every page linkable without needing a server rewrite. */
export function useRoute(): { route: Route; navigate: (next: Route) => void } {
  const [route, setRoute] = useState<Route>(() => readRoute());

  useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const navigate = useCallback((next: Route) => {
    const hash = next.name === "page" ? `#/page/${next.id}` : "";
    if (hash) {
      window.history.pushState(null, "", hash);
    } else {
      window.history.pushState(null, "", window.location.pathname + window.location.search);
    }
    setRoute(next);
  }, []);

  return { route, navigate };
}
