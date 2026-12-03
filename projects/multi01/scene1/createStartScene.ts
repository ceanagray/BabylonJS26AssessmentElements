
import "@babylonjs/loaders/glTF/2.0";

import {
  Scene,
  FollowCamera,
  Vector3,
  HemisphericLight,
  DirectionalLight,
  MeshBuilder,
  Engine,
  StandardMaterial,
  Texture,
  Color3,
  CubeTexture,
  AssetsManager,
  TransformNode,
  HavokPlugin,
  PhysicsAggregate,
  PhysicsShapeType,
  SceneLoader,
  AbstractMesh,
} from "@babylonjs/core";

import { AdvancedDynamicTexture, TextBlock, Control } from "@babylonjs/gui";

import { type SceneData } from "../interfaces";

const totalCrystals = 6;

function createLight(scene: Scene) {
  const light = new HemisphericLight("light", new Vector3(0, 1, 0), scene);
  light.intensity = 0.65;

  const sunlight = new DirectionalLight(
    "sunlight",
    new Vector3(-1, -2, 1),
    scene
  );
  sunlight.intensity = 0.7;

  return light;
}

function createGround(scene: Scene) {
  const ground = MeshBuilder.CreateGround(
    "ground",
    { width: 120, height: 120, subdivisions: 4 },
    scene
  );

  const groundMaterial = new StandardMaterial("groundMaterial", scene);
  const grassTexture = new Texture("./assets/nature/textures/grass.jpg", scene);

  grassTexture.uScale = 8;
  grassTexture.vScale = 8;

  groundMaterial.diffuseTexture = grassTexture;
  ground.material = groundMaterial;

  // Create ground physics collider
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
  skyboxMaterial.diffuseColor = new Color3(0, 0, 0);
  skyboxMaterial.specularColor = new Color3(0, 0, 0);

  skybox.material = skyboxMaterial;

  return skybox;
}

function createFollowCamera(scene: Scene) {
  const camera = new FollowCamera(
    "followCamera",
    new Vector3(0, 7, -22),
    scene
  );

  camera.radius = 22;
  camera.heightOffset = 7;
  camera.rotationOffset = 180;

  camera.cameraAcceleration = 0.08;
  camera.maxCameraSpeed = 10;

  camera.lowerRadiusLimit = 15;
  camera.upperRadiusLimit = 35;

  camera.attachControl(true);

  return camera;
}

function createCollectibleGui(sceneData: SceneData) {
  const gui = AdvancedDynamicTexture.CreateFullscreenUI(
    "crystalCounterUI",
    true,
    sceneData.scene
  );

  const counter = new TextBlock(
    "crystalCounter",
    "◇  CRYSTALS  0 / 6"
  );

  counter.width = "230px";
  counter.height = "48px";
  counter.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
  counter.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
  counter.top = "25px";
  counter.left = "-25px";

  counter.color = "white";
  counter.fontSize = 19;
  counter.fontWeight = "bold";
  counter.fontFamily = "Arial";
  counter.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
  counter.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_CENTER;

  
  counter.outlineWidth = 1;
  counter.outlineColor = "#9B79FF";

  gui.addControl(counter);

  (sceneData as any).crystalCountText = counter;
}

function createCrystals(sceneData: SceneData) {
  const scene = sceneData.scene;
  const assetPath = "./assets/nature/glTF/";

  const crystalPositions = [
    new Vector3(8, 1.5, 8),
    new Vector3(-12, 1.5, 15),
    new Vector3(20, 1.5, -10),
    new Vector3(-25, 1.5, -18),
    new Vector3(30, 1.5, 25),
    new Vector3(-35, 1.5, 30),
  ];

  (sceneData as any).crystalCollectibles = [];

  crystalPositions.forEach((position, index) => {
    SceneLoader.ImportMesh(
      "",
      assetPath,
      "crystal.gltf",
      scene,
      (meshes) => {
        const crystal = meshes[0];

        if (!crystal) {
          console.error("Crystal model loaded without a mesh");
          return;
        }

        crystal.name = `collectibleCrystal_${index}`;
        crystal.position.copyFrom(position);
        crystal.scaling = new Vector3(0.4, 0.4, 0.4);

        (sceneData as any).crystalCollectibles.push(crystal);

        let elapsed = 0;

        scene.onBeforeRenderObservable.add(() => {
          if (!crystal.isEnabled()) return;

          const deltaTime = scene.getEngine().getDeltaTime() / 1000;
          elapsed += deltaTime;

          crystal.position.y =
            position.y + Math.sin(elapsed * 2) * 0.2;

          crystal.rotation.y += deltaTime * 0.8;
        });
      },
      undefined,
      (_scene, message, exception) => {
        console.error("Crystal loading failed:", message, exception);
      }
    );
  });
}

