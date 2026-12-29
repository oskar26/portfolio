import { Half } from "../components/Logo";
import { links } from "../data/content";

const parts = [
  {
    title: "No tracking",
    text: "This site sets no cookies, uses no analytics and has no forms.",
  },
  {
    title: "Hosting",
    text: "The site is hosted by Vercel, with a copy on GitHub Pages. When you open it, the host processes technical data such as your IP address to deliver the pages.",
  },
  {
    title: "Current numbers",
    text: "To show current commits, projects and articles, your browser loads data from GitHub (api.github.com) and data and images from vox-icari.de. Both can see your IP address when this happens.",
  },
  {
    title: "Stored in your browser",
    text: "A copy of that data is kept in your browser's local storage, so it does not have to be loaded again on every visit. Clearing the site data removes it.",
  },
  {
    title: "Email",
    text: "If you write to me, I use your address and message only to answer you.",
  },
];

export function Privacy() {
  return (
    <div className="wrap pt-6 pb-14 md:pt-12 md:pb-24">
      <Half className="text-blue" />
      <h1 className="display">Privacy</h1>
      <div className="mt-8 max-w-2xl space-y-6">
        {parts.map((p) => (
          <section key={p.title}>
            <h2 className="subtitle">{p.title}</h2>
            <p className="mt-1.5 text-ink-2">{p.text}</p>
          </section>
        ))}
        <p>
          Questions:{" "}
          <a className="link font-semibold text-blue" href={`mailto:${links.email}`}>
            {links.email}
          </a>
        </p>
      </div>
    </div>
  );
}
