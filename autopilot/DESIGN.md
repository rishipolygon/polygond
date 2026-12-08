# Polygon Digital: design philosophy

Based on polygond.com as it looked on December 4, 2026.

## The idea: show the work

Polygon sells one thing: a view you can check. The design's job is to put the
number, its unit and its source in front of the reader, then get out of the way.

If an element does not help someone understand or trust a claim, it needs a very
good reason to be there.

## Five principles

**1. The number is the picture, the photo is the place.**
Inside a note, imagery is figures and charts. A large "122 GW" with a clear label
beats any graphic. Each note also has one real photograph of the physical thing
it is about (the plant, the wires, the tanker, the trading floor). It is used for
the thumbnail, the top of the note and the share cards. No generic stock photos,
no mascots, no AI-made images, no photo that centres on a named person. Photos come from
Wikimedia Commons under an open licence and always carry a credit.

**2. Black, white and grey.**
Colour is not used to decorate or to emphasise. Emphasis comes from size, weight
and contrast: the series that matters is near black, everything else is grey.

**3. Calm, so the claim can be strong.**
The writing takes a position. The page does not need to shout as well. No
tickers, heatmaps, hover panels, "signals" or 3D.

**4. Plain words.**
A newcomer should understand every heading and label. Say what a thing is.

**5. One identity everywhere.**
Someone who sees an Instagram slide and then opens the site should know they are
the same publication.

## The system

| Element | Rule |
|---|---|
| Page | Soft grey ground, white cards for content |
| Text | Near black `#18181b` for what matters, `#52525b` for supporting text |
| Type | Plus Jakarta Sans everywhere, site and slides |
| Slides | Dark background, the one deliberate difference from the site |
| Shape | Rounded cards, pill buttons and nav, soft shadows |
| Charts | One finding per chart, stated in the title. Direct labels. Source underneath |
| Motion | Slow and small. Off when the reader asks for reduced motion |
| Mark | The nested hexagon with the Polygon Digital wordmark |
| Photos | One per note, full colour, cropped by `photo_focus`, dark scrim under any text, credit shown |

**Where decoration is allowed:** the homepage hero only. The soft glow, gradient
pill and floating icons give the front door some character. Research pages, note
pages, charts and social slides stay plain.

## Two tests before anything ships

1. Can a reader find the main number and its source in five seconds?
2. Remove one element. If nothing is lost, leave it out.

## Where the current work falls short

1. **Small grey text is faint.** `#71717a` on the grey section background is
   about 4.1 to 1 contrast, under the 4.5 to 1 standard for small text. Use
   `#52525b` there.
2. **Key figure labels on notes are hard to read.** The text under the big
   numbers is tiny and long. Shorten the labels and set them larger, in
   sentence case.
