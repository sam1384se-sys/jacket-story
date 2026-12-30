# Contributing to Jacket or Run

[English](README.md) · [فارسی](README.fa.md) · [Asset credits](ASSETS.md)

Bug reports, Persian copy edits, accessibility feedback and focused gameplay fixes are welcome. You can write in Persian or English.

<div dir="rtl" lang="fa">

گزارش ایراد یا پیشنهادتان را به فارسی یا انگلیسی بنویسید. برای بازتولید ایراد، نام مرورگر، اندازهٔ صفحه، نوع کنترل، مراحل انجام کار و نتیجهٔ مورد انتظار را ذکر کنید. پیش از ارسال تصویر یا گزارش، اطلاعات شخصی را حذف کنید.

</div>

## Report a problem

Include the browser version, screen size or device, keyboard or touch input and the shortest sequence that reproduces the problem. Describe the expected and actual result. For gameplay issues, mention the heater state, key location and current room. Crop personal information out of any screenshot. Report security issues privately to [the maintainer](https://t.me/Amir1avizhe) and keep credentials out of issues and reports.

## Make a change

1. Fork the repository, clone your fork and create a branch for a single fix.
2. Run `npm ci` and `npx playwright install chromium` with Node.js 22.20 or a newer 22.x release. Start the development server with `npm run dev`.
3. Keep the bilingual title, Persian right-to-left layout and fictional nature of the dialogue clear. Check both pointer lock and touch interactions for input changes.
4. Keep collision shapes in [sim.ts](src/sim.ts) consistent with visible furniture. Check that the inspector and key stay inactive before first ignition, the three-second grace period holds and replay resets the round correctly.
5. For new assets, give the author, origin and license in [ASSETS.md](ASSETS.md). Use only work you have permission to share. Keep references, private settings, tool logs and generated reports out of Git.

## Verification

With Vite running on port 5188, run these checks from the repository root in another terminal.

```sh
npm run build
npm test
npm run inspect:canvas
```

The browser tests use installed Chromium and WebGL 2. The canvas check captures desktop and touch views of ignition, pursuit and the alley. Generated reports and screenshots go in `artifacts/`. Set the `URL` environment variable to a local server address ending in a slash if using a different port.

| Change | Additional check |
| --- | --- |
| Paths, hiding or pursuit | `npm run test:pursuit` |
| Pickups and exit conditions | `npm run test:keys` |
| Inspector movement | `npm run test:character` |
| Audio levels or cues | `npm run test:audio` |
| Escape and touch epilogue | `npm run test:alley` |
| Static build or relative paths | `node tests/release.mjs` after building |

## Pull requests

Explain the player-visible change and link any issue it fixes. Include your test commands and results, any limitations, and a screenshot for visual changes. Check `git diff --cached` before committing. Keep changes to generated assets separate from unrelated edits.
