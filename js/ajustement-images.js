// Basé sur potpack — ISC License — Copyright (c) 2018, Mapbox
function fitImages(imgList, minWidth) {
  let boxes = [], pos = [], order = [];
  for (let i = 0; i < imgList.length; i++) {
    boxes[i] = { w: imgList[i].width, h: imgList[i].height };
    pos[i] = {};
    order[i] = i;
  }
  let area = 0, maxWidth = 0;
  for (let box of boxes) { area += box.w * box.h; maxWidth = Math.max(maxWidth, box.w); }
  order.sort((a, b) => boxes[b].h - boxes[a].h);
  let startWidth = Math.max(Math.ceil(Math.sqrt(area / 0.9)), maxWidth, minWidth);
  let spaces = [{ x: 0, y: 0, w: startWidth, h: Infinity }];
  let width = 0, height = 0;
  for (let i2 = 0; i2 < boxes.length; i2++) {
    let box = boxes[order[i2]];
    for (let i = spaces.length - 1; i >= 0; i--) {
      let space = spaces[i];
      if (box.w > space.w || box.h > space.h) continue;
      box.x = space.x; box.y = space.y;
      pos[order[i2]].x = space.x; pos[order[i2]].y = space.y;
      height = Math.max(height, box.y + box.h);
      width  = Math.max(width,  box.x + box.w);
      if (box.w === space.w && box.h === space.h) {
        let last = spaces.pop(); if (i < spaces.length) spaces[i] = last;
      } else if (box.h === space.h) {
        space.x += box.w; space.w -= box.w;
      } else if (box.w === space.w) {
        space.y += box.h; space.h -= box.h;
      } else {
        spaces.push({ x: space.x + box.w, y: space.y, w: space.w - box.w, h: box.h });
        space.y += box.h; space.h -= box.h;
      }
      break;
    }
  }
  return { container: { width, height }, pos };
}
