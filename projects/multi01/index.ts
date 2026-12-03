
import {
  Engine,
  HavokPlugin,
} from "@babylonjs/core";

import { getHavok } from "./havok";

import createScene1 from "./scene1/createStartScene";
import createScene2 from "./scene2/createStartScene";
import { createCharacterController } from "./scene1/createCharacterController";
import createGui from "./gui/createStartGui";
import "./main.css";

const CanvasName = "renderCanvas";

let canvas = document.createElement("canvas");
canvas.id = CanvasName;
canvas.width = 800;
canvas.height = 400;

canvas.classList.add("background-canvas");
document.body.style.display = "flex";
document.body.style.justifyContent = "center";
document.body.style.alignItems = "center";
document.body.style.minHeight = "100vh";
document.body.style.margin = "0";
document.body.appendChild(canvas);

let scenes: any[] = [];

let eng = new Engine(canvas, true, {}, true);
let gui = createGui(eng);

(async function main() {
  // Load Havok physics
  const havokInstance = await getHavok();

  // Create the Havok plugin
  const havokPlugin = new HavokPlugin(true, havokInstance);

  // Create Scene 1 with Havok
  scenes[0] = createScene1(eng, havokPlugin);

  // Create Scene 2
  scenes[1] = createScene2(eng);

  // Start the character controller
  createCharacterController(scenes[0]);

  // Start Scene 1
  setSceneIndex(0);
})();

export default function setSceneIndex(i: number) {
  console.log("Switching to scene index:", i, scenes[i]);

  eng.stopRenderLoop();

  eng.runRenderLoop(() => {
    scenes[i].scene.render();

    gui.scene.autoClear = false;
    gui.scene.render();
  });
}
