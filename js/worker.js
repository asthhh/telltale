import { grey, findCards } from './find.js'; import { reading } from './measure.js';
onmessage = ({ data: d }) => { if (d.rgba) { const im = grey(new Uint8ClampedArray(d.rgba), d.w, d.h); postMessage({ id: d.id, cards: findCards(im) }); } else postMessage({ id: d.id, reading: reading(d.photos) }); };
