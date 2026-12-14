LARES  |  the page's checks

Six checks, run with Node and Playwright against the page served from this folder
(any local web server, for example: python3 -m http.server 8195):

  node tests/check_page.js   http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_sphere.js http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_door.js   http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_rooms.js  http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_signin.js http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_guide.js  http://127.0.0.1:8195/lares.html [where the pictures go]

check_page.js: no errors; the side bar folds away and comes back, and the fold is kept
across a new start; the top bar's fold, and the person key, which waits for someone to be
in (from 0.8); About; Help; the narrow widths.
check_sphere.js: the sphere as one key: every part of it lifts under a mouse, sinks
when pressed, and a press on it opens the next device, turning the sphere to bring
that device's jewel to the front; the knot at its heart plays and shows no card (from 0.4);
Motion: Still; the keyboard; a finger.
check_door.js: the door at the start (from 0.3): the constellation by default, the sphere
and the vault chosen under Display (from 0.4 the door has no chooser of its own), and kept
from one start to the next; going in through each, and the sound for entering Lares, once;
the first card, and Back; the knot in the top bar opening the door again; the light at its corner; the
switch that opens straight to the app; the Guide and Help; the keyboard; Motion: Still; the
app behind the door out of reach and its drawings at rest; eight window sizes, each door;
and the sphere and the vault standing whole in the window at six of a computer's sizes, a
shorter window never showing a larger figure (from 0.7). From 0.8 the door is the
sign-in's: before Lares is made yours it has one star, You, whose card makes Lares yours
or, with Not now, lets you look around first; check_door.js goes in that way.
It draws with WebGL in software (Chromium's SwiftShader), so it is slower than the others.
check_rooms.js: the rooms (from 0.5; from 0.11, the one name, Lares, with none to
choose in Settings or in Display): each opens at its top, with its name in the window's
title, its mark of the example (but the Guide and Settings) and a key back to Home; every
key in every room answers; the keys that change what a room shows; Home's keys that lead to
the rooms; the keyboard's focus; Settings, whose choices are kept and can be forgotten;
Display, which stays open while its choices are pressed; the name of a switch under Alerts,
which turns it (from 0.6); the Guide's parts under their divider tabs, each with its words,
and the tabs by the keyboard (from 0.9); and nothing spilling sideways at four widths, by
day and by night. A key that starts the tour counts as answering, and the tour is ended
before the next key is pressed.
check_signin.js: the sign-in, the people and their levels (from 0.8): the first start; the
ten words, two of them asked back; what is kept (neither the passkey nor the words in the
clear; the rounds; the sealed data key; the household's list, its signature checked with
the browser's own WebCrypto); Lock now; a wrong passkey; adding people at each level, with
a passkey of their own or straight away; each one's first passkey; the rooms each level
reaches; each person's own look, sealed; a forgotten passkey and the ten words; switching
person; the owner's hand on levels, on starting a space again and on removing someone; a
list changed outside Lares, and one signed with another key; five wrong passkeys and the
lock after time away, with the page's clock run forward. From 0.10: the ten words checked
one by one (a word not among Lares' named by its number, with the nearest; a phrase of
nine or eleven words told by its count; the words kept in the field after a refusal; a
British spelling read as the list's own), and the Caps Lock note under the passkey fields,
shown while Caps Lock is on and gone when it is off, by day and by night, each look its
own, its words at 4.5 to 1 or more in every palette.
check_guide.js: the Guide and the tour (from 0.9): the door's Take the tour and Read the
Guide; the Guide's head, its counts and its keys; the open golden book (its contents, the
chapter to take next and its gold plaque, its lean toward the pointer); the tour chapter
by chapter and What is new; every part under its divider tab, with Show me and the key
that opens its room; Help and F1 at the part of the room in hand; Show me and End the
tour, with everything put back; the tour itself (the arrows, the cards between chapters,
what it presses, Chapters, Escape, Back, a card moved by hand, Home's choices and both
folds put back); Carry on; the end and its first steps, Make Lares yours opening the door
at You; Motion: Still; then, with an invented household made through the sign-in, Who
is in, a shorter tour at A little with the parts beyond it saying so, a night look at
Some, each person's place in the tour their own, and a phone's width.
The door stands over the page at each start: check_page.js, check_sphere.js and
check_rooms.js set it aside after each load, as they check the page behind it;
check_guide.js goes in by the door's own keys.

Each line says PASS or FAIL; the last line counts them. They use the page's example
home only (invented devices) and, for the sign-in, an invented household (Ora, Bram,
Cleo, Ida and Eli; for the Guide, Mira, Pip and Wren); they read and write nothing of anyone's.
