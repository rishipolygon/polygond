import { useSubscribe, BUTTONDOWN_USERNAME } from '../lib/subscribe.js'

export default function Subscribe() {
  const { email, setEmail, status, submit } = useSubscribe('section')

  return (
    <section className="subscribe">
      <div className="subscribe-inner">
        <div className="subscribe-copy">
          <span className="kicker">Subscribe</span>
          <h2>Get the weekly brief.</h2>
          <p>
            One page every Monday: the three changes in energy and AI power that
            mattered, why, and the dates to watch. Unsubscribe in one click.
          </p>
        </div>

        <div className="subscribe-action">
          {status === 'done' ? (
            <p className="subscribe-msg">
              {BUTTONDOWN_USERNAME
                ? 'Almost done. Check your inbox and confirm your email.'
                : "You're on the list. Talk soon."}
            </p>
          ) : (
            <form className="subscribe-form" onSubmit={submit}>
              <input
                type="email"
                required
                placeholder="you@email.com"
                aria-label="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : 'Subscribe'}
              </button>
            </form>
          )}
          {status === 'soon' && (
            <p className="subscribe-msg">
              Email signup is coming soon. Check back shortly.
            </p>
          )}
          {status === 'error' && (
            <p className="subscribe-msg">
              Something went wrong. Please try again.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
