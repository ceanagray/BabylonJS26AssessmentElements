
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

const naturePath = "./assets/nature/glTF/"; // Folder containing the nature models
const generalPath = "./assets/nature/glTF/"; // Folder containing the general models

type PlatformData = {
  position: Vector3;
  width: number;
  depth: number;
  tree?: [number, number][];
  rocks?: [number, number][];
  crates?: [number, number][];
  coins?: [number, number, number][];
};

const platforms: PlatformData[] = [ // Stores the position and scenery details for each platform
  {
    position: new Vector3(-28.75, 1, -12.5),
    width: 13,
    depth: 11,
    tree: [[-2, -1], [2, 2]],
    rocks: [[0, -3], [3, 0], [-3, 2]],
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
    rocks: [[2, 1]],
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
    rocks: [[-2, 1], [1, 2]],
    crates: [[-2, -2]],
    coins: [[2, 0, 2]],
  },
  {
    position: new Vector3(-12.5, 1, 27.5),
    width: 12,
    depth: 9,
    rocks: [[-2, 1], [2, -1]],
    crates: [[0, 1]],
    coins: [[-2, -1, 2]],
  },
  {
    position: new Vector3(10, 1, 28.75),
    width: 12,
    depth: 10,
    tree: [[2, 0]],
    rocks: [[-2, 1]],
    crates: [[-2, -1]],
    coins: [[2, 1, 2]],
  },
  {
    position: new Vector3(28.75, 1, 18.75),
    width: 13,
    depth: 11,
    tree: [[-2, -1]],
    rocks: [[2, 1]],
    crates: [[2, -1]],
  },
];

function cloneAt( // Creates a copy of a model at a new position
  root: any,
  name: string,
  position: Vector3,
  scale: number,
  rotation = 0
) {
  const clone = root.clone(name, null, false); // Clone the loaded model

  if (clone) {
    clone.position.copyFrom(position); // Set the copy's position
    clone.scaling.setAll(scale); // Set the copy's size
    clone.rotation.y = rotation; // Set the copy's rotation
  }

  return clone;
}

function createLight(scene: Scene) { // Creates cool winter lighting and snowy fog
  const light = new HemisphericLight( // Soft daylight that brightens the snow
    "light",
    new Vector3(0, 1, 0),
    scene
  );

  light.intensity = 0.9; // Keep the snow bright without washing out the scene
  light.diffuse = new Color3(0.78, 0.88, 1); // Set the light color to a cool, slightly blue tint
  light.groundColor = new Color3(0.38, 0.48, 0.62); // Set the ground color to a muted, slightly blue tint
  light.specular = new Color3(0.8, 0.9, 1); // Set the specular color to a soft, slightly blue tint for subtle reflections

  const sunlight = new DirectionalLight( // Cool winter sunlight
    "sunlight",
    new Vector3(-0.6, -1, 0.4),
    scene
  );

  sunlight.intensity = 0.85; // set the sunlight intensity to a moderate level for a soft winter effect
  sunlight.diffuse = new Color3(0.82, 0.9, 1); // set the sunlight color to a cool, slightly blue tint for a wintery feel
  sunlight.specular = new Color3(0.9, 0.95, 1); // set the specular color to a soft, slightly blue tint for subtle reflections

  scene.ambientColor = new Color3(0.42, 0.5, 0.65); // set the ambient color to a muted, slightly blue tint for a wintery atmosphere

  scene.fogMode = Scene.FOGMODE_EXP; // Add pale blue fog for a cold winter atmosphere
  scene.fogColor = new Color3(0.72, 0.82, 0.94); // set the fog color to a cool, slightly blue tint for a wintery effect
  scene.fogDensity = 0.003; // set the fog density to a low value for a subtle wintery effect

  return light;
}

function createGround(scene: Scene) { // Creates the invisible ground collider
  const ground = MeshBuilder.CreateBox( // Create the collider shape for the island
    "platformCollider",
    { width: 30, height: 1, depth: 30 },
    scene
  );

  ground.position.y = 0;
  ground.isVisible = false; // Keep the collider hidden from the player

  new PhysicsAggregate( // Add physics to the ground collider
    ground,
    PhysicsShapeType.BOX,
    { mass: 0, friction: 0.8, restitution: 0 },
    scene
  );

  return ground;
}

