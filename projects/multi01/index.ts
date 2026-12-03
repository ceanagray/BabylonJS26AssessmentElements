
import { Engine } from "@babylonjs/core";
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
  scenes[0] = createScene1(eng);
  scenes[1] = createScene2(eng);

  // Start the character controller for Scene 1
  createCharacterController(scenes[0]);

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
   