function addAssets(sceneData: SceneData) {
  const scene = sceneData.scene;
  const assetsManager = new AssetsManager(scene);
  const assetPath = "./assets/nature/glTF/";

  // Load farmer character
  const farmer = assetsManager.addMeshTask(
    "farmer task",
    "",
    "./assets/men/",
    "Farmer.gltf"
  );

  farmer.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const farmerPivot = new TransformNode("farmer-pivot", scene);
    root.parent = farmerPivot;

    // Increase farmer size
    farmerPivot.scaling.setAll(3);

    sceneData.farmer = farmerPivot;

    // Find farmer animations
    sceneData.farmerIdleAnimation =
      task.loadedAnimationGroups.find(
        (animationGroup) => animationGroup.name === "Idle"
      );

    sceneData.farmerWalkAnimation =
      task.loadedAnimationGroups.find(
        (animationGroup) => animationGroup.name === "Walk"
      );

    sceneData.farmerIdleAnimation?.start(true);
  };

  // Load common trees
  const tree1 = assetsManager.addMeshTask(
    "tree1 task", "", assetPath, "CommonTree_1.gltf"
  );

  tree1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const treePositions = [
      [-48, -45], [-40, -47], [-32, -44], [-25, -48],
      [-15, -46], [0, -48], [12, -47], [25, -46],
      [38, -45], [48, -38], [-48, -25], [-45, -15],
      [-48, 0], [-46, 15], [-48, 30], [-40, 43],
      [-30, 47], [-18, 45], [-5, 48], [45, 35],
      [48, 22], [46, 10], [47, -5], [-42, -30],
      [-35, -20], [-30, -35], [-20, -38], [-40, 5],
      [-38, 18], [-32, 35], [-18, 40], [-5, 42],
      [5, -45],
    ];

    treePositions.forEach((position, index) => {
      const tree = index === 0
        ? root
        : root.clone("tree1_clone_" + index, null);

      if (tree) {
        tree.position = new Vector3(position[0], 0, position[1]);
        tree.scaling = new Vector3(1.5, 1.5, 1.5);
        tree.rotation.y = index * 0.7;
      }
    });
  };

  // Load pine trees
  const pine1 = assetsManager.addMeshTask(
    "pine1 task", "", assetPath, "Pine_1.gltf"
  );

  pine1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const pinePositions = [
      [-44, -38], [-36, -42], [-28, -38], [-18, -40],
      [-8, -43], [8, -42], [20, -40], [32, -42],
      [43, -30], [-43, -5], [-45, 10], [-42, 25],
      [-35, 38], [-22, 42], [-8, 43], [45, 40],
      [43, 27], [45, 12], [45, -15],
    ];

    pinePositions.forEach((position, index) => {
      const tree = index === 0
        ? root
        : root.clone("pine_clone_" + index, null);

      if (tree) {
        tree.position = new Vector3(position[0], 0, position[1]);
        tree.scaling = new Vector3(1.7, 1.7, 1.7);
        tree.rotation.y = index * 0.8;
      }
    });
  };

  // Load twisted trees
  const twistedTree = assetsManager.addMeshTask(
    "twistedTree task", "", assetPath, "TwistedTree_1.gltf"
  );

  twistedTree.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const twistedPositions = [
      [-48, -35], [-38, -48], [-25, -45], [-12, -48],
      [15, -47], [30, -48], [45, -42], [-48, 22],
      [-42, 40], [-25, 48], [45, 35], [48, 15],
    ];

    twistedPositions.forEach((position, index) => {
      const tree = index === 0
        ? root
        : root.clone("twisted_clone_" + index, null);

      if (tree) {
        tree.position = new Vector3(position[0], 0, position[1]);
        tree.scaling = new Vector3(1.3, 1.3, 1.3);
        tree.rotation.y = index;
      }
    });
  };

  // Load flower groups
  const flowers1 = assetsManager.addMeshTask(
    "flowers1 task", "", assetPath, "Flower_3_Group.gltf"
  );

  flowers1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const flowerPositions = [
      [-20, -15], [-12, -18], [-5, -15], [-28, -5],
      [-18, 18], [-8, 25], [-30, 20], [-22, 30],
      [0, 30], [-35, 5], [5, 15], [-15, 35],
      [-38, -20], [-35, -30], [-25, -35], [-15, -32],
      [-38, 12], [-30, 25], [-20, 38], [-8, 40],
      [5, 35], [-40, 30],
    ];

    flowerPositions.forEach((position, index) => {
      const flower = index === 0
        ? root
        : root.clone("flower3_clone_" + index, null);

      if (flower) {
        flower.position = new Vector3(position[0], 0, position[1]);
        flower.scaling = new Vector3(2, 2, 2);
        flower.rotation.y = index * 0.6;
      }
    });
  };

  // Load second flower variation
  const flowers2 = assetsManager.addMeshTask(
    "flowers2 task", "", assetPath, "Flower_4_Group.gltf"
  );

  flowers2.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const flowerPositions = [
      [-32, -12], [-22, -25], [-8, -30], [-35, 15],
      [-30, 30], [-15, 32], [5, 30], [-5, 38],
      [-38, -10], [-25, 5], [-38, -20], [-35, -30],
      [-25, -35], [-15, -32], [-38, 12], [-30, 25],
      [-20, 38], [-8, 40],
    ];

    flowerPositions.forEach((position, index) => {
      const flower = index === 0
        ? root
        : root.clone("flower4_clone_" + index, null);

      if (flower) {
        flower.position = new Vector3(position[0], 0, position[1]);
        flower.scaling = new Vector3(2, 2, 2);
        flower.rotation.y = index * 0.9;
      }
    });
  };

  // Load individual petals
  const petals = assetsManager.addMeshTask(
    "petals task", "", assetPath, "Petal_1.gltf"
  );

  petals.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const petalPositions = [
      [-25, -8], [-15, -5], [5, -12], [-28, 15],
      [-5, 22], [10, 28], [-35, 25], [-18, 35], [0, 40],
    ];

    petalPositions.forEach((position, index) => {
      const flower = index === 0
        ? root
        : root.clone("petal_clone_" + index, null);

      if (flower) {
        flower.position = new Vector3(position[0], 0, position[1]);
        flower.scaling = new Vector3(1.8, 1.8, 1.8);
        flower.rotation.y = index;
      }
    });
  };

  // Load ferns
  const fern = assetsManager.addMeshTask(
    "fern task", "", assetPath, "Fern_1.gltf"
  );

  fern.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const fernPositions = [
      [-35, -30], [-20, -35], [5, -38], [30, -35],
      [-38, 10], [-30, 30], [-5, 38], [20, 38],
      [-42, -20], [-25, 40],
    ];

    fernPositions.forEach((position, index) => {
      const plant = index === 0
        ? root
        : root.clone("fern_clone_" + index, null);

      if (plant) {
        plant.position = new Vector3(position[0], 0, position[1]);
        plant.scaling = new Vector3(2, 2, 2);
        plant.rotation.y = index * 0.7;
      }
    });
  };

  // Load rocks
  const rock = assetsManager.addMeshTask(
    "rock task", "", assetPath, "Rock_Medium_1.gltf"
  );

  rock.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const rockPositions = [
      [-15, -22], [-12, -20], [-8, -22], [-30, 5],
      [-27, 8], [-25, 12], [-22, 15], [-35, -15],
      [-32, -18], [-10, 35], [0, 40], [-5, 42],
    ];

    rockPositions.forEach((position, index) => {
      const stone = index === 0
        ? root
        : root.clone("rock_clone_" + index, null);

      if (stone) {
        stone.position = new Vector3(position[0], 0, position[1]);
        stone.scaling = new Vector3(2, 2, 2);
        stone.rotation.y = index * 0.5;
      }
    });
  };

  // Load pebbles
  const pebble = assetsManager.addMeshTask(
    "pebble task", "", assetPath, "Pebble_Round_1.gltf"
  );

  pebble.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const pebblePositions = [
      [-18, -20], [-16, -18], [-13, -20], [-30, 7],
      [-27, 10], [-24, 12], [-35, -17], [-32, -14],
      [-10, 35], [-7, 38], [0, 40], [3, 42],
    ];

    pebblePositions.forEach((position, index) => {
      const stone = index === 0
        ? root
        : root.clone("pebble_clone_" + index, null);

      if (stone) {
        stone.position = new Vector3(position[0], 0, position[1]);
        stone.scaling = new Vector3(1.5, 1.5, 1.5);
        stone.rotation.y = index;
      }
    });
  };

  // Load mushrooms
  const mushroom = assetsManager.addMeshTask(
    "mushroom task", "", assetPath, "Mushroom_Common.gltf"
  );

  mushroom.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const mushroomPositions = [
      [-32, -28], [-28, -25], [-38, -30], [-35, 28],
      [-30, 32], [-40, 25], [-25, 38], [-20, 35],
    ];

    mushroomPositions.forEach((position, index) => {
      const plant = index === 0
        ? root
        : root.clone("mushroom_clone_" + index, null);

      if (plant) {
        plant.position = new Vector3(position[0], 0, position[1]);
        plant.scaling = new Vector3(1.5, 1.5, 1.5);
      }
    });
  };

  assetsManager.onTaskErrorObservable.add(function (task) {
    console.log(
      "task failed",
      task.errorObject.message,
      task.errorObject.exception
    );
  });

  assetsManager.load();
}

export default function createStartScene(
  engine: Engine,
  havokPlugin: HavokPlugin
) {
  const sceneData: SceneData = { scene: new Scene(engine) };

  // Enable physics before creating physics objects
  sceneData.scene.enablePhysics(
    new Vector3(0, -9.81, 0),
    havokPlugin
  );

  sceneData.light = createLight(sceneData.scene);
  sceneData.ground = createGround(sceneData.scene);
  sceneData.camera = createFollowCamera(sceneData.scene);

  createSky(sceneData.scene);
  createCollectibleGui(sceneData);
  addAssets(sceneData);
  createCrystals(sceneData);

  return sceneData;
}