function createSky(scene: Scene) { // Creates the skybox around the scene
  const skybox = MeshBuilder.CreateBox("skyBox", { size: 500 }, scene); // Create a large box for the sky
  const skyboxMaterial = new StandardMaterial("skyBox", scene); // Set the skybox appearance

  skyboxMaterial.backFaceCulling = false;
  skyboxMaterial.reflectionTexture = new CubeTexture( // Load the skybox texture
    "./assets/skybox/skybox",
    scene
  );

  skyboxMaterial.reflectionTexture.coordinatesMode = Texture.SKYBOX_MODE; // Use the skybox as the winter sky
  skyboxMaterial.diffuseColor = new Color3(0.72, 0.82, 0.95); // Add a cool blue tint to the sky
  skyboxMaterial.emissiveColor = new Color3(0.04, 0.07, 0.12); // Keep the winter sky softly lit
  skyboxMaterial.specularColor = new Color3(0, 0, 0);
  skybox.material = skyboxMaterial;

  return skybox;
}

function createFollowCamera(scene: Scene) { // Creates the camera that follows the farmer
  const camera = new FollowCamera( // Set up the follow camera
    "followCamera",
    new Vector3(0, 6, -11),
    scene
  );

  camera.radius = 11; // Set the camera distance
  camera.heightOffset = 6; // Set the camera height
  camera.rotationOffset = 180; // Face the camera towards the farmer

  camera.cameraAcceleration = 0.025; // Make camera movement smooth
  camera.maxCameraSpeed = 5; // Limit the camera's movement speed

  camera.lowerRadiusLimit = 11; // Keep the camera at a fixed distance
  camera.upperRadiusLimit = 11;

  camera.inputs.clear(); // Disable the default camera controls

  return camera;
}

function createCoinGUI(scene: Scene) { // Creates the coin counter GUI
  const gui = AdvancedDynamicTexture.CreateFullscreenUI( // Create a full-screen GUI layer
    "coinCounterUI",
    true,
    scene
  );

  const counter = new TextBlock("coinCounter", "COINS: 0 / 9"); // Set the starting counter text

  counter.width = "180px";
  counter.height = "45px"; // Set the counter width
  counter.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT; // Set the counter height
  counter.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP; // Place the counter on the right
  counter.top = "20px"; // Align the counter to the top
  counter.left = "-25px"; // Set the counter's top spacing
  counter.color = "white"; // Set the counter's right spacing
  counter.fontSize = 22; // Set the counter text colour
  counter.fontWeight = "bold"; // Set the counter text size
  counter.outlineWidth = 3; // Make the counter bold
  counter.outlineColor = "black"; // Add an outline so the text is easy to read

  gui.addControl(counter);

  return counter;
}

function createPlatformLoop(scene: Scene, assetsManager: AssetsManager) { // Creates the surrounding platforms
  const movingPlatforms = new Map< // Stores the platforms that move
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
    const collider = MeshBuilder.CreateBox( // Create an invisible collider for this platform
      `jumpPlatformCollider${index}`,
      {
        width: data.width,
        height: 1,
        depth: data.depth,
      },
      scene
    );

    collider.position.copyFrom(data.position); // Prevent the collider from being selected
    collider.isVisible = false;
    collider.isPickable = false;

    const aggregate = new PhysicsAggregate( // Add physics to the platform collider
      collider,
      PhysicsShapeType.BOX,
      { mass: 0, friction: 0.8, restitution: 0 },
      scene
    );

    const task = assetsManager.addMeshTask( // Load the visible snow platform model
      `jumpPlatform${index}`,
      "",
      naturePath,
      "block-snow-large.glb"
    );

    task.onSuccess = (task) => {
      const visual = new TransformNode( // Create a parent for the platform model
        `jumpPlatformVisual${index}`,
        scene
      );

      task.loadedMeshes.forEach((mesh) => { // Attach the loaded model parts to the parent
        if (mesh.parent === null) {
          mesh.parent = visual;
        }
      });

      visual.position.copyFrom(data.position); // Place the visible platform
      visual.scaling = new Vector3( // Scale the model to match the collider
        data.width / 2,
        0.5,
        data.depth / 2
      );

      if (index === 1 || index === 4) { // Only platforms 2 and 5 move
        aggregate.body.setMotionType(PhysicsMotionType.ANIMATED); // Set the platform physics to animated

        movingPlatforms.set(index, { // Save the movement settings for this platform
          aggregate,
          visual, // Remember the platform's original position
          originalPosition: data.position.clone(), // Set how far the platform moves
          distance: 3.5, // Set how quickly the platform moves
          speed: 0.6, // Offset the movement so platforms do not move together
          offset: index * 1.5,
        });
      }
    };
  });

  let elapsed = 0; // Tracks time for the platform movement

  scene.onBeforeRenderObservable.add(() => { // Update the moving platforms every frame
    elapsed += scene.getEngine().getDeltaTime() / 1000; // Add the time passed since the last frame

    movingPlatforms.forEach((platform) => {
      const movement = // Calculate the platform's back-and-forth movement
        Math.sin(elapsed * platform.speed + platform.offset) *
        platform.distance;

      const targetPosition = platform.originalPosition.clone(); // Start from the platform's original position
      targetPosition.x += movement; // Move the platform along the X axis

      platform.aggregate.body.setTargetTransform( // Update the physics collider position
        targetPosition,
        Quaternion.Identity()
      );

      platform.visual.position.copyFrom(targetPosition); // Move the visible platform to match
    });
  });
}

