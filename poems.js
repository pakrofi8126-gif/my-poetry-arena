/* =========================================================
   poems.js — the only file you need to edit to add poems.

   HOW TO ADD A POEM
   1. Copy one whole { ... }, block below and paste it at the TOP of
      the POEMS list (newest first).
   2. Give it a unique `slug`: lowercase letters, numbers, hyphens only.
      Its link will be  https://pakrofi8126-gif.github.io/my-poems/#your-slug
   3. Write the poem in `body` using Markdown:
        - one line per line of the poem
        - a blank line between stanzas
        - *italics*, **bold**
        - leading spaces indent a line
   4. Optional fields: date, epigraph, notes, audio (see samples).

   TIPS
   - Do not use a backtick ( ` ) or the characters ${ inside a poem.
   - notes[].line must match the poem's text exactly (one line, or part
     of one line). notes[].type is "underline" (default) or "highlight".
   - audio: path to a file in your repo, e.g. "audio/my-poem.mp3".
   ========================================================= */

const SITE = {
  title: "Poems",
  author: "Your Name",
  tagline: "Small things, written down."
};

const POEMS = [
  {
    slug: "instructions-for-planting",
    title: "Instructions for Planting",
    date: "2026-11-02",
    notes: [
      {
        line: "by being wrong twice.",
        note: "A garden lesson from my first failed attempt. The second failure taught me more.",
        type: "highlight"
      }
    ],
    body: `Dig it shallow.
Most things that want to live
want to be near the light.

Press the soil down with your thumb
the way you'd close a hand
over a secret.

Water it more than you think,
then less than that.
Learn the difference
by being wrong twice.

*Do not stand over it.*
Growing is not a thing
that happens while you watch.`
  },

  {
    slug: "what-the-river-keeps",
    title: "What the River Keeps",
    date: "2026-10-14",
    epigraph: `*everything flows*
— attributed to Heraclitus`,
    audio: "audio/what-the-river-keeps.mp3", // sample path: add a real file to try the player
    notes: [
      {
        line: "a sheet of listening",
        note: "This image arrived first. The rest of the poem grew around it.",
        type: "underline"
      },
      {
        line: "was the most honest answer I'd had.",
        note: "The line I rewrote the most. Earlier drafts tried to explain too much.",
        type: "highlight"
      }
    ],
    body: `The river does not keep the boats.
It keeps the sound they made
going over, a long low syllable
the banks still hold.

It does not keep the names
we dropped from the footbridge
with a coin, or a stone,
or a thing we meant to forget.

    It keeps the weight.
    Every pebble knows exactly
    how far it was carried.

By evening the water goes the colour
of old pewter, then of nothing —
a sheet of listening
laid across the valley.

I came here to be told something.
I stayed because it never spoke,
and the not-speaking
was the most honest answer I'd had.

Walking back, I carry a little river
in the cuffs of my trousers,
in the quiet of my hands:
proof that I was held, and let go.`
  },

  {
    slug: "small-hours",
    title: "Small Hours",
    date: "2026-09-21",
    epigraph: `*the night keeps its own accounts*`,
    notes: [
      {
        line: "let the cold teach me my weight.",
        note: "Written after a night I couldn't sleep, the week I moved house.",
        type: "underline"
      },
      {
        line: "a sentence I should have said",
        note: "I still don't know what the sentence was. That's the point of the line.",
        type: "highlight"
      }
    ],
    body: `The kettle ticks as it cools,
a small clock in a dark kitchen.
I have been awake long enough
to hear the house exhale.

Somewhere a fridge shudders and settles.
Somewhere a pipe remembers water.
I stand barefoot on the tiles
and let the cold teach me my weight.

    What was I carrying all day?
    Names, errands, a sentence I should have said
        and didn't.

By morning it will all be lighter,
or I will have learned to carry it.
For now the window is a dark mirror
and I am a person holding a cup.`
  }
];
