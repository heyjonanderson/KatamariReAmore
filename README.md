# Katamari Re-Amore

A fan port of Katamari Amore, the 2011 iOS game (version 1.3.2). It runs in a browser on phones, tablets, and computers, and as a program on Windows, Mac, and Linux. An Android app is coming later.

All 18 stages, the three extra stages, and every mode are playable, in English, French, German, Italian, Spanish, and Japanese.

## Setup

There are no game files in this repo. You need your own copy of the iOS app as a decrypted IPA. A file straight from the App Store is encrypted and won't work. The port was made with this file:

`jp.co.bandainamcogames.NBGI0069-iOS4.3-(Clutch-2.0.4).ipa`

If you've misplaced your copy, I'm sure someone on the INTERNET has ARCHIVEd it.

1. Open the [game page](https://heyjonanderson.github.io/KatamariReAmore/) and drop your IPA on it.
2. Wait. It takes under a minute and about 250 MB of browser storage.
3. Press Play.

The game is built on your device and nothing is uploaded. You only do this once per browser.

### Desktop versions

Download yours from the [Releases page](https://github.com/heyjonanderson/KatamariReAmore/releases/latest), unpack it, start it, and drop your IPA on the window. They work offline and keep their own records, apart from the browser.

- **Windows:** start `katamari.exe`. If Windows shows a blue warning, click More info, then Run anyway.
- **Mac:** macOS 11 or later. macOS blocks the app the first time. Go to System Settings > Privacy & Security and click Open Anyway.
- **Linux and Steam Deck:** start `katamari`. It is built for x64.

Keep the `res` folder next to the program on Windows and Linux.

### Full screen

On a phone or tablet, add the game to your home screen. It opens without the browser's bars and works offline.

- **iPhone and iPad:** do this before you import. Open the game page in Safari, tap Share, then Add to Home Screen. Open the game from its new icon and import your IPA there. The app keeps its own import and records, apart from the browser. Removing the icon deletes both.
- **Android:** open the game page in Chrome, then choose Add to Home screen or Install app in the menu. The app uses the same import and records as Chrome.
- **Computer:** press F11, or Control+Command+F on a Mac.

## How to play

Roll into things that are smaller than your katamari and they stick to it. The bigger it gets, the bigger the things it can pick up. Hit something too big at speed and you'll lose a few.

| Mode | Goal |
|---|---|
| Story | Roll up what the King asks for before time runs out |
| Time Attack | Get as big as you can before time runs out |
| Exact Size | Stop as close to the target size as you can |
| Eternal | No goal and no timer |

Clear a stage in Story to open the next one. Each pack also has an extra stage (Pac-Man, Tekken, or Galaga), which opens when you find its item. If you'd rather skip all that, the stage screen has a button that opens everything.

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Roll and steer | WASD or arrows, or drag with the mouse on the left side | Drag on the left side |
| Dash | Shift or Space | Dash button |
| U-turn | Q or E | Orange button |
| Royal Look: look around the katamari | Hold V or the right mouse button | |
| Prince Look: see what the Prince sees | Hold C | |
| End an Exact Size or Eternal run | X | Stop button |
| Pause | Esc or P | Red tab |
| Restart | R | Pause menu |
| Sound on or off | M | Pause menu |
| Menus | Arrows or WASD, Enter, and Esc | Tap |
| Full screen (desktop versions) | F11 or Alt+Enter, or the button on the stage pack screen | |
| Quit (desktop versions) | Alt+F4, Cmd+Q on a Mac, or Quit Game on the stage pack screen or in the pause menu | |

During either look, steer or move the mouse to turn the view. The mouse wheel, dash, and U-turn zoom. The katamari stays put, but the clock keeps running. Classic has neither.

### Gamepad

The two sticks are the two sides of the katamari, like in the console games.

| Input | What it does |
|---|---|
| Both sticks the same way | Roll that way |
| One stick | Turn |
| One stick up, the other down | Spin in place |
| Sticks up and down in turns, RT, or A | Dash |
| Both sticks pressed in, LT, or B | U-turn |
| Hold RB | Royal Look. Either stick turns the view, RT zooms in, LT zooms out |
| Hold LB | Prince Look, with the same sticks and triggers |
| X | End an Exact Size or Eternal run |
| Start | Pause, or skip the King |
| D-pad or left stick, A, and B | Menus: move, pick, and go back |
| LB and RB | Turn pages in the Collection |

To play with one stick, turn on One-stick control in Options, under Controls. Either stick then rolls and steers, like the stick on a touch screen. Dash with RT or A.

Restart and sound have no button to start with, but you can give them one.

The gamepad rumbles when you bump into things. You can turn that off in Options, under Controls. On the web it needs a browser with gamepad rumble, like Chrome or Edge.

### Change the controls

Go to Options, in the menus or the pause menu, then Controls > Keys and Buttons. Each action takes two keys or mouse buttons and two gamepad buttons. If you pick one that's already in use, the two swap. Reset puts everything back.

## Difficulty

- **Amore** is the default: the original with small fixes and comforts.
- **Classic** plays like the original.
- **Easy** adds a minute, never runs out of dash, and nothing falls off. Ghosts and bullets in the extra stages do no harm. It doesn't save records.

Each preset is a set of switches, and you can change any of them in Options, in the menus or the pause menu. Your own mix is saved as Custom. It saves records to Amore, unless one of the options that belong only to Easy is on.

| Option | What it does | Amore | Classic | Easy |
|---|---|---|---|---|
| Climb faster | The katamari climbs walls faster | on | off | on |
| Climb straight up | No sliding sideways on a wall | on | on | on |
| Dash refills | You get your breath back when you stop dashing | on | off | on |
| Endless dash | The dash never runs out | off | off | on |
| Nothing falls off | A crash knocks nothing off | off | off | on |
| Objects sink in faster | Objects sink into the katamari four times faster | off | off | off |
| Extra minute | 60 more seconds wherever there is a time limit | off | off | on |
| Calm start | No drop and bounce at the start of big stages | on | off | on |
| Open first gateway | Space Colony: the first gateway doesn't block a small katamari | on | off | on |
| Royal Warp | The King says sorry when you fall off the map | on | off | on |
| Wide view | Shows more on wide screens | on | off | on |
| See far | Objects in the distance don't disappear | on | on | on |
| Flat light on the ball | No shading on the katamari itself | on | on | on |
| See-through view | You can see through what's in front of the katamari, in the shape of what the King wants | off | off | off |
| Bigger see-through opening | A bigger opening for See-through view | off | off | off |
| Last object at bottom left | The last object you rolled up shows at the bottom left. Off: top right | on | off | on |
| Dotted line to the last object | A dotted line from the last object to its picture | on | off | on |
| Katamari Damacy clock | The hand goes around once a minute | on | off | on |
| Mode text | The goal and the number of objects under the size | on | off | on |
| Sizes in the Collection | The Collection shows how big you need to be for each object | on | off | on |
| Smooth keyboard steering | Keyboard steering eases in and out | off | off | off |
| Repeating object sounds | Sounds of objects on the katamari keep repeating | off | on | off |
| Easier Perfect | Exact Size counts as perfect within 1 percent | on | off | on |
| Dots left | Pac-Man: the big number is the dots left | on | on | on |
| Combo for any three tricks | Kuma: any three tricks show the combo picture | on | off | on |
| No harm | Pac-Man: ghosts don't stun you or cost points. Galaga: bullets don't knock anything off | off | off | on |

Lighting, textures, volume, rumble, an FPS counter, and always showing the touch buttons are in the options too. The language is on the title screen, and in the options on the UI Display page.

## Run it locally

`python3 serve.py`, or `serve.bat` on Windows, then open the address it prints. There is no build step.

## What's in the repo

- `menu.html`, `game.html`, `import.html`, and the scripts next to them: the web version, in plain JavaScript and WebGL
- `sim.js`: rules and physics. `game.js`: drawing and HUD. `menu.js` and `pause.js`: menus
- `ipa.js`, `import_worker.js`, and `imp/`: the importer, which builds the game from an IPA
- `uprez.js`: enlarges and sharpens the menu pictures during the import
- `native/`: the native version, in C with SDL3. Build steps are in [native/README.md](native/README.md)
- `tests/`: Node and browser tests. Most need an imported game in `data/`, `audio/`, and `ui/`
- [SPEC.md](SPEC.md): the app's file formats

## License

The code is under the [MIT license](LICENSE). That does not cover the artwork by NonnyJonny (`art/`, `ui/`, and the pictures in `native/res/`), the fonts and libraries, which have their own licenses (`native/res/LICENSES.txt`, `native/third_party/`), or anything that belongs to Bandai Namco.

## Credits

Artwork by NonnyJonny. Thanks to NonnyJonny and Tomgoof for playing it over and over.

This is a fan project. It is not made or approved by Bandai Namco. Katamari and its characters belong to Bandai Namco Entertainment.