function createCoins( // Creates the coins and handles collecting them
  scene: Scene,
  assetsManager: AssetsManager,
  sceneData: SceneData
) {
  const counter = createCoinGUI(scene); // Create the on-screen coin counter
  const coins: TransformNode[] = []; // Stores the loaded coin models

  const positions: Vector3[] = []; // Stores the positions where coins should appear

  platforms.forEach((platform) => {
    platform.coins?.forEach(([x, z, height]) => { // Check each platform for coin positions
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
    const task = assetsManager.addMeshTask( // Load the gold coin model
      `goldCoin${index}`,
      "",
      generalPath,
      "coin-gold.glb"
    );

    task.onSuccess = function (loadedTask) {
      const coin = new TransformNode(`coin_${index}`, scene); // Create a parent for the coin model
      const root = loadedTask.loadedMeshes[0]; // Get the loaded coin mesh

      if (!root) return;

      root.parent = coin;
      coin.position.copyFrom(position); // Place the coin in the scene
      coin.scaling = new Vector3(1.2, 1.2, 1.2); // Set the coin size

      coins.push(coin); // Add the coin to the list of active coins
    };
  });

  scene.onBeforeRenderObservable.add(() => {
    const farmer = sceneData.farmer; // Get the farmer from the scene data
    if (!farmer) return; // Wait until the farmer has loaded

    coins.forEach((coin) => { // Check every coin
      if (!coin.isEnabled()) return; // Skip coins that have already been collected

      coin.rotation.y += scene.getEngine().getDeltaTime() * 0.0015; // Rotate the coin while it is active

      const distance = Vector3.Distance( // Measure the distance between the farmer and coin
        farmer.getAbsolutePosition(),
        coin.getAbsolutePosition()
      );

      if (distance < 2) { // Collect the coin when the farmer is close
        coin.setEnabled(false); // Hide the collected coin

        const collected = coins.filter( // Count the collected coins
          (item) => !item.isEnabled()
        ).length;

        counter.text = `COINS: ${collected} / 9`; // Update the counter on screen
      }
    });
  });
}

function createRock(
  scene: Scene,
  name: string,
  position: Vector3,
  scale: number,
  rockMaterial: StandardMaterial,
  snowMaterial: StandardMaterial
) { // Creates a low-poly rock with a snowy top
  const rock = MeshBuilder.CreateSphere
  (
    `${name}_base`,
    { diameter: 1, segments: 4 },
    scene
  );

  rock.position.copyFrom(position); // Place the rock in the scene
  rock.scaling = new Vector3 // Scale the rock to make it look more like a natural rock
  (
    scale * 1.1, // Slightly wider than tall for a natural look
    scale * 0.65,// Slightly shorter than wide for a natural look
    scale
  );
  rock.rotation.y = Math.random() * Math.PI; // Randomly rotate the rock for a more natural appearance
  rock.material = rockMaterial; // Apply the rock material to the rock
  rock.isPickable = false; // Prevent the rock from being selected by the player

  const snowCap = MeshBuilder.CreateSphere // Create a low-poly snow cap for the top of the rock
  (
    `${name}_snow`, // Name the snow cap
    { diameter: 1, segments: 4 }, // Use a low number of segments for a low-poly look
    scene
  );

  snowCap.position = position.clone(); // Place the snow cap at the same position as the rock
  snowCap.position.y += scale * 0.32; // Raise the snow cap slightly above the rock to create a natural snow-covered appearance
  snowCap.scaling = new Vector3 //  Scale the snow cap to make it look like a natural snow cover on top of the rock
  (
    scale * 0.9, // Slightly smaller than the rock for a natural snow-covered appearance
    scale * 0.35, // Shorter than the rock for a natural snow-covered appearance
    scale * 0.85 // Slightly smaller than the rock for a natural snow-covered appearance
  );
  snowCap.material = snowMaterial;
  snowCap.isPickable = false;
}

function createRockMaterials(scene: Scene, prefix: string) { // Creates shared materials for the rocks and snow caps
  const rockMaterial = new StandardMaterial(`${prefix}RockMaterial`, scene);
  rockMaterial.diffuseColor = new Color3(0.32, 0.38, 0.46);
  rockMaterial.specularColor = new Color3(0.18, 0.2, 0.24);

  const snowMaterial = new StandardMaterial(`${prefix}RockSnowMaterial`, scene);
  snowMaterial.diffuseColor = new Color3(0.92, 0.97, 1);
  snowMaterial.emissiveColor = new Color3(0.12, 0.15, 0.2);
  snowMaterial.specularColor = new Color3(0.8, 0.9, 1);

  return { rockMaterial, snowMaterial };
}

function addMainIslandScenery( // Adds scenery to the main island
  scene: Scene,
  assetsManager: AssetsManager
) {
  const tree = assetsManager.addMeshTask( // Load the main island tree model
    "mainTrees",
    "",
    naturePath,
    "tree-snow.glb"
  );

  tree.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded tree model
    if (!root) return;

    const positions = [ // Choose where the trees should be placed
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

  const { rockMaterial, snowMaterial } = createRockMaterials(scene, "mainIsland"); // Create materials for the snowy rocks

  const rockPositions = [ // Choose where the rocks should be placed around the main island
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

  rockPositions.forEach((position, index) => {
    createRock(
      scene,
      `mainRock_${index}`,
      position,
      0.8 + Math.random() * 0.5,
      rockMaterial,
      snowMaterial
    );
  });

  const crate = assetsManager.addMeshTask( // Load the crate model
    "mainCrates",
    "",
    generalPath,
    "crate.glb"
  );

  crate.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded crate model
    if (!root) return;

    const positions = [ // Choose where the crates should be placed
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

  const sign = assetsManager.addMeshTask( // Load the sign model
    "sign task",
    "",
    naturePath,
    "sign.glb"
  );

  sign.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded sign model
    if (!root) return;

    root.name = "platformSign"; // Name the sign so it is easy to identify
    root.position = new Vector3(-11, 0.5, -7); // Place the sign on the island
    root.scaling = new Vector3(1.5, 1.5, 1.5); // Set the sign size
    root.rotation.y = Math.PI; // Turn the sign towards the player
  };
}

function addPlatformScenery( // Adds scenery to the surrounding platforms
  scene: Scene,
  assetsManager: AssetsManager
) {
  const tree = assetsManager.addMeshTask( // Load the tree model for the platforms
    "platformTrees",
    "",
    naturePath,
    "tree-snow.glb"
  );

  tree.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded tree model
    if (!root) return;

    let count = 0; // Keep track of how many trees are placed

    platforms.forEach((platform) => {
      platform.tree?.forEach(([x, z]) => {
        const position = new Vector3( // Work out the tree's position on its platform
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

  const { rockMaterial, snowMaterial } = createRockMaterials(scene, "platform"); // Create shared materials for platform rocks
  let rockCount = 0; // Keep track of the rocks placed on the platforms

  platforms.forEach((platform) => {
    platform.rocks?.forEach(([x, z]) => {
      const position = new Vector3( // Work out each rock's position on its platform
        platform.position.x + x,
        platform.position.y + 0.5,
        platform.position.z + z
      );

      createRock(
        scene,
        `platformRock_${rockCount}`,
        position,
        0.75 + Math.random() * 0.35,
        rockMaterial,
        snowMaterial
      );

      rockCount++;
    });
  });

  const crates = assetsManager.addMeshTask( // Load the crate model for the platforms
    "platformCrates",
    "",
    generalPath,
    "crate.glb"
  );

  crates.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded crate model
    if (!root) return;

    let count = 0; // Keep track of how many crates are placed

    platforms.forEach((platform) => {
      platform.crates?.forEach(([x, z]) => {
        const position = new Vector3( // Work out the crate's position on its platform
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

function addAssets(sceneData: SceneData) { // Loads the models and characters for the scene
  const scene = sceneData.scene; // Get the current scene
  const assetsManager = new AssetsManager(scene); // Create the asset loader

  const platform = assetsManager.addMeshTask( // Load the main snow platform
    "snow platform task",
    "",
    naturePath,
    "block-snow-large.glb"
  );

  platform.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded platform model
    if (!root) return;

    root.name = "snowPlatform"; // Give the platform a clear name
    root.position = new Vector3(0, 0, 0); // Place the main island at the centre
    root.scaling = new Vector3(15, 0.5, 15); // Set the size of the main island
  };

  const farmer = assetsManager.addMeshTask( // Load the farmer character
    "farmer task",
    "",
    "./assets/men/",
    "Farmer.gltf"
  );

  farmer.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded farmer model
    if (!root) return;

    const farmerPivot = new TransformNode("farmer-pivot", scene); // Create a parent node to control the farmer

    root.parent = farmerPivot; // Attach the farmer model to its parent
    farmerPivot.position = new Vector3(0, 0.55, 2); // Set the farmer's starting position
    farmerPivot.scaling.setAll(3); // Set the farmer's size

    sceneData.farmer = farmerPivot; // Store the farmer so other scripts can access it

    sceneData.farmerIdleAnimation = task.loadedAnimationGroups.find( // Find the farmer's idle animation
      (animationGroup) => animationGroup.name === "Idle"
    );

    sceneData.farmerWalkAnimation = task.loadedAnimationGroups.find( // Find the farmer's walking animation
      (animationGroup) => animationGroup.name === "Walk"
    );

    sceneData.farmerIdleAnimation?.start(true); // Start the idle animation when the scene loads
  };

  addMainIslandScenery(scene, assetsManager); // Add winter trees, rocks and other scenery to the island
  createPlatformLoop(scene, assetsManager); // Create the surrounding platforms
  addPlatformScenery(scene, assetsManager); // Add trees, snowy rocks and crates to the surrounding platforms
  createCoins(scene, assetsManager, sceneData); // Create the collectible coins

  assetsManager.onTaskErrorObservable.add(function (task) { // Handle any models that fail to load
    console.log(
      "task failed",
      task.errorObject.message,
      task.errorObject.exception
    );
  });

  assetsManager.load(); // Start loading all the assets
}

function createSnowfall(scene: Scene) { // Creates falling snow across the winter scene
  const snowMaterial = new StandardMaterial("snowParticleMaterial", scene);
  snowMaterial.diffuseColor = new Color3(0.9, 0.96, 1); // Set the snow color to a soft, slightly blue tint for a wintery effect
  snowMaterial.emissiveColor = new Color3(0.35, 0.42, 0.5); // Set the emissive color to a muted, slightly blue tint for a wintery effect
  snowMaterial.specularColor = new Color3(1, 1, 1); // Set the specular color to white for a subtle reflective effect on the snow particles
  snowMaterial.disableLighting = true;

  const snowflakes = Array.from({ length: 180 }, (_, index) => { // Create many small snow particles
    const size = 0.035 + Math.random() * 0.055; // Randomly vary the size of the snowflakes for a more natural appearance
    const flake = MeshBuilder.CreateSphere( // Create a low-poly sphere for each snowflake
      `snowflake_${index}`,
      { diameter: size, segments: 3 }, // Use a low number of segments for a low-poly look
      scene
    );

    flake.material = snowMaterial; // Apply the snow material to the snowflake
    flake.position = new Vector3(
      Math.random() * 80 - 40, // Randomly position the snowflake within a wide area for a natural snowfall effect
      Math.random() * 22 + 3, // Start the snowflakes at varying heights for a more dynamic snowfall effect
      Math.random() * 80 - 40 // Randomly position the snowflake within a wide area for a natural snowfall effect
    );
    flake.isPickable = false;

    return {
      flake,
      fallSpeed: 1.5 + Math.random() * 2.5, // Randomly vary the falling speed of the snowflakes for a more natural appearance
      drift: 0.3 + Math.random() * 0.8, // Randomly vary the sideways drift of the snowflakes for a more natural appearance
      sway: Math.random() * Math.PI * 2, // Randomly vary the sway of the snowflakes for a more natural appearance
    };
  });

  let elapsed = 0; // Tracks time so the snow moves smoothly

  scene.onBeforeRenderObservable.add(() => {
    const deltaTime = scene.getEngine().getDeltaTime() / 1000;
    elapsed += deltaTime;

    snowflakes.forEach(({ flake, fallSpeed, drift, sway }) => { // Move each snowflake down with a gentle sideways drift
      flake.position.y -= fallSpeed * deltaTime;
      flake.position.x += (Math.sin(elapsed * 1.2 + sway) * drift + 0.25) * deltaTime; // Add a gentle sideways sway to the snowflake's movement
      flake.position.z += Math.cos(elapsed * 0.7 + sway) * drift * 0.25 * deltaTime; // Add a gentle forward/backward sway to the snowflake's movement

      if (flake.position.y < 0) { // Reset snowflakes after they fall below the platforms
        flake.position.y = 22 + Math.random() * 8; // Reset the snowflake to a random height above the platforms for a more natural snowfall effect
        flake.position.x = Math.random() * 80 - 40; // Reset the snowflake to a random horizontal position for a more natural snowfall effect
        flake.position.z = Math.random() * 80 - 40; //  Reset the snowflake to a random horizontal position for a more natural snowfall effect
      }

      if (flake.position.x > 42) flake.position.x = -42; // Wrap snowflakes around the scene when they drift too far to the right
      if (flake.position.x < -42) flake.position.x = 42; // Wrap snowflakes around the scene when they drift too far to the left
      if (flake.position.z > 42) flake.position.z = -42; // Wrap snowflakes around the scene when they drift too far forward
      if (flake.position.z < -42) flake.position.z = 42; // Wrap snowflakes around the scene when they drift too far backward
    });
  });
}

function createBackgroundMusic(scene: Scene) { // Starts the background music after the player clicks
  const canvas = scene.getEngine().getRenderingCanvas(); // Get the game canvas for the audio input

  if (!canvas) { // Stop if the game canvas is unavailable
    console.error("Could not start background music: game canvas was not found.");
    return;
  }

  let isStarting = false; // Prevent the music from starting more than once
  let hasStarted = false; // Track whether the music has already started

  canvas.addEventListener("pointerdown", async () => { // Wait for the player's first click to unlock audio
    if (isStarting || hasStarted) return; // Ignore extra clicks while audio is starting or playing

    isStarting = true; // Mark the audio as starting

    try {
      const audioEngine = await CreateAudioEngineAsync(); // Create the audio engine
      await audioEngine.unlockAsync(); // Unlock audio playback in the browser

      const winterMusic = await CreateStreamingSoundAsync( // Load the winter music file
        "winter",
        "./assets/audio/winter.mp3",
        { loop: true },
        audioEngine
      );

      winterMusic.play(); // Start playing the music
      hasStarted = true; // Remember that the music has started
      console.log("Background music started");
    } catch (error) { // Handle any audio loading errors
      console.error("Failed to start background music:", error);
    } finally { // Reset the starting flag after the attempt
      isStarting = false;
    }
  });
}

export default function createStartScene( // Creates and returns the winter scene
  engine: Engine,
  havokPlugin: HavokPlugin
) {
  const sceneData: SceneData = { scene: new Scene(engine) }; // Create the scene and its scene data

  sceneData.scene.enablePhysics( // Enable physics and set the scene gravity
    new Vector3(0, -9.81, 0),
    havokPlugin
  );

  sceneData.light = createLight(sceneData.scene); // Set up the cold winter lighting
  sceneData.ground = createGround(sceneData.scene); // Create the invisible ground collider
  sceneData.camera = createFollowCamera(sceneData.scene); // Create the follow camera

  createSky(sceneData.scene); // Add the winter skybox
  createSnowfall(sceneData.scene); // Add falling snow particles
  addAssets(sceneData); // Load the scene models
  createBackgroundMusic(sceneData.scene); // Start the background music
  

  return sceneData; // Return the completed scene data
}
