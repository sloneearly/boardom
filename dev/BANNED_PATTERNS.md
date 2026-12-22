# Banned patterns

Things that make game text and screens read as machine-made. Check new work against this list before it goes in.
Add to it when a new tell turns up. The tells drift, so reread the research every few months (`ANTI_SLOP_CHECKLIST.md`).

## Writing

- No em-dashes or en-dashes.
- Show, don't tell (Slone). No caption under a button that says what the button already says, and one sentence unless a second one is needed.
- No "it's not X, it's Y" and no "Not X. Just Y."
- No one-word closers after a line: "Classic." "Bold." "Tragic." "Mostly." "Allegedly."
- No line that explains its own joke: "You get it." "Easy. Right?"
- No joke that is just a noun from the show (soup, hats, taxes) standing where a joke should be.
- No two lines in one list with the same shape. If a list has "{win} X. {lose} Y." once, it has it once.
- No lists of three where the third item is the gag.
- No telegram speech: a host line built from clipped fragments ("Office chairs. Three laps. Mind the wrecking ball."). Say it as one sentence, the way a person would out loud. This was in nearly every minigame.
- Not every line can start with "Nobody". It is the easy way to write an empty result, so it ends up everywhere.
- No meme templates: "Thumb status: destroyed." "X hate this."
- No hype words or all-caps hype in descriptions.
- No names made of stacked puns.
- No apology for a thin game ("There is no strategy"). Fix the game or bench it.
- Contractions where a person would use them.
- A rule card is one or two plain lines.
- A host line should point at something that just happened: who, how many, how many times in a row.

## Screens

- No purple or indigo gradient as a background.
- No two places made of the same walls. A new first-person game gets its own entry in `js/places.js`.
- No line of small blobs under an empty set. Use the width of the stage.
- No private copy of a shared piece (score cards, signs, name tags). They live in `js/show.js`.
- No new TV text under 14 px if people need to read it from the couch.
- No cards inside cards. No identical grids of cards on screen after screen.
- No emoji as icons.
- No bounce on things that only appear. Bounce is for things the player pressed.
- No developer text (key lists, debug labels) where players can see it.
- No perfect circles or ellipses for anything alive. Use the wobble.
- No raster images in a different style from the ink drawings.
- No generated images, music or voices. Ever.

## Sound

- No stock announcer line that belongs to another kind of game.
- No stock impact sound without a little random pitch.

## Honesty

- Every line in `js/credits.js` and in the README's "How this was made" has to be exactly true today.
- A credit for Slone's voice, crowd, theme or prompts goes in only after the recording or the writing exists.
