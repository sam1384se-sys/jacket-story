# Jacket or Run — فرار از پزشکیان

[Play in your browser](https://pezeshkian-game.neda1.paasta.app/) · [فارسی](README.fa.md) · [Contributing](CONTRIBUTING.md) · [Asset credits](ASSETS.md)

> [!NOTE]
> This is an unofficial fork of [aivizheh/pezeshkian-game](https://github.com/aivizheh/pezeshkian-game). It keeps the original round and adds a story mode of 16 chapters, about five hours long, in the streets behind the gate. [Play the story in your browser](https://jacket.sam4.lol).

The original game is by **Amirhossein Avizheh — AiVizheh**. The story mode is by **Saman Asekhi — Saman Designer**.

![Your own gate and the snowy street behind it](docs/screenshots/story-street.jpg)

## Story mode

- 16 chapters with scenes made for the game, eight endings and closing credits. Once the story is finished, every ending can be opened from the menu.
- Every line is spoken in Persian, with synthetic voices.
- The cold is a real threat: drink tea, or pick up one of thirty lost jackets.
- A town map in place of an arrow, rooms with a gramophone where the story can be saved by hand, and a save after every step.
- Up to several players on one device. Each has their own story, achievements and records.
- Keyboard and mouse, touch, and PS4, PS5 or Xbox controllers.
- Three levels of picture quality. The lowest is for old phones. The sharpness also follows the speed of the device.

Every politician in it is a fictional caricature in a satire. No line is a real quotation.

![The gate of the player's house, made in Blender](docs/screenshots/story-gate.jpg)

### Offline apps

Each contains the whole game and never uses a network.

| App | Build |
| --- | --- |
| Android 7 or newer | [`apps/android/build.sh`](apps/android/build.sh) |
| Windows 10 or newer, 64 bit | [`apps/windows/build.sh`](apps/windows/build.sh) |
| PlayStation 4 with GoldHEN | [`apps/ps4/build.sh`](apps/ps4/build.sh) |

Each script says at its top what it needs. The signing key of the Android app is not in this repository. The PlayStation 4 package needs a console that already runs homebrew. It runs the game on [OrbisWeb](https://github.com/iHaiDeeZ/OrbisWeb) (GPL), and [`NOTICE.txt`](apps/ps4/NOTICE.txt) lists what was changed in it.

### Story tests

With `npm run dev` running where a browser is needed:

```sh
node --experimental-transform-types tests/story.mjs      # a bot plays every chapter
node --experimental-transform-types tests/doorstep.mjs   # endings, patrols and mirrors
node --experimental-transform-types tests/puzzles.mjs    # every board can be solved
node tests/pages.mjs                                     # turns every page in the browser
node tests/pad.mjs house                                 # plays with a controller (house, street, raw)
node tests/veil.mjs                                      # hidden houses change no picture
```

On a freezing night in an Iranian home, the gas heater is your fastest way to get warm. It also brings the heating inspector to your door. **You have three seconds after ignition** before he starts coming inside.

A first-person comedy horror game by **Amirhossein Avizheh — AiVizheh**. The interface and subtitles are in Persian. The heating inspector is a fictional satirical caricature of Masoud Pezeshkian. All dialogue is invented for the game.

![The heater beside a frosted window, with the Persian objective on screen](docs/screenshots/desktop-ignition.jpg)

## How to escape

1. Walk through the house while the heater is off. Learn the two routes around the hall, find the wardrobes and locate the courtyard door. Your temperature keeps dropping. At 32 °C the round ends.
2. Face the heater and press **E**. The first ignition places one brass key on one of eight surfaces. The inspector knocks. Turning the heater off again leaves the key in place and the search underway.
3. Look for a nearby glint. Sprinting makes noise. Break the inspector’s line of sight around furniture and hide in a wardrobe. Tea warms you and a coat slows heat loss.
4. Pick up the key, unlock the door marked **حیاط**, cross the snowy courtyard and open the gate marked **خروج**. The clock stops at the gate. The five fastest escapes are saved in your browser.

![The inspector entering the carpeted living room](docs/screenshots/desktop-pursuit.jpg)

<details>
<summary>Ending and content note</summary>

The quiet alley after the gate depicts grief and the loss of an infant without graphic injury. There is no pursuit in the alley. Explore for up to 90 seconds or use **E** or the hand button after 30 seconds. The final screen lets you revisit the alley, start over or return to the menu.

![The winter alley after the escape](docs/screenshots/desktop-alley.jpg)

</details>

## Controls

| Action | Keyboard and mouse | Touchscreen |
| --- | --- | --- |
| Move | W A S D, relative to the camera | Left stick |
| Look | Mouse or arrow keys | Drag on the scene |
| Sprint | Hold Shift | Hold the running figure |
| Interact, hide or leave a wardrobe | E | Hand button |
| Pause and release the pointer | Esc | Pause button |

Click Start to enable audio and pointer lock. If mouse capture is interrupted, resume and click the scene. Open **تنظیمات** from the menu or pause screen to change mouse sensitivity, audio levels or graphics quality.

![Landscape browser view with independent movement, sprint and interaction controls](docs/screenshots/landscape-play.jpg)

## Run locally

Use **Node.js 22.20 or a newer 22.x release**, npm and a WebGL 2 browser. From a checkout of this repository, run these commands in the folder containing `package.json`.

```sh
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:5188/). Vite prints the actual address if the port is busy. The game loads its models, WebP surfaces and fonts from this project. Audio is generated in the browser.

## Build and verify

```sh
npm run build
npm run preview
```

Open [the production preview](http://127.0.0.1:4188/). Publish the **contents of `dist/`** on a static HTTP server. Relative paths support a subdirectory URL ending in a slash. The optional Dockerfile builds with Node and serves the output through Nginx on port 8080. The health check is `GET /`.

For browser tests, leave the development server running on port 5188 and run these commands in a second terminal.

```sh
npx playwright install chromium
npm test
npm run inspect:canvas
```

The tests cover controls, collision, inspector behavior, win and loss, replay and restart. See [the test guide](CONTRIBUTING.md#verification) for targeted checks. Release testing used Chromium on Windows and emulated touch viewports. Physical phones and Safari have yet to be verified.

## Inside the project

| Path | Purpose |
| --- | --- |
| [src](src) | TypeScript game loop, fixed-step simulation, navigation, Three.js scenes, Web Audio and RTL interface |
| [public](public) | Three Meshopt-compressed GLBs, WebP materials and third-party notices |
| [tools](tools) | Optional Blender and Python authoring scripts and glTF processing tools |
| [tests](tests) | Simulation checks, Playwright routes and screenshot inspection |
| [deploy](deploy) | Nginx configuration for static hosting |

The development workflow used the Three.js Game Director, Gameplay Systems, 3D Generator, AAA Graphics Builder, AAA VFX Builder, Game UI Designer, Audio Generator, QA Release and Game Studio Playtest skills. Blender MCP helped author and inspect the models. The Paasta skill, CLI and MCP supported deployment and health checks. These are authoring and operations tools. A checkout runs with Node, npm and a browser.

## Credits and licensing

Created by **Amirhossein Avizheh — AiVizheh** · [Telegram](https://t.me/Amir1avizhe) · [YouTube](https://www.youtube.com/@AiVizheh)

The original code is available under the [MIT License](LICENSE). The author reserves all rights to the original artwork. Third-party notices and the origins of the artwork, sounds and screenshots are listed in [ASSETS.md](ASSETS.md).
