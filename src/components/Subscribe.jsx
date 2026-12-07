import { useSubscribe } from '../lib/subscribe.js'

export default function Subscribe() {
  const { email, setEmail, status, submit } = useSubscribe('section')

  return (
    <section className="subscribe">
      <div className="subscribe-inner">
        <div className="subscribe-copy">
          <span className="kicker">SUBSCRIBE</span>
          <h2>Get the next note.</h2>
          <p>
            No spam, no schedule promises. Just an email when something new
            is published.
          </p>
        </div>

        <div className="subscribe-action">
          {status === 'done' ? (
            <p className="subscribe-msg">You're on the list. Talk soon.</p>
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
                {status === 'sending' ? 'SENDING…' : 'SUBSCRIBE →'}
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
