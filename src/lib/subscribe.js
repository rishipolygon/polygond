import { useState } from 'react'

// Email signup shared by the Subscribe section and the in-note nudge.
//
// Web3Forms (no account: get a free access key at https://web3forms.com by
// entering the address where you want to receive notifications). The key is
// safe to commit: it only ever forwards mail to the address that registered it.
// Until it's set, the form says signup is coming soon.
const WEB3FORMS_KEY = 'f90886ae-de67-46c4-9907-1f0851ef90a5'

// Cloudflare Worker that records the email in the repo's subscribers.csv and
// opens a notification issue. Leave blank until deployed (see
// workers/subscribe/README.md); signups still notify via Web3Forms meanwhile.
const SUBSCRIBE_STORE_ENDPOINT = ''

// Buttondown keeps the mailing list and sends the weekly brief. It sends the
// confirmation email (double opt-in) and adds the unsubscribe link, which CASL
// requires. Set this to your Buttondown username (buttondown.com/<username>).
// Until it is set, signups only reach you through Web3Forms.
export const BUTTONDOWN_USERNAME = 'polygondigital'

// Buttondown's public embed endpoint needs no key. Its reply is a redirect we
// cannot read cross-origin, so the request is sent no-cors and trusted.
async function addToList(email, source) {
  if (!BUTTONDOWN_USERNAME) return
  const body = new FormData()
  body.append('email', email)
  body.append('tag', source)
  body.append('tag', 'weekly-brief')
  await fetch(`https://buttondown.com/api/emails/embed-subscribe/${BUTTONDOWN_USERNAME}`, {
    method: 'POST',
    mode: 'no-cors',
    body,
  })
}

// Remembered on this device so the nudge stops asking someone who signed up.
const SUBSCRIBED_KEY = 'pd-subscribed'

export function isSubscribed() {
  try {
    return localStorage.getItem(SUBSCRIBED_KEY) === '1'
  } catch {
    return false
  }
}

// Fire-and-forget: persist the email to the GitHub distribution list. Never
// blocks or fails the user-facing flow.
function recordToGitHub(email) {
  if (!SUBSCRIBE_STORE_ENDPOINT) return
  fetch(SUBSCRIBE_STORE_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  }).catch(() => {})
}

// status: idle | sending | done | soon | error
export function useSubscribe(source = 'section') {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle')

  async function submit(e) {
    e?.preventDefault()
    if (!WEB3FORMS_KEY) {
      setStatus('soon')
      return
    }
    setStatus('sending')
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          email,
          subject: 'New Polygon Digital subscriber',
          from_name: 'Polygon Digital',
          source,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success) {
        await addToList(email, source).catch(() => {})
        recordToGitHub(email)
        try {
          localStorage.setItem(SUBSCRIBED_KEY, '1')
        } catch {
          /* private mode: fine, the nudge may ask again next visit */
        }
        setStatus('done')
      } else {
        setStatus('error')
      }
    } catch {
      setStatus('error')
    }
  }

  return { email, setEmail, status, submit }
}
