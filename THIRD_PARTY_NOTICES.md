# Third-party notices

## Genshin Impact Wish Simulator

The Wish interface in `js/mg-paimon.js` is an independent implementation inspired by the banner → pull → results flow in [shadorki/genshin-impact-wish-simulator](https://github.com/shadorki/genshin-impact-wish-simulator). It adapts the rarity/pull-count animation routing in `src/components/wish.jsx` and the descending-rarity, single/multi result presentation in `src/components/wish-results.jsx`, `src/components/wish-item.jsx`, and `src/components/wish-item-single.jsx`. The Paimon Quest UI, card styles, pity and rewards, and all banner/result illustrations are implemented locally with CSS and Canvas. The reference README says its media came from third-party sites and game screenshots; no reference-project banners, character/weapon art, MP4s, or AI-generated images are included.

The reference repository's `package.json` declares the ISC license. Its `src/components/wish.jsx` and `src/components/wish-results.jsx` were consulted for the routing and sorting patterns; the ISC notice is reproduced here:

```text
Copyright (c) 2022 Uzair Ashraf

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
```
