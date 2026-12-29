import { useEffect, useState } from "react";

export type Page = "" | "code" | "photo" | "school" | "privacy";
export type Route = { page: Page; anchor?: string; key: number };

const pages: Page[] = ["", "code", "photo", "school", "privacy"];

function parse(key: number): Route {
  const [first = "", anchor] = window.location.hash.replace(/^#\/?/, "").split("/");
  const page = pages.includes(first as Page) ? (first as Page) : "";
  return { page, anchor, key };
}

/** Hash routing, so the built site works from any folder without server rules. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(0));

  useEffect(() => {
    let n = 0;
    const onChange = () => setRoute(parse(++n));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
