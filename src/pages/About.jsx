export default function About() {
  return (
    <section className="dk-page">
      <header className="dk-page-head">
        <span className="dk-chip">ABOUT</span>
        <h1 className="dk-serif">Polygon Digital</h1>
        <p>
          An independent research platform covering oil and gas, power markets
          and the infrastructure behind AI.
        </p>
      </header>

      <div className="dk-about">
      <div className="article about-body">
        <p>
          AI runs on electricity, and most new electricity in North America
          starts as natural gas. Polygon follows that whole chain: the wells
          and pipelines, the power plants and grids, and the data centers at
          the end of it.
        </p>
        <p>
          We publish two in-depth research notes a week. Each one takes a
          single question, states a clear view, and shows the data and charts
          behind it. Every figure is sourced, and every note says what would
          change our mind.
        </p>
        <p>
          Polygon started as a blog that explained what was moving markets.
          The questions kept leading back to energy, so that is now the whole
          focus. No bank owns the view and no desk needs it to land a certain
          way.
        </p>
        <h2>What we cover</h2>
        <p>
          <strong>Oil and gas.</strong> Supply, demand, prices, LNG and Western Canada.<br />
          <strong>Power.</strong> Load growth, turbines, grids and nuclear.<br />
          <strong>AI infrastructure.</strong> Data centers and the power they need.<br />
          <strong>Capital.</strong> Deals, project finance and policy across all three.
        </p>
      </div>

      <div className="about-bio">
        <img
          className="about-bio-photo"
          src="/rishi-headshot.png"
          alt="Rishi B."
          width="128"
          height="128"
          loading="lazy"
        />
        <div className="about-bio-text">
          <h2>Rishi B.</h2>
          <blockquote className="about-bio-quote">
            “I started Polygon to do one thing well: read a market honestly
            and say what I actually think. Today that market is energy, and
            the power and infrastructure that AI depends on. No desk and no
            house view to protect, just the numbers and the reasoning.”
          </blockquote>
          <div className="about-bio-links">
            <a
              className="connect-btn"
              href="https://www.linkedin.com/in/rishabhbalakrishnan/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.22.79 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
              </svg>
              Connect on LinkedIn
            </a>
            <a className="connect-btn" href="mailto:rishabh.yyc@gmail.com">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              Email me
            </a>
          </div>
        </div>
      </div>

      </div>
    </section>
  )
}
