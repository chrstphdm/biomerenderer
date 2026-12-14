import { defineAssetPack } from "biomerenderer";
// Original two-sprite pixel artwork, 64x32 PNG, transparent background.
// Each frame is 32x32; the anchor is the ground contact (16,24).
const src = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgCAYAAACinX6EAAACAklEQVR4nO2YvUvDQBjGn4qCgzgEO0gduhVxrXUqqBQ6tFCiULq5BBy6Cv4NXYUOYhbBQQpaCu0gOBScrF1FunWwdFA7iFuGOJTUy5G7fDYmmt/UXC/v3fN+3L0EiIiI+M/E5mlcrOVV8rl5ejfX9ZzgakM8gV6JP6pWVQA4LBdsvXfT6AAALut17roLTjb1l3CdkkaRJsdymTiqe1eO19EywCm/mgG5TBz3vTfdGO0wHsfbW67EW7Gx6HYBGk2gJl6rfTvC/YTrALmYUqX2wHb6kpE3Ei7W8qrVQ3G510V5bcXuFgAAjfcv0zmmGfBxsa82WyP2hIchOtnk7NEo7Wmc3Aib6Q3d80v/1a4JQ5gOkIupWeTEUoJrpDP5+c0TH8Q+gHsImgnXkAUFsqBw5wRRPMDIADL6/e4Y6d11S8ZkQYE0WdKNeS18tXIAANipsOc8npxZtscsATL6/e5Y9x/PIbKgoNkaoZNNBjbqJKaHIC2WdoYRYikBtIYoOLxF/MTwDJDagxjr5LdSDtq7QRcPeNQJklkRJvEApwSk9iAmlhLM7s2oFMImHnDZCpPl4Jf4z+tbAD40QsBUFKsX8Fu8V4JpuGeAFUFhTHsS0xIgbwM6G8IuHrD4QYTsDIGpI/wQ78X3AAA4f3pm7tHW5klH+BF1PxxgGzobIiIiIiJCzDeWldHqutn7IwAAAABJRU5ErkJggg==";
const sauce = {page:0,x:32,y:0,width:32,height:32,anchor:{x:16,y:24}};
export const kitchenPack=defineAssetPack({
  version:1,
  pages:[{src,width:64,height:32}],
  families:{layers:{"sauce-art":"solvants"},objects:{"carrot-art":"plantes"}},
  frames:{
    "symbol/sauce-art":sauce,
    "symbol/sauce-art/1":sauce,
    "symbol/sauce-art/2":sauce,
    "agent/carrot-art":{page:0,x:0,y:0,width:32,height:32,anchor:{x:16,y:24}},
  },
});
