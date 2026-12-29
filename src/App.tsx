import { useEffect } from "react";
import { Footer, Header } from "./components/Layout";
import { LiveProvider } from "./lib/live";
import { useRoute } from "./lib/router";
import { Code } from "./pages/Code";
import { Home } from "./pages/Home";
import { PhotoPage } from "./pages/Photo";
import { Privacy } from "./pages/Privacy";
import { School } from "./pages/School";

const titles = { "": "Oskar, developer in Cologne", code: "Code · Oskar", photo: "Photography · Oskar", school: "School · Oskar", privacy: "Privacy · Oskar" };

export default function App() {
  const route = useRoute();
  useEffect(() => {
    document.title = titles[route.page];
    const raf = requestAnimationFrame(() => {
      const target = route.anchor && document.getElementById(route.anchor);
      if (target) target.scrollIntoView();
      else window.scrollTo({ top: 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(raf);
  }, [route]);

  return (
    <LiveProvider>
      <div className="flex min-h-screen flex-col">
        <Header page={route.page} />
        <main key={route.page} className="page flex-1">
        {route.page === "" && <Home />}
        {route.page === "code" && <Code />}
        {route.page === "photo" && <PhotoPage />}
        {route.page === "school" && <School />}
        {route.page === "privacy" && <Privacy />}
      </main>
      <Footer />
      </div>
    </LiveProvider>
  );
}
