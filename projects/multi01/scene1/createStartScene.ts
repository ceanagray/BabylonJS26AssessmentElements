
import "@babylonjs/loaders/glTF/2.0";

import {
  Scene,
  FollowCamera,
  Vector3,
  Quaternion,
  HemisphericLight,
  DirectionalLight,
  MeshBuilder,
  Engine,
  StandardMaterial,
  Color3,
  Texture,
  CubeTexture,
  AssetsManager,
  TransformNode,
  HavokPlugin,
  PhysicsAggregate,
  PhysicsShapeType,
  PhysicsMotionType,
  CreateAudioEngineAsync,
  CreateStreamingSoundAsync,
} from "@babylonjs/core";

import {
  AdvancedDynamicTexture,
  TextBlock,
  Control,
} from "@babylonjs/gui";

import { type SceneData } from "../interfaces";

const naturePath = "./assets/nature/glTF/";
const generalPath = "./assets/nature/gltf/";

type PlatformData = {
  position: Vector3;
  width: number;
  depth: number;
  tree?: [number, number][];
  flowers?: [number, number][];
  crates?: [number, number][];
  coins?: [number, number, number][];
};

const platforms: PlatformData[] = [
  {
    position: new Vector3(-28.75, 1, -12.5),
    width: 13,
    depth: 11,
    tree: [[-2, -1], [2, 2]],
    flowers: [[0, -3], [3, 0], [-3, 2]],
    coins: [[-2, 2, 2], [2, -2, 2]],
  },
  {
    position: new Vector3(-8.75, 1.5, -33.75),
    width: 9,
    depth: 9,
    coins: [[0, 0, 2]],
  },
  {
    position: new Vector3(1.25, 1, -33.75),
    width: 10,
    depth: 9,
    coins: [[0, 0, 2]],
  },
  {
    position: new Vector3(12.5, 1.5, -28.75),
    width: 13,
    depth: 10,
    tree: [[-2, 0]],
    flowers: [[2, 1]],
    coins: [[2, 1, 2]],
  },
  {
    position: new Vector3(11.25, 1, -17.5),
    width: 9,
    depth: 8,
  },
  {
    position: new Vector3(-36.25, 0.5, 5),
    width: 9,
    depth: 9,
  },
  {
    position: new Vector3(-27.5, 1, 18.75),
    width: 12,
    depth: 10,
    tree: [[2, -1]],
    flowers: [[-2, 1], [1, 2]],
    crates: [[-2, -2]],
    coins: [[2, 0, 2]],
  },
  {
    position: new Vector3(-12.5, 1, 27.5),
    width: 12,
    depth: 9,
    flowers: [[-2, 1], [2, -1]],
    crates: [[0, 1]],
    coins: [[-2, -1, 2]],
  },
  {
    position: new Vector3(10, 1, 28.75),
    width: 12,
    depth: 10,
    tree: [[2, 0]],
    flowers: [[-2, 1]],
    crates: [[-2, -1]],
    coins: [[2, 1, 2]],
  },
  {
    position: new Vector3(28.75, 1, 18.75),
    width: 13,
    depth: 11,
    tree: [[-2, -1]],
    flowers: [[2, 1]],
    crates: [[2, -1]],
  },
];

function cloneAt(
  root: any,
  name: string,
  position: Vector3,
  scale: number,
  rotation = 0
) {
  const clone = root.clone(name, null, false);

  if (clone) {
    clone.position.copyFrom(position);
    clone.scaling.setAll(scale);
    clone.rotation.y = rotation;
  }

  return clone;
}

function createLight(scene: Scene) {
  const light = new HemisphericLight(
    "light",
    new Vector3(0, 1, 0),
    scene
  );

  light.intensity = 0.8;
  light.diffuse = new Color3(1, 0.72, 0.75);
  light.groundColor = new Color3(0.35, 0.22, 0.3);
  light.specular = new Color3(1, 0.65, 0.6);

  const sunlight = new DirectionalLight(
    "sunlight",
    new Vector3(-0.6, -1, 0.4),
    scene
  );

  sunlight.intensity = 1.1;
  sunlight.diffuse = new Color3(1, 0.62, 0.48);
  sunlight.specular = new Color3(1, 0.72, 0.65);

  scene.ambientColor = new Color3(0.35, 0.2, 0.3);

  scene.fogMode = Scene.FOGMODE_EXP;
  scene.fogColor = new Color3(0.78, 0.52, 0.62);
  scene.fogDensity = 0.002;

  return light;
}

