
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
const generalPath = "./assets/nature/glTF/"; // Folder containing the general models (coins, crates, etc.)

type PlatformData = {
  position: Vector3;
  width: number;
  depth: number;
  tree?: [number, number][];
  flowers?: [number, number][];
  crates?: [number, number][];
  coins?: [number, number, number][];
};

const platforms: PlatformData[] = [ // Stores the position and scenery details for each platform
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

function createLight(scene: Scene) { // Sets the sunset lighting and fog
  const light = new HemisphericLight( // Main light that brightens the scene
    "light",
    new Vector3(0, 1, 0),
    scene
  );

  light.intensity = 0.8; // Give the scene a warm pink tint
  light.diffuse = new Color3(1, 0.72, 0.75);
  light.groundColor = new Color3(0.35, 0.22, 0.3);
  light.specular = new Color3(1, 0.65, 0.6);

  const sunlight = new DirectionalLight( // Directional light for the sunset effect
    "sunlight",
    new Vector3(-0.6, -1, 0.4),// Set the light direction
    scene
  );

  sunlight.intensity = 1.1; // sunlight.intensity = 1.1; 
  sunlight.diffuse = new Color3(1, 0.62, 0.48); // sunlight color for a warm sunset effect
  sunlight.specular = new Color3(1, 0.72, 0.65); // sunlight specular color

  scene.ambientColor = new Color3(0.35, 0.2, 0.3); // Set the ambient color for a warm sunset effect

  scene.fogMode = Scene.FOGMODE_EXP; // Set the fog mode to exponential for a more natural look
  scene.fogColor = new Color3(0.78, 0.52, 0.62); // Set the fog color to a warm pinkish hue
  scene.fogDensity = 0.002; // Set the fog density to a low value for a subtle effect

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

  skyboxMaterial.reflectionTexture.coordinatesMode = Texture.SKYBOX_MODE; // Give the sky a pink sunset tint
  skyboxMaterial.diffuseColor = new Color3(0.85, 0.58, 0.68); // Add a subtle glow to the sky
  skyboxMaterial.emissiveColor = new Color3(0.12, 0.04, 0.08);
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

  scene.activeCamera = camera; // Set this camera as the active scene camera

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

    const task = assetsManager.addMeshTask( // Load the visible grass platform model
      `jumpPlatform${index}`,
      "",
      naturePath,
      "block-grass-large.glb"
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
          platform.position.x + x, // Calculate the X position for the coin
          platform.position.y + 0.5 + height, // Calculate the Y position for the coin
          platform.position.z + z // Calculate the Z position for the coin
        )
      );
    });
  });

  positions.push(new Vector3(0, 3, 0)); // Add a coin to the main island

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
        farmer.getAbsolutePosition(), // Get the farmer's position in the scene
        coin.getAbsolutePosition() // Get the coin's position in the scene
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

