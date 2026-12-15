# Fee Drag Calculator

Day 5 of [Tiny Investment Tools](https://tinyinvestmenttools.xyz/). See how much
a fund or adviser fee costs you over the years, including the growth you never
get on the money it takes.

Live at <https://tinyinvestmenttools.xyz/tools/fee-drag/>.

Fees are quoted as a small percentage a year, so they look harmless. This
calculator runs your savings month by month three times: with fee A, with fee B
and with no fee. It shows what each fee takes, the growth that money would have
earned, and the gap at the end. All the maths runs in your browser, and every
input goes in the page address, so a link reproduces exactly what you ran.

## What's here

- `web/index.html`, `web/app.js`, `web/app.css`: the whole calculator. Plain
  HTML, CSS and JavaScript, no framework, no libraries, no build step.
- `web/touches.js`, `web/touches.css`: small touches shared by every Tiny
  Investment Tools calculator: reading numbers typed as 1.2bn, $62k or
  0.2 + 0.75, arrow-key nudges, copying the answer, and footnotes from
  market history that turn up when your numbers match a famous moment.
  The same files are copied into each calculator's repo; change them in one,
  copy them to all.

## How it's published

The site lives in the
[umbrella](https://github.com/Tiny-Investment-Tools/umbrella) repo. Its deploy
workflow checks out this repo and copies `web/` to `/tools/fee-drag/`. The
umbrella site deploys on every push to its `main` branch and every night, so a
change here goes live at the next umbrella deploy. To publish it sooner, run the
umbrella "Publish site" workflow by hand.

The page borrows the site's shared `style.css` (`../../style.css`) and links
back to the site's tool page (`../fee-drag-about/`). The X preview picture
(`/cards/fee-drag.png`) is made and kept in umbrella too. So the page looks
right only inside the built site.

## Preview locally

Clone this repo inside your umbrella checkout, then build the site:

```
cd umbrella
git clone https://github.com/Tiny-Investment-Tools/fee-drag-calculator.git
python3 build.py
python3 -m http.server -d public 8000
```

Then open http://localhost:8000/tools/fee-drag/.
