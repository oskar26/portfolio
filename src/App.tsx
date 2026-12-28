import { useEffect, useState } from "react";
import { Footer, Header } from "./components/Layout";
import { LiveProvider } from "./lib/live";
import { useRoute, type Page } from "./lib/router";
import { Code } from "./pages/Code";
import { Home } from "./pages/Home";
import { PhotoPage } from "./pages/Photo";
import { School } from "./pages/School";

const titles = { "": "Oskar, developer in Cologne", code: "Code · Oskar", photo: "Photo & Film · Oskar", school: "School · Oskar" };

/* Upper half of the logo's O. Sections can override it with data-logo. */
const logoColors: Record<Page, string> = {
  "": "#4462FF",
  code: "#4462FF",
  photo: "#9A5A28",
  school: "#7A2E8C",
};

export default function App() {
  const route = useRoute();
  const [logoColor, setLogoColor] = useState("#4462FF");

  useEffect(() => {
    document.title = titles[route.page];
    const raf = requestAnimationFrame(() => {
      const target = route.anchor && document.getElementById(route.anchor);
      if (target) target.scrollIntoView();
      else window.scrollTo({ top: 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(raf);
  }, [route]);

  useEffect(() => {
    const base = logoColors[route.page];
    setLogoColor(base);

    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-logo]"));
    if (!sections.length) return;

    let raf = 0;
    const check = () => {
      raf = 0;
      let next = base;
      for (const s of sections) if (s.getBoundingClientRect().top <= 80) next = s.dataset.logo || next;
      setLogoColor((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [route]);

  return (
    <LiveProvider>
      <div className="flex min-h-screen flex-col">
      <Header page={route.page} logoColor={logoColor} />
      <main key={route.page} className="page flex-1">
        {route.page === "" && <Home />}
        {route.page === "code" && <Code />}
        {route.page === "photo" && <PhotoPage />}
        {route.page === "school" && <School />}
      </main>
      <Footer />
      </div>
    </LiveProvider>
  );
}