function addMainIslandScenery( // Adds scenery to the main island
  scene: Scene,
  assetsManager: AssetsManager
) {
  const tree = assetsManager.addMeshTask( // Load the main island tree model
    "mainTrees",
    "",
    naturePath,
    "tree.glb"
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

  const flowers = assetsManager.addMeshTask( // Load the flower model
    "mainFlowers",
    "",
    naturePath,
    "flowers.glb"
  );

  flowers.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded flower model
    if (!root) return;

    const positions = [ // Choose where the flowers should be placed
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

    positions.forEach((position, index) => // Place each flower in the scene
      {
      if (index === 0) {
        root.position.copyFrom(position); // Place the first flower in the scene
        root.scaling.setAll(1.5); // Set the first flower's size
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
      new Vector3(-10, 0.5, -5), // 
      new Vector3(-14, 0.5, 5),
      new Vector3(10, 0.5, 10),
      new Vector3(13, 0.5, -5),
    ];

    positions.forEach((position, index) => {
      if (index === 0) {
        root.position.copyFrom(position);
        root.scaling.setAll(2.8); //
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
    "tree.glb"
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

  const flowers = assetsManager.addMeshTask( // Load the flower model for the platforms
    "platformFlowers",
    "",
    naturePath,
    "flowers.glb"
  );

  flowers.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded flower model
    if (!root) return;

    let count = 0; // Keep track of how many flowers are placed

    platforms.forEach((platform) => {
      platform.flowers?.forEach(([x, z]) => {
        const position = new Vector3( // Work out the flower's position on its platform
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

  const platform = assetsManager.addMeshTask( // Load the main grass platform
    "grass platform task",
    "",
    naturePath,
    "block-grass-large.glb"
  );

  platform.onSuccess = function (task) {
    const root = task.loadedMeshes[0]; // Get the loaded platform model
    if (!root) return;

    root.name = "grassPlatform"; // Give the platform a clear name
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

  addMainIslandScenery(scene, assetsManager); // Add trees, flowers and other scenery to the island
  createPlatformLoop(scene, assetsManager); // Create the surrounding platforms
  addPlatformScenery(scene, assetsManager); // Add scenery to the surrounding platforms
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

function createFireflies(scene: Scene) { // Creates the floating firefly particles
  const material = new StandardMaterial("fireflyMaterial", scene); // Give the fireflies a golden glow
  material.emissiveColor = new Color3(1, 0.85, 0.35); // Set the glowing colour
  material.diffuseColor = new Color3(1, 0.85, 0.35); // Set the normal particle colour
  material.disableLighting = true; // Make the glow visible without scene lighting

  const positions = [ // Choose where the fireflies should float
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

  const fireflies = positions.map((position, index) => { // Create each firefly particle
    const firefly = MeshBuilder.CreateSphere( // Create a small sphere for each firefly
      `firefly${index}`,
      { diameter: 0.18, segments: 4 }, // Set the size and detail of the firefly sphere
      scene
    );

    firefly.material = material;
    firefly.position.copyFrom(position); // Apply the glowing material

    return { firefly, start: position.clone(), phase: index * 0.8 }; // Store the firefly's starting position and a phase offset for smooth movement
  });

  let elapsed = 0;

  scene.onBeforeRenderObservable.add(() => {
    elapsed += scene.getEngine().getDeltaTime() / 1000; // Track time so the particles move smoothly

    fireflies.forEach(({ firefly, start, phase }) => { // Update the fireflies every frame
      firefly.position.y = start.y + Math.sin(elapsed * 1.5 + phase) * 0.5; // Move each firefly gently up and down
      firefly.position.x = start.x + Math.sin(elapsed + phase) * 0.3; // Move each firefly gently up and down
    });
  });
}

function createBackgroundMusic(scene: Scene) { // Starts the forest music after the player clicks
  const canvas = scene.getEngine().getRenderingCanvas(); // Get the game canvas for the audio input

  if (!canvas) { // Stop if the game canvas is unavailable
    console.error("Could not start forest music: game canvas was not found.");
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

      const forestMusic = await CreateStreamingSoundAsync( // Load the forest music file
        "forest",
        "./assets/audio/forest.mp3",
        { loop: true },
        audioEngine
      );

      forestMusic.play(); // Start playing the music
      hasStarted = true; // Remember that the music has started
      console.log("Forest background music started");
    } catch (error) { // Handle any audio loading errors
      console.error("Failed to start forest background music:", error);
    } finally { // Reset the starting flag after the attempt
      isStarting = false;
    }
  });
}

export default function createStartScene( // Creates and returns scene one
  engine: Engine,
  havokPlugin: HavokPlugin
) {
  const sceneData: SceneData = { scene: new Scene(engine) }; // Create the scene and its scene data

  sceneData.scene.enablePhysics // enable the physics engine for the scene
  ( 
    new Vector3(0, -9.81, 0), // Set the gravity 
    havokPlugin
  );

  sceneData.light = createLight(sceneData.scene); // Set up the sunset lighting
  sceneData.ground = createGround(sceneData.scene); // Create the invisible ground collider
  sceneData.camera = createFollowCamera(sceneData.scene); // Create the follow camera

  createSky(sceneData.scene); // Add the skybox
  createFireflies(sceneData.scene); // Add the firefly particles
  addAssets(sceneData); // Load the scene models
  createBackgroundMusic(sceneData.scene); // Start the forest background music
  

  return sceneData; // Return the completed scene data
}
