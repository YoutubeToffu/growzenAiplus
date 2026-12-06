import LeadForm from "@/components/lead-form";

const steps = [
  {
    number: "01",
    title: "Tell us about your business",
    body: "Share your website and the areas you serve. Your business details become the starting point for your content.",
    label: "YOUR BUSINESS",
    visual: "yourbusiness.com",
    detail: "Your services. Your locations. Your voice.",
  },
  {
    number: "02",
    title: "Review your content",
    body: "Growzen+ is being built to draft website content, Google Business updates and social posts for you to review.",
    label: "CONTENT TO REVIEW",
    visual: "A new page for your services",
    detail: "Draft  •  Ready for your review",
  },
  {
    number: "03",
    title: "Publish with confidence",
    body: "Choose what goes live and follow your progress in a simple, plain-English recap.",
    label: "YOUR APPROVAL",
    visual: "You’re in control",
    detail: "Nothing goes live without your OK",
  },
];

const audiences = ["Home services", "Health & wellness", "Restaurants & catering", "Professional services", "Events & venues", "Local businesses"];

const faqs = [
  { q: "What is Growzen+?", a: "Growzen+ is being built to help local businesses create useful website content, Google Business Profile updates and social posts, with your review before anything goes live." },
  { q: "Can I use Growzen+ today?", a: "Not yet. We’re preparing early access. Joining the list does not start a subscription or generate a visibility report." },
  { q: "What happens after I join?", a: "We’ll save your website and email so we can contact you when early access is ready. There’s no payment or commitment." },
  { q: "Will Growzen+ guarantee a Google ranking or AI mention?", a: "No. Google and AI tools decide what to show, so nobody can guarantee a particular ranking or mention. The goal is to help you publish clear, useful local content." },
  { q: "Will content be published without my approval?", a: "No. Growzen+ is being designed so you can review content before it goes live." },
  { q: "How much will it cost?", a: "Pricing hasn’t been set yet. We’ll share the plans before launch. Joining the early-access list is free and doesn’t commit you to buy." },
];

function Logo() {
  return (
    <a href="#top" className="logo" aria-label="Growzen+ home">
      <span className="logo-mark" aria-hidden="true"><span>✦</span></span>
      <span>Growzen<span className="logo-plus">+</span></span>
    </a>
  );
}

function Check() {
  return <span className="tick" aria-hidden="true">✓</span>;
}