function createGround(scene: Scene) {
  const ground = MeshBuilder.CreateBox(
    "platformCollider",
    { width: 30, height: 1, depth: 30 },
    scene
  );

  ground.position.y = 0;
  ground.isVisible = false;

  new PhysicsAggregate(
    ground,
    PhysicsShapeType.BOX,
    { mass: 0, friction: 0.8, restitution: 0 },
    scene
  );

  return ground;
}

function createSky(scene: Scene) {
  const skybox = MeshBuilder.CreateBox("skyBox", { size: 500 }, scene);
  const skyboxMaterial = new StandardMaterial("skyBox", scene);

  skyboxMaterial.backFaceCulling = false;
  skyboxMaterial.reflectionTexture = new CubeTexture(
    "./assets/skybox/skybox",
    scene
  );

  skyboxMaterial.reflectionTexture.coordinatesMode = Texture.SKYBOX_MODE;
  skyboxMaterial.diffuseColor = new Color3(0.85, 0.58, 0.68);
  skyboxMaterial.emissiveColor = new Color3(0.12, 0.04, 0.08);
  skyboxMaterial.specularColor = new Color3(0, 0, 0);
  skybox.material = skyboxMaterial;

  return skybox;
}

function createFollowCamera(scene: Scene) {
  const camera = new FollowCamera(
    "followCamera",
    new Vector3(0, 6, -11),
    scene
  );

  camera.radius = 11;
  camera.heightOffset = 6;
  camera.rotationOffset = 180;

  camera.cameraAcceleration = 0.025;
  camera.maxCameraSpeed = 5;

  camera.lowerRadiusLimit = 11;
  camera.upperRadiusLimit = 11;

  camera.inputs.clear();

  return camera;
}

function createCoinGUI(scene: Scene) {
  const gui = AdvancedDynamicTexture.CreateFullscreenUI(
    "coinCounterUI",
    true,
    scene
  );

  const counter = new TextBlock("coinCounter", "COINS: 0 / 9");

  counter.width = "180px";
  counter.height = "45px";
  counter.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
  counter.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
  counter.top = "20px";
  counter.left = "-25px";
  counter.color = "white";
  counter.fontSize = 22;
  counter.fontWeight = "bold";
  counter.outlineWidth = 3;
  counter.outlineColor = "black";

  gui.addControl(counter);

  return counter;
}

function createPlatformLoop(scene: Scene, assetsManager: AssetsManager) {
  const movingPlatforms = new Map<
    number,
    {
      aggregate: PhysicsAggregate;
      visual: TransformNode;
      originalPosition: Vector3;
      distance: number;
      speed: number;
      offset: number;
    }
  >();

  platforms.forEach((data, index) => {
    const collider = MeshBuilder.CreateBox(
      `jumpPlatformCollider${index}`,
      {
        width: data.width,
        height: 1,
        depth: data.depth,
      },
      scene
    );

    collider.position.copyFrom(data.position);
    collider.isVisible = false;
    collider.isPickable = false;

    const aggregate = new PhysicsAggregate(
      collider,
      PhysicsShapeType.BOX,
      { mass: 0, friction: 0.8, restitution: 0 },
      scene
    );

    const task = assetsManager.addMeshTask(
      `jumpPlatform${index}`,
      "",
      naturePath,
      "block-grass-large.glb"
    );

    task.onSuccess = (task) => {
      const visual = new TransformNode(
        `jumpPlatformVisual${index}`,
        scene
      );

      task.loadedMeshes.forEach((mesh) => {
        if (mesh.parent === null) {
          mesh.parent = visual;
        }
      });

      visual.position.copyFrom(data.position);
      visual.scaling = new Vector3(
        data.width / 2,
        0.5,
        data.depth / 2
      );

      if (index === 1 || index === 4) {
        aggregate.body.setMotionType(PhysicsMotionType.ANIMATED);

        movingPlatforms.set(index, {
          aggregate,
          visual,
          originalPosition: data.position.clone(),
          distance: 3.5,
          speed: 0.6,
          offset: index * 1.5,
        });
      }
    };
  });

  let elapsed = 0;

  scene.onBeforeRenderObservable.add(() => {
    elapsed += scene.getEngine().getDeltaTime() / 1000;

    movingPlatforms.forEach((platform) => {
      const movement =
        Math.sin(elapsed * platform.speed + platform.offset) *
        platform.distance;

      const targetPosition = platform.originalPosition.clone();
      targetPosition.x += movement;

      platform.aggregate.body.setTargetTransform(
        targetPosition,
        Quaternion.Identity()
      );

      platform.visual.position.copyFrom(targetPosition);
    });
  });
}

