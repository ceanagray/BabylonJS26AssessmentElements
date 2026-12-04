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
} from "@babylonjs/core";

import {
  AdvancedDynamicTexture,
  TextBlock,
  Control,
} from "@babylonjs/gui";

import { type SceneData } from "../interfaces";

const totalCrystals = 6;

function createLight(scene: Scene)
{
  const light = new HemisphericLight("light", new Vector3(0, 1, 0), scene);
  light.intensity = 0.65;

  const sunlight = new DirectionalLight
  (
    "sunlight",
    new Vector3(-1, -2, 1),
    scene
  );
  sunlight.intensity = 0.7;

  return light;
}

function createGround(scene: Scene)
{
  const ground = MeshBuilder.CreateGround(
    "ground",
    { width: 180, height: 280, subdivisions: 4 },
    scene
  );

  const groundMaterial = new StandardMaterial("groundMaterial", scene);
  const grassTexture = new Texture("./assets/nature/textures/grass.jpg", scene);

  grassTexture.uScale = 8;
  grassTexture.vScale = 8;

  groundMaterial.diffuseTexture = grassTexture;
  ground.material = groundMaterial;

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

function createPlatforms(scene: Scene) {
  const grassTexture = new Texture(
    "./assets/nature/textures/grass.jpg",
    scene
  );

  grassTexture.uScale = 2;
  grassTexture.vScale = 2;

  const grassMaterial = new StandardMaterial("platformMaterial", scene);
  grassMaterial.diffuseTexture = grassTexture;

  const platformPositions = [
    new Vector3(12, 0.5, 58),
    new Vector3(17, 1, 75),
    new Vector3(22, 1.5, 92),
    new Vector3(15, 2, 109),
    new Vector3(22, 2.5, 126),
    new Vector3(25, 3, 143),
  ];

  const platformSizes = [
    new Vector3(12, 1, 10),
    new Vector3(15, 0.8, 11),
    new Vector3(15, 0.8, 11),
    new Vector3(15, 0.8, 11),
    new Vector3(15, 0.8, 11),
    new Vector3(18, 1, 14),
  ];

  platformPositions.forEach((position, index) => {
    const size = platformSizes[index];

    if (!size) return;

    const platform = MeshBuilder.CreateBox(
      "platform_" + (index + 1),
      {
        width: size.x,
        height: size.y,
        depth: size.z,
      },
      scene
    );

    platform.position.copyFrom(position);
    platform.material = grassMaterial;

    new PhysicsAggregate(
      platform,
      PhysicsShapeType.BOX,
      {
        mass: 0,
        friction: 0.8,
        restitution: 0,
      },
      scene
    );
  });
}

function createCrystals(sceneData: SceneData) {
  const scene = sceneData.scene;
  const assetPath = "./assets/nature/glTF/";

const crystalPositions = [
    new Vector3(12, 1.8, 58),
    new Vector3(17, 2.2, 75),
    new Vector3(22, 2.7, 92),
    new Vector3(15, 3.2, 109),
    new Vector3(22, 3.7, 126),
    new Vector3(25, 4.3, 143),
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

    farmerPivot.scaling.setAll(3);

    sceneData.farmer = farmerPivot;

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

  const tree1 = assetsManager.addMeshTask(
    "tree1 task", "", assetPath, "CommonTree_1.gltf"
  );

  tree1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const treePositions = [
      new Vector3(-45, 0, -42),
      new Vector3(-30, 0, -45),
      new Vector3(-12, 0, -44),
      new Vector3(10, 0, -43),
      new Vector3(32, 0, -42),
      new Vector3(46, 0, -28),
      new Vector3(-46, 0, -12),
      new Vector3(-43, 0, 15),
      new Vector3(-35, 0, 38),
      new Vector3(-15, 0, 45),
      new Vector3(10, 0, 42),
      new Vector3(35, 0, 42),
      new Vector3(46, 0, 18),
      new Vector3(43, 0, -5),
      new Vector3(-25, 0, 18),
      new Vector3(30, 0, 8),
      new Vector3(-10, 0, 75),
      new Vector3(40, 0, 88),
      new Vector3(-8, 0, 112),
      new Vector3(42, 0, 132),
    ];
    treePositions.forEach((position, index) => {
      const tree = index === 0
        ? root
        : root.clone("tree1_clone_" + index, null);

      if (tree) {
        tree.position.copyFrom(position);
        tree.scaling = new Vector3(1.5, 1.5, 1.5);
        tree.rotation.y = index * 0.7;
      }
    });
  };

  const pine1 = assetsManager.addMeshTask(
    "pine1 task", "", assetPath, "Pine_1.gltf"
  );

  pine1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const pinePositions = [
      new Vector3(-38, 0, -35),
      new Vector3(-18, 0, -38),
      new Vector3(5, 0, -36),
      new Vector3(28, 0, -35),
      new Vector3(43, 0, -12),
      new Vector3(-40, 0, 5),
      new Vector3(-32, 0, 30),
      new Vector3(-8, 0, 38),
      new Vector3(20, 0, 35),
      new Vector3(42, 0, 28),
      new Vector3(-16, 0, 68),
      new Vector3(42, 0, 105),
    ];
    pinePositions.forEach((position, index) => {
      const tree = index === 0
        ? root
        : root.clone("pine_clone_" + index, null);

      if (tree) {
        tree.position.copyFrom(position);
        tree.scaling = new Vector3(1.7, 1.7, 1.7);
        tree.rotation.y = index * 0.8;
      }
    });
  };

  const twistedTree = assetsManager.addMeshTask(
    "twistedTree task", "", assetPath, "TwistedTree_1.gltf"
  );

  twistedTree.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const twistedPositions = [
      new Vector3(-47, 0, -30),
      new Vector3(40, 0, -38),
      new Vector3(-44, 0, 28),
      new Vector3(45, 0, 42),
      new Vector3(-25, 0, 52),
      new Vector3(38, 0, 72),
    ];
    twistedPositions.forEach((position, index) => {
      const tree = index === 0
        ? root
        : root.clone("twisted_clone_" + index, null);

      if (tree) {
        tree.position.copyFrom(position);
        tree.scaling = new Vector3(1.3, 1.3, 1.3);
        tree.rotation.y = index;
      }
    });
  };

  const flowers1 = assetsManager.addMeshTask(
    "flowers1 task", "", assetPath, "Flower_3_Group.gltf"
  );

  flowers1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const flowerPositions = [
      new Vector3(-32, 0, -8),
      new Vector3(-12, 0, -32),
      new Vector3(15, 0, -25),
      new Vector3(-38, 0, 20),
      new Vector3(-20, 0, 38),
      new Vector3(8, 0, 32),
      new Vector3(34, 0, 5),
      new Vector3(-14, 0, 70),
    ];

    flowerPositions.forEach((position, index) => {
      const flower = index === 0
        ? root
        : root.clone("flower3_clone_" + index, null);

      if (flower) {
        flower.position.copyFrom(position);
        flower.scaling = new Vector3(2, 2, 2);
        flower.rotation.y = index * 0.6;
      }
    });
  };

  const flowers2 = assetsManager.addMeshTask(
    "flowers2 task", "", assetPath, "Flower_4_Group.gltf"
  );

  flowers2.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const flowerPositions = [
      new Vector3(-30, 0, -22),
      new Vector3(-8, 0, -34),
      new Vector3(24, 0, -20),
      new Vector3(-38, 0, 24),
      new Vector3(-18, 0, 42),
      new Vector3(30, 0, 12),
      new Vector3(38, 0, 78),
    ];

    flowerPositions.forEach((position, index) => {
      const flower = index === 0
        ? root
        : root.clone("flower4_clone_" + index, null);

      if (flower) {
        flower.position.copyFrom(position);
        flower.scaling = new Vector3(2, 2, 2);
        flower.rotation.y = index * 0.9;
      }
    });
  };

  const petals = assetsManager.addMeshTask(
    "petals task", "", assetPath, "Petal_1.gltf"
  );

  petals.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const petalPositions = [
      new Vector3(-24, 0, -8),
      new Vector3(-6, 0, 18),
      new Vector3(18, 0, 30),
      new Vector3(-32, 0, 32),
    ];
    petalPositions.forEach((position, index) => {
      const flower = index === 0
        ? root
        : root.clone("petal_clone_" + index, null);

      if (flower) {
        flower.position.copyFrom(position);
        flower.scaling = new Vector3(1.8, 1.8, 1.8);
        flower.rotation.y = index;
      }
    });
  };

  const fern = assetsManager.addMeshTask(
    "fern task", "", assetPath, "Fern_1.gltf"
  );

  fern.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const fernPositions = [
      new Vector3(-35, 0, -28),
      new Vector3(-12, 0, -35),
      new Vector3(18, 0, -30),
      new Vector3(38, 0, -8),
      new Vector3(-38, 0, 18),
      new Vector3(-18, 0, 38),
      new Vector3(12, 0, 42),
      new Vector3(36, 0, 62),
    ];
    fernPositions.forEach((position, index) => {
      const plant = index === 0
        ? root
        : root.clone("fern_clone_" + index, null);

      if (plant) {
        plant.position.copyFrom(position);
        plant.scaling = new Vector3(2, 2, 2);
        plant.rotation.y = index * 0.7;
      }
    });
  };

  const rock = assetsManager.addMeshTask(
    "rock task", "", assetPath, "Rock_Medium_1.gltf"
  );

  rock.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const rockPositions = [
      new Vector3(-20, 0, -18),
      new Vector3(-34, 0, 12),
      new Vector3(-8, 0, 38),
      new Vector3(28, 0, 25),
    ];
    rockPositions.forEach((position, index) => {
      const stone = index === 0
        ? root
        : root.clone("rock_clone_" + index, null);

      if (stone) {
        stone.position.copyFrom(position);
        stone.scaling = new Vector3(2, 2, 2);
        stone.rotation.y = index * 0.5;
      }
    });
  };

  const pebble = assetsManager.addMeshTask(
    "pebble task", "", assetPath, "Pebble_Round_1.gltf"
  );

  pebble.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const pebblePositions = [
      new Vector3(-18, 0, -20),
      new Vector3(-30, 0, 12),
      new Vector3(-8, 0, 38),
      new Vector3(30, 0, 24),
    ];
    pebblePositions.forEach((position, index) => {
      const stone = index === 0
        ? root
        : root.clone("pebble_clone_" + index, null);

      if (stone) {
        stone.position.copyFrom(position);
        stone.scaling = new Vector3(1.8, 1.8, 1.8);
        stone.rotation.y = index;
      }
    });
  };

  const mushroom = assetsManager.addMeshTask(
    "mushroom task", "", assetPath, "Mushroom_Common.gltf"
  );

  mushroom.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const mushroomPositions = [
      new Vector3(-32, 0, -28),
      new Vector3(-38, 0, 25),
      new Vector3(-18, 0, 38),
      new Vector3(30, 0, 58),
    ];
    mushroomPositions.forEach((position, index) => {
      const plant = index === 0
        ? root
        : root.clone("mushroom_clone_" + index, null);

      if (plant) {
        plant.position.copyFrom(position);
        plant.scaling = new Vector3(1.5, 1.5, 1.5);
      }
    });
  };

  const platformTrees = assetsManager.addMeshTask(
    "platform trees task", "", assetPath, "CommonTree_1.gltf"
  );

  platformTrees.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const treePositions = [
      new Vector3(7, 1, 56),
      new Vector3(22, 1, 76),
      new Vector3(27, 1.5, 90),
      new Vector3(9, 2, 111),
      new Vector3(28, 2.5, 128),
      new Vector3(17, 3, 145),
    ];

    treePositions.forEach((position, index) => {
      const tree = index === 0
        ? root
        : root.clone("platform_tree_" + index, null);

      if (tree) {
        tree.position.copyFrom(position);
        tree.scaling = new Vector3(2.2, 2.2, 2.2);
        tree.rotation.y = index * 0.7;
      }
    });
  };

  const platformFlowers = assetsManager.addMeshTask(
    "platform flowers task", "", assetPath, "Flower_3_Group.gltf"
  );

  platformFlowers.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;
    const flowerPositions = [
      new Vector3(16, 1, 61),
      new Vector3(12, 1.5, 78),
      new Vector3(25, 2, 96),
      new Vector3(12, 2.5, 105),
      new Vector3(19, 3, 131),
      new Vector3(29, 3.5, 146),
    ];

    flowerPositions.forEach((position, index) => {
      const flower = index === 0 ? root : root.clone("platform_flower_" + index, null);
      if (flower) {
        flower.position.copyFrom(position);
        flower.scaling = new Vector3(1.2, 1.2, 1.2);
        flower.rotation.y = index * 0.6;
      }
    });
  };

  const platformFerns = assetsManager.addMeshTask(
    "platform ferns task", "", assetPath, "Fern_1.gltf"
  );

  platformFerns.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;
    const fernPositions = [
      new Vector3(19, 1, 56),
      new Vector3(10, 1.5, 80),
      new Vector3(30, 1.5, 94),
      new Vector3(20, 2, 108),
      new Vector3(12, 2.5, 129),
      new Vector3(30, 3, 139),
    ];

    fernPositions.forEach((position, index) => {
      const plant = index === 0 ? root : root.clone("platform_fern_" + index, null);
      if (plant) {
        plant.position.copyFrom(position);
        plant.scaling = new Vector3(1.2, 1.2, 1.2);
        plant.rotation.y = index * 0.7;
      }
    });
  };

  const pathTask = assetsManager.addMeshTask(
    "stone path task", "", assetPath, "RockPath_Square_Small_1.gltf"
  );

  pathTask.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;
    const pathPositions = [
      new Vector3(0.75, 0.05, 3.5),
      new Vector3(1.5, 0.05, 7),
      new Vector3(2.25, 0.05, 10.5),
      new Vector3(3, 0.05, 14),
      new Vector3(3.75, 0.05, 17.5),
      new Vector3(4.5, 0.05, 21),
      new Vector3(5.25, 0.05, 24.5),
      new Vector3(6, 0.05, 28),
      new Vector3(6.75, 0.05, 31.5),
      new Vector3(7.5, 0.05, 35),
      new Vector3(8.25, 0.05, 38.5),
      new Vector3(9, 0.05, 42),
      new Vector3(9.75, 0.05, 45.5),
      new Vector3(10.5, 0.05, 49),
      new Vector3(11.25, 0.05, 52.5),
      new Vector3(12, 0.05, 56),
    ];

    pathPositions.forEach((position, index) => {
      const pathPiece = index === 0
        ? root
        : root.clone("stone_path_" + index, null);

      if (pathPiece) {
        pathPiece.position.copyFrom(position);
        pathPiece.scaling = new Vector3(2.5, 2.5, 2.5);
        pathPiece.rotation.y = -Math.PI / 4;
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

  sceneData.scene.enablePhysics(
    new Vector3(0, -9.81, 0),
    havokPlugin
  );

  sceneData.light = createLight(sceneData.scene);
  sceneData.ground = createGround(sceneData.scene);
  sceneData.camera = createFollowCamera(sceneData.scene);

  createSky(sceneData.scene);
  createPlatforms(sceneData.scene);
  createCollectibleGui(sceneData);
  addAssets(sceneData);
  createCrystals(sceneData);

  return sceneData;
}