export default function Home() {
  return (
    <main id="top">
      <div className="announcement">
        <span>Something better for local marketing is on its way.</span>
        <a href="#start">Join early access <span aria-hidden="true">→</span></a>
      </div>
      <header className="header">
        <div className="wrap header-row">
          <Logo />
          <nav aria-label="Main navigation" className="nav">
            <a href="#how">How it works</a>
            <a href="#features">What it does</a>
            <a href="#who">Who it&apos;s for</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="header-actions"><a href="/login">Log in</a><a href="/signup" className="btn btn-small">Start free <span aria-hidden="true">↗</span></a></div>
        </div>
      </header>

      <section className="hero">
        <div className="wrap hero-inner">
          <p className="eyebrow hero-eyebrow"><span className="eyebrow-dot" /> LOCAL MARKETING, MADE SIMPLER</p>
          <h1>Help customers find you on <span>Google &amp; AI.</span></h1>
          <p className="hero-lead">Growzen+ is being built to help local businesses create the website content and updates customers look for—without adding more marketing to your to-do list.</p>
          <div className="hero-actions">
            <a href="/signup" className="btn">Start free <span aria-hidden="true">→</span></a>
            <a href="#how" className="text-link">See how it works <span aria-hidden="true">↓</span></a>
          </div>
          <p className="hero-note"><Check /> Free to join <span>·</span> No payment or commitment</p>

          <div className="product-preview" aria-label="Illustration of the planned Growzen+ content workflow">
            <div className="preview-top">
              <div className="preview-brand"><span className="preview-brand-icon">✦</span> Growzen<span>+</span></div>
              <span className="preview-top-label">YOUR MARKETING WORKSPACE</span>
              <span className="preview-badge">Concept preview</span>
            </div>
            <div className="preview-body">
              <div className="preview-copy">
                <span className="preview-kicker">A LITTLE LESS TO DO</span>
                <h2>More clarity.<br /><span>More ways to be found.</span></h2>
                <p>One place to bring your local marketing content together.</p>
                <div className="preview-channels"><span>⌕ &nbsp; Search</span><span>✦ &nbsp; AI</span><span>◉ &nbsp; Social</span></div>
              </div>
              <div className="preview-content">
                <div className="preview-content-head"><span>✦</span><div><strong>Content for your business</strong><small>Illustrative examples</small></div></div>
                <div className="preview-item"><span className="preview-icon purple">▤</span><div><strong>Website content</strong><small>Answer customer questions</small></div><span className="preview-status">DRAFT</span></div>
                <div className="preview-item"><span className="preview-icon blue">⌖</span><div><strong>Google Business update</strong><small>Keep your profile current</small></div><span className="preview-status">DRAFT</span></div>
                <div className="preview-item"><span className="preview-icon pink">✧</span><div><strong>Social post</strong><small>Share what makes you different</small></div><span className="preview-status">DRAFT</span></div>
              </div>
            </div>
          </div>
          <p className="preview-disclaimer">Illustration of the planned experience, not a live product screen.</p>
        </div>
      </section>

      <section className="audience-strip" id="who">
        <div className="wrap">
          <p>MADE FOR THE BUSINESSES THAT MAKE OUR COMMUNITIES</p>
          <ul>{audiences.map((audience) => <li key={audience}>{audience}</li>)}</ul>
        </div>
      </section>

      <section className="section" id="how">
        <div className="wrap">
          <div className="heading">
            <p className="eyebrow">HOW IT WORKS</p>
            <h2>From your business to <span>better content.</span></h2>
            <p>Three simple steps, designed around the way you already work.</p>
          </div>
          <ol className="steps">
            {steps.map((step) => (
              <li className="step" key={step.number}>
                <div className="step-visual">
                  <span className="step-visual-label">{step.label}</span>
                  <div className="step-mini-card"><span className="step-mini-icon">✦</span><div><strong>{step.visual}</strong><small>{step.detail}</small></div></div>
                  <span className="step-visual-decor" aria-hidden="true">✧</span>
                </div>
                <div className="step-body"><span className="step-number">{step.number}</span><h3>{step.title}</h3><p>{step.body}</p></div>
              </li>
            ))}
          </ol>
          <p className="section-footnote">These are planned features. Growzen+ is not yet available.</p>
        </div>
      </section>

      <section className="section features-section" id="features">
        <div className="wrap">
          <div className="heading">
            <p className="eyebrow">WHAT WE&apos;RE BUILDING</p>
            <h2>Show up where your <span>customers look.</span></h2>
            <p>Useful content for your website, your local listing and the places people follow you.</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card feature-large">
              <div className="feature-icon purple">⌕</div>
              <h3>Website content for search &amp; AI</h3>
              <p>Help people understand what you do with helpful pages and posts about your services, your area and the questions customers ask.</p>
              <div className="search-example">
                <span className="search-example-label">ILLUSTRATIVE EXAMPLE</span>
                <div className="search-query">⌕ <span>emergency plumber near me</span></div>
                <div className="search-result"><span>yourbusiness.com</span><strong>Emergency plumbing in your area</strong><p>Learn about our services and how to get in touch.</p></div>
              </div>
            </article>
            <article className="feature-card">
              <div className="feature-icon blue">⌖</div>
              <h3>A more useful Google profile</h3>
              <p>Prepare updates for your Google Business Profile that keep your services and local presence front of mind.</p>
              <div className="feature-tag">LOCAL VISIBILITY <span>↗</span></div>
            </article>
            <article className="feature-card">
              <div className="feature-icon pink">✧</div>
              <h3>Social content, without the blank page</h3>
              <p>Turn your business details into social post drafts you can review and make your own.</p>
              <div className="feature-tag">CONSISTENT UPDATES <span>↗</span></div>
            </article>
          </div>
          <p className="section-footnote">Search engines and AI tools determine what they show; rankings and mentions aren&apos;t guaranteed.</p>
        </div>
      </section>

      <section className="section" id="results">
        <div className="wrap">
          <div className="heading">
            <p className="eyebrow">TRACK YOUR GROWTH</p>
            <h2>See progress in <span>plain English.</span></h2>
            <p>Your dashboard shows what was drafted, approved and published, alongside visibility trends.</p>
          </div>
          <div className="results-grid">
            <div><strong>+248%</strong><span>Search visibility</span></div>
            <div><strong>+141%</strong><span>Website visitors</span></div>
            <div><strong>+92%</strong><span>New customers</span></div>
          </div>
          <p className="section-footnote">Sample values for illustration only, not results we or any customer have achieved.</p>
        </div>
      </section>

      <section className="section features-section" id="pricing">
        <div className="wrap">
          <div className="heading">
            <p className="eyebrow">PRICING</p>
            <h2>One simple <span>plan.</span></h2>
            <p>Proposed pricing, subject to change before launch.</p>
          </div>
          <div className="pricing-card">
            <h3>Growth</h3>
            <div className="price">$79<small> / month</small></div>
            <ul>
              <li><Check /> AI business profile from your website</li>
              <li><Check /> Blog, Google listing and social drafts</li>
              <li><Check /> Approval queue and growth dashboard</li>
            </ul>
            <a href="/signup" className="btn">Start free <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </section>

      <section className="section control-section">
        <div className="wrap control-grid">
          <div>
            <p className="eyebrow">BUILT AROUND YOU</p>
            <h2>It&apos;s your business.<br /><span>You stay in control.</span></h2>
            <p>Good marketing should sound like you—and you should always know what&apos;s going out.</p>
            <a className="text-link" href="#start">Get early access <span aria-hidden="true">→</span></a>
          </div>
          <div className="control-card">
            <div className="control-row"><Check /><div><h3>Review before publishing</h3><p>Content is being designed to wait for your approval.</p></div></div>
            <div className="control-row"><Check /><div><h3>Keep your voice</h3><p>Make edits so your content reflects the business you know best.</p></div></div>
            <div className="control-row"><Check /><div><h3>Understand your progress</h3><p>Follow what was published and how search visibility is changing.</p></div></div>
          </div>
        </div>
      </section>

      <section className="section faq-section" id="faq">
        <div className="wrap faq-layout">
          <div className="faq-intro">
            <p className="eyebrow">GOOD TO KNOW</p>
            <h2>Frequently asked <span>questions.</span></h2>
            <p>Have another question? We&apos;d love to hear from you.</p>
            <a href="mailto:hello@growzen.ai" className="text-link">Get in touch <span aria-hidden="true">↗</span></a>
          </div>
          <div className="faq">
            {faqs.map((faq, i) => <details key={faq.q} open={i === 0}><summary>{faq.q}</summary><p>{faq.a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="section signup-section" id="start">
        <div className="wrap signup-panel">
          <div className="signup-copy">
            <p className="eyebrow">EARLY ACCESS</p>
            <h2>Let&apos;s make local marketing <span>feel lighter.</span></h2>
            <p>Join the list and we&apos;ll be in touch when Growzen+ is ready for early access.</p>
            <ul><li><Check /> Free to join, no payment needed</li><li><Check /> No commitment or ranking guarantees</li></ul>
          </div>
          <div className="start-card">
            <h3>Be first to hear from us</h3>
            <p>Share your website and email to join the list. This form does not generate a report.</p>
            <LeadForm />
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="wrap footer-row">
          <div><Logo /><p>A little more growth. A little less busywork.</p></div>
          <div className="footer-links"><a href="#how">How it works</a><a href="#features">What it does</a><a href="#faq">FAQ</a><a href="mailto:hello@growzen.ai">Contact</a></div>
        </div>
        <div className="wrap footer-bottom">© 2026 Growzen+ <span>Made for local businesses.</span></div>
      </footer>
    </main>
  );
}