function createCoins(
  scene: Scene,
  assetsManager: AssetsManager,
  sceneData: SceneData
) {
  const counter = createCoinGUI(scene);
  const coins: TransformNode[] = [];

  const positions: Vector3[] = [];

  platforms.forEach((platform) => {
    platform.coins?.forEach(([x, z, height]) => {
      positions.push(
        new Vector3(
          platform.position.x + x,
          platform.position.y + 0.5 + height,
          platform.position.z + z
        )
      );
    });
  });

  positions.push(new Vector3(0, 3, 0));

  positions.forEach((position, index) => {
    const task = assetsManager.addMeshTask(
      `goldCoin${index}`,
      "",
      generalPath,
      "coin-gold.glb"
    );

    task.onSuccess = function (loadedTask) {
      const coin = new TransformNode(`coin_${index}`, scene);
      const root = loadedTask.loadedMeshes[0];

      if (!root) return;

      root.parent = coin;
      coin.position.copyFrom(position);
      coin.scaling = new Vector3(1.2, 1.2, 1.2);

      coins.push(coin);
    };
  });

  scene.onBeforeRenderObservable.add(() => {
    const farmer = sceneData.farmer;
    if (!farmer) return;

    coins.forEach((coin) => {
      if (!coin.isEnabled()) return;

      coin.rotation.y += scene.getEngine().getDeltaTime() * 0.0015;

      const distance = Vector3.Distance(
        farmer.getAbsolutePosition(),
        coin.getAbsolutePosition()
      );

      if (distance < 2) {
        coin.setEnabled(false);

        const collected = coins.filter(
          (item) => !item.isEnabled()
        ).length;

        counter.text = `COINS: ${collected} / 9`;
      }
    });
  });
}

function addMainIslandScenery(
  scene: Scene,
  assetsManager: AssetsManager
) {
  const tree = assetsManager.addMeshTask(
    "mainTrees",
    "",
    naturePath,
    "tree.glb"
  );

  tree.onSuccess = function (task) {
    const root = task.loadedMeshes[0];
    if (!root) return;

    const positions = [
      new Vector3(-8, 0.5, -5),
      new Vector3(-13, 0.5, 1),
      new Vector3(-11, 0.5, 9),
      new Vector3(11, 0.5, 8),
      new Vector3(14, 0.5, 3),
      new Vector3(-4, 0.5, -10),
      new Vector3(8, 0.5, -11),
    ];

    positions.forEach((position, index) => {
      if (index === 0) {
        root.position.copyFrom(position);
        root.scaling.setAll(4.5);
      } else {
        cloneAt(
          root,
          `mainTree_${index}`,
          position,
          4.5,
          index * 0.8
        );
      }
    });
  };

  const flowers = assetsManager.addMeshTask(
    "mainFlowers",
    "",
    naturePath,
    "flowers.glb"
  );

  flowers.onSuccess = function (task) {
    const root = task.loadedMeshes[0];
    if (!root) return;

    const positions = [
      new Vector3(-8, 0.5, -12),
      new Vector3(-13, 0.5, -7),
      new Vector3(-15, 0.5, 0),
      new Vector3(-11, 0.5, 5),
      new Vector3(-7, 0.5, 10),
      new Vector3(7, 0.5, 11),
      new Vector3(12, 0.5, 6),
      new Vector3(14, 0.5, 0),
      new Vector3(10, 0.5, -8),
      new Vector3(5, 0.5, -12),
      new Vector3(-4, 0.5, -9),
      new Vector3(1, 0.5, -13),
      new Vector3(-14, 0.5, 4),
      new Vector3(-9, 0.5, 13),
      new Vector3(3, 0.5, 13),
      new Vector3(13, 0.5, 12),
      new Vector3(15, 0.5, -5),
      new Vector3(8, 0.5, -14),
      new Vector3(-2, 0.5, 7),
      new Vector3(4, 0.5, -6),
      new Vector3(-15, 0.5, -10),
      new Vector3(15, 0.5, 9),
    ];

    positions.forEach((position, index) => {
      if (index === 0) {
        root.position.copyFrom(position);
        root.scaling.setAll(1.5);
      } else {
        cloneAt(
          root,
          `mainFlowers_${index}`,
          position,
          1.5,
          index * 0.65
        );
      }
    });
  };

  const crate = assetsManager.addMeshTask(
    "mainCrates",
    "",
    generalPath,
    "crate.glb"
  );

  crate.onSuccess = function (task) {
    const root = task.loadedMeshes[0];
    if (!root) return;

    const positions = [
      new Vector3(-10, 0.5, -5),
      new Vector3(-14, 0.5, 5),
      new Vector3(10, 0.5, 10),
      new Vector3(13, 0.5, -5),
    ];

    positions.forEach((position, index) => {
      if (index === 0) {
        root.position.copyFrom(position);
        root.scaling.setAll(2.8);
      } else {
        cloneAt(
          root,
          `mainCrate_${index}`,
          position,
          2.8,
          index * 0.7
        );
      }
    });
  };

  const sign = assetsManager.addMeshTask(
    "sign task",
    "",
    naturePath,
    "sign.glb"
  );

  sign.onSuccess = function (task) {
    const root = task.loadedMeshes[0];
    if (!root) return;

    root.name = "platformSign";
    root.position = new Vector3(-11, 0.5, -7);
    root.scaling = new Vector3(1.5, 1.5, 1.5);
    root.rotation.y = Math.PI;
  };
}

