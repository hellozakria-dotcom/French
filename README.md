# Français: French in Action

A small installable web app (PWA) for learning French with the *French in Action* series, built like the Russian app:
interactive clips, exercises, Anki-style cards (Again / Hard / Good / Easy), a tap-any-word dictionary, an AI helper, known-words counter, XP and streaks.

## Privacy: the clips are not in this repo
The episodes belong to their owners. This repo holds only the app code, the dictionary (`content/lex.json`) and my own
explanations and questions (`content/eNN.json`). The clips, the French lines and the stills live in a **private pack**
(`FIA-NN-pack.zip`) that you import once in the app (**Home → Choose pack**). It is stored in the browser's IndexedDB on that device only.

## What each clip has
- Play, slow (0.75× / 0.5×), loop one line, previous / next line, tap a line to hear it again
- French subtitles on/off, English on tap; tap any word for meaning, pronunciation, gender, forms and present-tense conjugation, and add it to your cards
- A "why it's like this" note for the key line
- Exercises: fill the missing word, who said it, put the lines in order, listen and type, comprehension questions, shadowing (record yourself and compare)
- Finishing a clip turns its key sentence and new words into cards; every card gets its own picture

## Building an episode (tools/)
- `tools/lex_eNN.txt`: dictionary entries (lemma, gender, meaning, pronunciation, forms, conjugations) → `python3 tools/build_lex.py work/lines.json`
- `tools/clips_eNN.txt`: titles, key line, grammar note and questions for each clip → `python3 tools/build.py NN work/`
- `tools/emoji.py`: Fluent 3D emoji picture cards, used where a video still is not suitable
