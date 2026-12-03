import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  BookOpen,
  Cable,
  ChevronDown,
  ExternalLink,
  FileText,
  GitFork,
  Laptop,
  Monitor,
  Moon,
  Sun,
} from "lucide-react";
import Results from "./components/charts/Results";
import {
  Architecture,
  PacketEvidence,
} from "./components/diagrams/Architecture";
import {
  sections,
  repository,
  source,
  title,
  references,
} from "./studies/network-comparison/content";

function Section({
  id,
  children,
}: {
  id: (typeof sections)[number][0];
  children: ReactNode;
}) {
  return (
    <section className="study-section" id={id} aria-labelledby={id + "-title"}>
      <h2 id={id + "-title"}>{sections.find((s) => s[0] === id)?.[1]}</h2>
      {children}
    </section>
  );
}

function LinkMap() {
  return (
    <figure className="link-map">
      <figcaption>
        <Cable size={18} /> Experimental topology
      </figcaption>
      <div className="map-field">
        <div className="machine">
          <Laptop />
          <strong>macOS</strong>
          <small>Client</small>
        </div>
        <div className="physical">
          <span>Ethernet</span>
          <i />
        </div>
        <div className="machine">
          <Monitor />
          <strong>Windows</strong>
          <small>Server</small>
        </div>
      </div>
      <div className="map-caption">
        <span>Physical link</span>
        <span>Wired LAN</span>
      </div>
    </figure>
  );
}