function addPlatformScenery(
  scene: Scene,
  assetsManager: AssetsManager
) {
  const tree = assetsManager.addMeshTask(
    "platformTrees",
    "",
    naturePath,
    "tree.glb"
  );

  tree.onSuccess = function (task) {
    const root = task.loadedMeshes[0];
    if (!root) return;

    let count = 0;

    platforms.forEach((platform) => {
      platform.tree?.forEach(([x, z]) => {
        const position = new Vector3(
          platform.position.x + x,
          platform.position.y + 0.5,
          platform.position.z + z
        );

        cloneAt(
          root,
          `platformTree_${count}`,
          position,
          2.5,
          count * 0.9
        );

        count++;
      });
    });
  };

  const flowers = assetsManager.addMeshTask(
    "platformFlowers",
    "",
    naturePath,
    "flowers.glb"
  );

  flowers.onSuccess = function (task) {
    const root = task.loadedMeshes[0];
    if (!root) return;

    let count = 0;

    platforms.forEach((platform) => {
      platform.flowers?.forEach(([x, z]) => {
        const position = new Vector3(
          platform.position.x + x,
          platform.position.y + 0.5,
          platform.position.z + z
        );

        cloneAt(
          root,
          `platformFlower_${count}`,
          position,
          1.3,
          count * 0.8
        );

        count++;
      });
    });
  };

  const crates = assetsManager.addMeshTask(
    "platformCrates",
    "",
    generalPath,
    "crate.glb"
  );

  crates.onSuccess = function (task) {
    const root = task.loadedMeshes[0];
    if (!root) return;

    let count = 0;

    platforms.forEach((platform) => {
      platform.crates?.forEach(([x, z]) => {
        const position = new Vector3(
          platform.position.x + x,
          platform.position.y + 0.5,
          platform.position.z + z
        );

        cloneAt(
          root,
          `platformCrate_${count}`,
          position,
          2.2,
          count * 0.9
        );

        count++;
      });
    });
  };
}

