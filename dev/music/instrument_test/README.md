# Instrument test

Bosca Ceoil's presets do not all play at the written pitch, and some are much quieter than others. Before writing the
minigame songs, every new preset was given one held A (written A4, 440 Hz) in `calib_1.ceol` and `calib_2.ceol`,
exported, and measured. `calib.py` writes the two test songs. `presets.json` is every preset with the number, type and
colour that Bosca Ceoil Blue 3.1.2 writes for it, read from its source (`globals/VoiceManager.gd`).

| Preset | Sounds at | Level (dB, same note and volume) |
| --- | --- | --- |
| CHIPTUNE Pulse Wave | two octaves up | -27 |
| MIDI Orchestra Hit | two octaves up | -32 |
| MIDI Rock Organ, Church Organ | as written, with a strong octave below | -22, -26 |
| MIDI Distortion Guitar | mostly the third harmonic (not used) | -28 |
| MIDI Xylophone | as written | -41 (very quiet) |
| MIDI Pizzicato Strings | as written | -38 (very quiet) |
| MIDI Honky Tonk | as written | -34 |
| MIDI Tuba, Trumpet, Trombone, Clean Electric, Acoustic Bass, Clarinet, Harpsichord, Tenor Sax, Overdriven Guitar, Saw Lead, Synth Bass 1, Brass Section, Steel Guitar, Pick Bass, Harmonica, Voice Oohs, Tubular Bells, Fretless Bass, Celesta, Music Box | as written | -16 to -27 |

Measured earlier, for the first two batches: Glocken 1 an octave up, Marimba (BELL) an octave down, Electric Piano #2 an
octave up, Whistle 1 two octaves up.
