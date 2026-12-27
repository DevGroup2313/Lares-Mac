LARES  |  the page's checks

Ten checks, run with Node and Playwright against the page served from this folder
(any local web server, for example: python3 -m http.server 8195):

  node tests/check_page.js   http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_sphere.js http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_door.js   http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_rooms.js  http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_signin.js http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_guide.js  http://127.0.0.1:8195/lares.html [where the pictures go]
  node tests/check_keys.js   http://127.0.0.1:8195/lares.html [part ...]
  node tests/check_sheet.js  http://127.0.0.1:8195/lares.html [part ...]
  node tests/check_hardware.js http://127.0.0.1:8195/lares.html [part ...]
  node tests/check_author_studio.js http://127.0.0.1:8195/lares.html [where the pictures go]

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
From 0.12 it goes by the new sign-in: first-time words for each new person, a passkey of
twelve characters that is not easily guessed, and the household's list in its new form.
check_keys.js: the keys (from 0.12), by attacking them as one who can write the app's own
store would. Its parts run side by side, about a minute in all, and each can be run alone:
argon (Argon2id against the reference implementation's answers; the passkeys refused and
taken; the suggestions), level (what a room keeps opens to its level only, a page made to
say more opens nothing; raised, and brought down), stranger (another household's list put
in the place of this one, alone and with its mark; the list taken away; the owner puts it
back), older (yesterday's list put back, alone and with its mark; one who was removed),
move (a household Lares 0.11 made, tests/household_0_11.json, moved over), change (a
passkey changed), without (no worker, and no memory for Argon2id), rules (no other script
runs, and nothing is asked of any address).
check_sheet.js: the recovery sheet (from 0.13), and the new data key given whenever a way
in changes. Its parts run side by side, about a minute in all, and each can be run alone:
made (the sheet made, shown once and kept nowhere, everything sealed anew, and the seal
opened again from the two papers by Node's own cryptography), forgotten (the ten words
alone, slips named by their rows, another sheet, the open code in the key's place, both
papers, Try my two papers, a sheet replaced), older (an older record put back opens nothing
kept since), stopped (Lares stopped after each single writing of a change, and still
whole), devices (one sheet for two devices), others (those who are not the owner), paper
(the printed page, by day and by night, and a telephone, which does not print).
check_hardware.js: hardware keys (from 0.14), with keys made of software; no real one is used.
check_author_studio.js: Lares' own Author Studio (from 0.17): its key beside Display; the three rooms; the room making way; a key of
the top bar chosen, its menu shut; Rewrite; a count and a device of the household left alone; Add after; the look in Lares' gold, clear
of the bar and the part; a key moved; Around it; Delete; Copy and Paste; Undo; another room with its own change; a part of the side list
chosen from the studio's list; Changes; Versions; every change taken back; kept over a reload; by Night; the version 0.17.
Its parts run side by side, a little over a minute in all, and each can be run alone:
without (nothing asked and nothing changed for whoever has none; no word of it where the
app cannot reach one), one (a key added, the seal opened again by Node's own cryptography,
the key taken out), used (another's key, its PINs, a passkey changed, a key that shuts
itself), refused (each thing that makes a new key weak; a touch), spare (a second, one
fewer, and none), lost (the two papers), sealed (a sheet or a key taken out of the record,
a stranger's key put in), older (a household Lares 0.13 made, tests/household_0_13.json),
stopped and stopped2 (Lares stopped after each single writing), others (those who are not
the owner). Every card is held against its words' contrast, by day and by night, and against
the smallest window. PICS=<folder> keeps their pictures.
With virtual_key.py --serve 8197 beside it and KEYS=http://127.0.0.1:8197, the same story
goes through lares_keys.py and the computer's own smart card service.
check_card.py: lares_keys.py alone, through a real smart card service (on Linux: pcscd and
vsmartcard-vpcd, whose reader is given the name "Yubico YubiKey OTP+FIDO+CCID" in
/etc/reader.conf.d/vpcd), with virtual_key.py's software key; and that key itself, held
against Yubico's own tool with --ykman <where ykman is>.
card_layout.py: what lares_keys.py gives the smart card service, held against the system's
own header, compiled on the spot. key_in_window.py: a key in the app's own window, on a Mac
or on Windows. Both run in GitHub's cloud (.github/workflows/hardware-key.yml).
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
check_store.js: the device's own protected store (from 0.15), with a device made of software
round the page; no real one is used. Run its parts in three goes, each a minute or a little
more: moved, copied, turned and slow; face, lost and taken; ways, without, stopped, stopped2
and stopped3. moved (a household of 0.14 whose Cleo opens straight away: her key sealed by
the tablet, her pair and the levels' keys changed at the owner's next going in, and what an
old copy of the files opens now), copied (the files on another device open nothing of hers;
started again; removed, and forgotten by the tablet), turned (from opening straight away to
a passkey, and back), slow (the app slow to answer), face (Face ID beside the passkey: the
sheet first, put away, refused, shut, a copy on another iPhone, the seal opened by Node's
own cryptography, taken away), lost (Face ID set up anew; the two papers; a passkey and a
sheet changed), cut (a tablet switched off before its files are written down; its code taken away altogether),
taken (the half taken out of the record by one who can write the files),
ways (Touch ID, a code, a fingerprint, a tablet that cannot ask), without (a device with no
code; a Mac, a Windows computer, a Mac without the chip), stopped to stopped3 (Lares stopped
after each single writing). Each card is read by day and by night.
store_in_window.py: the computer's own store (from 0.15) in the app's own window, on a Mac or
on Windows, with the system's real store; run by .github/workflows/hardware-key.yml.
enclave_next.py: what a Mac's security chip sealed for one version of Lares opens for the next
(from 0.15): another program, under another name and signature, is given it. Run there too.
enclave_asks.py: the keys that ask for a face, a finger or the code, on a real Mac's chip with
nobody to answer: made, and shut (Apple's simulator of an iPhone makes none, so it cannot say)
window_seal.py: the window's size kept from one start to the next, and the knot as each copy's own icon on a
Mac with macOS 26 (from 0.16), with the window and the screen stood in for: python3 -I tests/window_seal.py