function addAssets(sceneData: SceneData) {
  const scene = sceneData.scene;
  const assetsManager = new AssetsManager(scene);

  const platform = assetsManager.addMeshTask(
    "grass platform task",
    "",
    naturePath,
    "block-grass-large.glb"
  );

  platform.onSuccess = function (task) {
    const root = task.loadedMeshes[0];
    if (!root) return;

    root.name = "grassPlatform";
    root.position = new Vector3(0, 0, 0);
    root.scaling = new Vector3(15, 0.5, 15);
  };

  const farmer = assetsManager.addMeshTask(
    "farmer task",
    "",
    "./assets/men/",
    "Farmer.gltf"
  );

  farmer.onSuccess = function (task) {
    const root = task.loadedMeshes[0];
    if (!root) return;

    const farmerPivot = new TransformNode("farmer-pivot", scene);

    root.parent = farmerPivot;
    farmerPivot.position = new Vector3(0, 0.55, 2);
    farmerPivot.scaling.setAll(3);

    sceneData.farmer = farmerPivot;

    sceneData.farmerIdleAnimation = task.loadedAnimationGroups.find(
      (animationGroup) => animationGroup.name === "Idle"
    );

    sceneData.farmerWalkAnimation = task.loadedAnimationGroups.find(
      (animationGroup) => animationGroup.name === "Walk"
    );

    sceneData.farmerIdleAnimation?.start(true);
  };

  addMainIslandScenery(scene, assetsManager);
  createPlatformLoop(scene, assetsManager);
  addPlatformScenery(scene, assetsManager);
  createCoins(scene, assetsManager, sceneData);

  assetsManager.onTaskErrorObservable.add(function (task) {
    console.log(
      "task failed",
      task.errorObject.message,
      task.errorObject.exception
    );
  });

  assetsManager.load();
}

function createFireflies(scene: Scene) {
  const material = new StandardMaterial("fireflyMaterial", scene);
  material.emissiveColor = new Color3(1, 0.85, 0.35);
  material.diffuseColor = new Color3(1, 0.85, 0.35);
  material.disableLighting = true;

  const positions = [
    new Vector3(-12, 2.5, -8),
    new Vector3(-7, 3.5, -4),
    new Vector3(-3, 2, 8),
    new Vector3(5, 3, 5),
    new Vector3(12, 2.5, 1),
    new Vector3(8, 4, -10),
    new Vector3(-15, 2, 5),
    new Vector3(-28, 3, -12),
    new Vector3(-9, 3, -34),
    new Vector3(12, 3, -29),
    new Vector3(-27, 3, 19),
    new Vector3(10, 3, 29),
  ];

  const fireflies = positions.map((position, index) => {
    const firefly = MeshBuilder.CreateSphere(
      `firefly${index}`,
      { diameter: 0.18, segments: 4 },
      scene
    );

    firefly.material = material;
    firefly.position.copyFrom(position);

    return { firefly, start: position.clone(), phase: index * 0.8 };
  });

  let elapsed = 0;

  scene.onBeforeRenderObservable.add(() => {
    elapsed += scene.getEngine().getDeltaTime() / 1000;

    fireflies.forEach(({ firefly, start, phase }) => {
      firefly.position.y = start.y + Math.sin(elapsed * 1.5 + phase) * 0.5;
      firefly.position.x = start.x + Math.sin(elapsed + phase) * 0.3;
    });
  });
}

function createBackgroundMusic(scene: Scene) {
  const canvas = scene.getEngine().getRenderingCanvas();

  if (!canvas) {
    console.error("Could not start forest music: game canvas was not found.");
    return;
  }

  let isStarting = false;
  let hasStarted = false;

  canvas.addEventListener("pointerdown", async () => {
    if (isStarting || hasStarted) return;

    isStarting = true;

    try {
      const audioEngine = await CreateAudioEngineAsync();
      await audioEngine.unlockAsync();

      const forestMusic = await CreateStreamingSoundAsync(
        "forest",
        "./assets/audio/forest.mp3",
        { loop: true },
        audioEngine
      );

      forestMusic.play();
      hasStarted = true;
      console.log("Forest background music started");
    } catch (error) {
      console.error("Failed to start forest background music:", error);
    } finally {
      isStarting = false;
    }
  });
}

export default function createStartScene(
  engine: Engine,
  havokPlugin: HavokPlugin
) {
  const sceneData: SceneData = { scene: new Scene(engine) };

  sceneData.scene.enablePhysics(
    new Vector3(0, -9.81, 0),
    havokPlugin
  );

  sceneData.light = createLight(sceneData.scene);
  sceneData.ground = createGround(sceneData.scene);
  sceneData.camera = createFollowCamera(sceneData.scene);

  createSky(sceneData.scene);
  createFireflies(sceneData.scene);
  addAssets(sceneData);
  createBackgroundMusic(sceneData.scene);
  

  return sceneData;
}