function StudyCitation() {
  const [status, setStatus] = useState("");
  const entry = `@misc{yap2026network,
  author = {Yap, Jason},
  title = {{${title}}},
  year = {2026},
  month = nov,
  howpublished = {GitHub research data and scripts},
  url = {${source("shareable_results/summary.md")}}
}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(entry);
      setStatus("Copied.");
    } catch {
      const field = document.getElementById("study-bibtex") as HTMLTextAreaElement;
      field.focus();
      field.select();
      setStatus("Citation selected. Use your device’s copy command.");
    }
  }
  return <div className="mb-6">
    <h3 className="font-semibold"><label htmlFor="study-bibtex">Cite this study · ACM BibTeX</label></h3>
    <textarea id="study-bibtex" readOnly spellCheck={false} rows={10} value={entry}
      className="my-3 block w-full rounded border p-3 font-mono text-sm" />
    <button type="button" onClick={copy} className="rounded border px-3 py-1">Copy BibTeX</button>
    <span role="status" className="ml-3">{status}</span>
  </div>;
}
export default function App() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("study-theme");
    return saved
      ? saved === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [active, setActive] = useState("abstract");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("study-theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    const onScroll = () => {
      let last = "abstract";
      for (const [id] of sections) {
        if (
          (document.getElementById(id)?.getBoundingClientRect().top ??
            Infinity) > 170
        )
          break;
        last = id;
      }
      setActive(last);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <>
      <a className="skip" href="#abstract">
        Skip to research
      </a>
      <header className="mast">
        <div className="mast-inner">
          <a href="#top" className="wordmark">
            <Activity aria-hidden="true" /> Network comparative study
          </a>
          <div className="mast-actions">
            <a href={repository}>
              <GitFork size={16} /> Repository
            </a>
            <button
              aria-label={dark ? "Use light theme" : "Use dark theme"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </header>
      <main id="top">
        <div className="hero">
          <div className="hero-inner">
            <div>
              <p className="eyebrow">
                Independent academic research <span> / </span> Fall 2026
              </p>
              <h1>{title}</h1>
              <p className="byline">
                <strong>Jason Yap</strong> · University of Central Florida{" "}
                <span>November 2026</span>
              </p>
              <div className="hero-links">
                <a className="primary" href="#results">
                  <Activity size={17} /> Explore results
                </a>
                <a href={source("shareable_results/summary.md")}>
                  <FileText size={17} /> Published data
                </a>
              </div>
            </div>
            <LinkMap />
          </div>
        </div>
        <div className="reading">
          <aside className={"study-contents " + (open ? "is-open" : "")}>
            <button
              className="contents-toggle"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
            >
              <BookOpen size={17} /> Contents <ChevronDown size={16} />
            </button>
            <p className="contents-title">Contents</p>
            <nav aria-label="Study sections">
              {sections.map(([id, label]) => (
                <a
                  key={id}
                  aria-current={active === id ? "location" : undefined}
                  href={"#" + id}
                  onClick={() => setOpen(false)}
                >
                  {label}
                </a>
              ))}
            </nav>
          </aside>
          <article>
            <Section id="abstract">
              <p className="lead">
                How much throughput does each connection retain, and what can an
                observer read on the wire?
              </p>
              <p>
                This study compares untunneled Ethernet, WireGuard, Tailscale
                and OpenSSH local forwarding between a Mac and a Windows desktop
                on one wired LAN. WireGuard delivered higher throughput in
                reverse, Tailscale delivered higher throughput forward, and SSH
                approached Ethernet’s forward rate while showing the largest
                reverse variability. Separate HTTP probes exposed readable
                content on baseline Ethernet and encrypted outer transport in
                the selected protected packets.
              </p>
            </Section>
            <Section id="background">
              <p>
                Ethernet provides the common physical path. WireGuard carries IP
                packets over encrypted UDP. Tailscale uses WireGuard transport
                between peers. SSH local forwarding accepts a TCP connection on
                the client and carries the selected service through an
                authenticated SSH session. That difference changes which
                workloads can be compared.
              </p>
            </Section>
            <Section id="objectives">
              <ul>
                <li>
                  Compare sustained TCP receiver throughput in both directions
                  and quantify trial-to-trial variation.
                </li>
                <li>
                  Measure ICMP round-trip time where supported and compare short
                  HTTP exchanges.
                </li>
                <li>
                  Identify which application and transport details were visible
                  on the physical Ethernet link.
                </li>
              </ul>
            </Section>
            <Section id="environment">
              <p>
                The MacBook initiated the measurements
                against the Windows desktop. All four configurations used the
                wired LAN. Forward means bulk data traveled from the Mac to
                Windows. Reverse means it traveled from Windows to the Mac.
              </p>
            </Section>
            <Section id="architecture">
              <Architecture />
            </Section>
            <Section id="methodology">
              <p>
                Each configuration used one TCP stream, with 20 trials in each
                direction. Each trial had a two-second omitted warm-up followed
                by 15 measured seconds. The published rate uses receiver-side
                bits per second divided by one million. Sample standard
                deviation uses the divisor <em>n − 1</em>.
              </p>
              <p>
                Each applicable method received three blocks of 50 ICMP probes.
                HTTP used two blocks of 50 requests per method. The response
                length was 63 bytes. Packet inspection used separate HTTP
                probes.
              </p>
            </Section>
            <Section id="results">
              <Results />
            </Section>
            <Section id="visibility">
              <PacketEvidence />
            </Section>
            <Section id="discussion">
              <p>
                Direction changes the comparison. SSH was close to Ethernet in
                the forward direction, but its reverse runs had a wide observed
                range. WireGuard retained more reverse throughput than Tailscale
                in this session. The measurements do not identify the cause of
                those differences.
              </p>
              <p>
                HTTP exercised a short request over each configured path. For
                SSH, curl connected to the Mac’s local listener. First-byte and
                total times include the forwarded exchange. Authentication and
                tunnel establishment occurred before timing began.
              </p>
            </Section>
            <Section id="limitations">
              <p>
                The results describe one host pair and one wired session. They
                cannot establish how the methods behave on a congested WAN, with
                multiple simultaneous clients, or during tunnel setup. Timed
                HTTP responses had equal lengths, but their bodies were
                discarded without hashes. Selected physical-link observations
                give limited evidence about application visibility.
              </p>
            </Section>
            <Section id="reproducibility">
              <p>
                The public guides describe how to repeat the workloads with your
                own endpoints. The results explorer exports the published
                summaries and derived comparisons with their definitions and
                provenance. Original captures, configurations and collection
                logs are retained privately.
              </p>
              <div className="inline-links">
                <a href={source("test_scripts/SCRIPT_GUIDE.md")}>
                  Setup and execution guide <ExternalLink size={14} />
                </a>
                <a href={source("test_scripts/IPERF_WORKFLOW.md")}>
                  iPerf3 workflow <ExternalLink size={14} />
                </a>
              </div>
            </Section>
            <Section id="conclusion">
              <p>
                Throughput direction, service scope and the observation point
                each affect how these methods compare. A follow-up experiment
                could vary the host pair, randomize configuration order, compare
                cold and established sessions, and measure performance under
                controlled delay and loss.
              </p>
            </Section>
            <Section id="references">
              <StudyCitation />
              <ul className="references">
                {references.map(([name, description, href]) => (
                  <li key={href}>
                    <a href={href}>
                      {name} <ExternalLink size={14} />
                    </a>
                    <span>{description}</span>
                  </li>
                ))}
              </ul>
            </Section>
          </article>
        </div>
      </main>
      <footer>
        Jason Yap · Network comparative study <a href="#top">Back to top</a>
      </footer>
    </>
  );
}
