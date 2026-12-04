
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

const canvas = document.createElement("canvas");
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

const eng = new Engine(canvas, true, {}, true);

const scenes: any[] = [];

function setSceneIndex(index: number) {
  const selectedScene = scenes[index];

  if (!selectedScene) {
    console.error("Scene not found:", index);
    return;
  }

  console.log("Switching to scene:", index + 1);

  eng.stopRenderLoop();

  eng.runRenderLoop(() => {
    selectedScene.scene.render();
  });
}

async function main() {
  try {
    const havokInstance = await getHavok();

    const havokPlugin1 = new HavokPlugin(true, havokInstance);
    const havokPlugin2 = new HavokPlugin(true, havokInstance);

    scenes[0] = await createScene1(eng, havokPlugin1);
    scenes[1] = await createScene2(eng, havokPlugin2);

    createGui(canvas, setSceneIndex);
    
    createCharacterController(scenes[0]);
    createCharacterController(scenes[1]);

    setSceneIndex(0);
  } catch (error) {
    console.error("Error loading scenes:", error);
  }
}

main();
