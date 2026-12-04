import "@babylonjs/loaders/glTF/2.0";
import { getHavok } from "./havok";
import {
  Scene,
  ArcRotateCamera,
  AssetsManager,
  Vector3,
  HemisphericLight,
  MeshBuilder,
  Mesh,
  Camera,
  Engine,
  HavokPlugin,
  PhysicsAggregate,
  PhysicsShapeType,
  Color3,
  StandardMaterial,
  Texture,
  AbstractMesh,
  MeshAssetTask,
  TransformNode,
  AnimationGroup,
} from "@babylonjs/core";

function createLight(scene: Scene) {
  const light = new HemisphericLight("light", new Vector3(0, 1, 0), scene);
  light.intensity = 0.7;
  return light;
}

function createGround(scene: Scene) {
  let ground = MeshBuilder.CreateGround(
    "ground",
    { width: 24, height: 24 },
    scene
  );

  let groundMaterial = new StandardMaterial("groundMaterial", scene);
  let grassTexture = new Texture("./assets/nature/textures/grass.jpg", scene);

  grassTexture.uScale = 8;
  grassTexture.vScale = 8;

  groundMaterial.diffuseTexture = grassTexture;
  ground.material = groundMaterial;

  let groundAggregate = new PhysicsAggregate(
    ground,
    PhysicsShapeType.BOX,
    { mass: 0 },
    scene
  );

  return groundAggregate;
}


function createJumpPlatforms(scene: Scene) // New function to create jumping platforms and boxes
{
  // Create the first jumping platform
  const platform1 = MeshBuilder.CreateBox 
  (
    "platform1",
    { width: 10, height: 0.5, depth: 10 }, // Dimensions of the platform
    scene
  );

  platform1.position = new Vector3(17, 0.5, 0); // Position the platform beside the main ground

  const platformMaterial1 = new StandardMaterial("platformMaterial1", scene); // Create a material for the platform
  const platformGrass1 = new Texture("./assets/nature/textures/grass.jpg", scene); // Create a grass texture for the platform
  platformGrass1.uScale = 4; // Scale the texture to repeat it across the platform
  platformGrass1.vScale = 4; // Scale the texture to repeat it across the platform
  platformMaterial1.diffuseTexture = platformGrass1;
  platform1.material = platformMaterial1; // Assign the material to the platform

  new PhysicsAggregate
  (
    platform1,
    PhysicsShapeType.BOX,
    { mass: 0 },
    scene
  );

  // Create the second jumping platform
  const platform2 = MeshBuilder.CreateBox(
    "platform2",
    { width: 10, height: 0.5, depth: 10 },
    scene
  );

  platform2.position = new Vector3(-17, 1, 0);

  const platformMaterial2 = new StandardMaterial("platformMaterial2", scene); // Create a material for the second platform
  const platformGrass2 = new Texture("./assets/nature/textures/grass.jpg", scene); // Create a grass texture for the second platform
  platformGrass2.uScale = 4; // Scale the texture to repeat it across the second platform
  platformGrass2.vScale = 4; // Scale the texture to repeat it across the second platform
  platformMaterial2.diffuseTexture = platformGrass2; // Assign the texture to the material
  platform2.material = platformMaterial2; //  Assign the material to the second platform

  new PhysicsAggregate(
    platform2,
    PhysicsShapeType.BOX,
    { mass: 0 },
    scene
  );

  // Create a box on the first platform
  const box7 = MeshBuilder.CreateBox
  (
    "box7",
    { width: 1, height: 1 },
    scene
  );

  box7.position = new Vector3(18, 1.25, 1); // Position the box on top of the first platform

  const boxMaterial7 = new StandardMaterial("boxMaterial7", scene); // Create a material for the box
  boxMaterial7.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene); // Create a wood texture for the box
  box7.material = boxMaterial7;

  new PhysicsAggregate(
    box7,
    PhysicsShapeType.BOX,
    { mass: 0.2, restitution: 0.1, friction: 0.4 },
    scene
  );

  // Create a box on the second platform
  const box8 = MeshBuilder.CreateBox(
    "box8",
    { width: 1, height: 1 },
    scene
  );

  box8.position = new Vector3(-18, 1.75, 1); // Position the box on top of the second platform

  const boxMaterial8 = new StandardMaterial("boxMaterial8", scene); // Create a material for the box
  boxMaterial8.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene); // Create a wood texture for the box
  box8.material = boxMaterial8; // Assign the material to the box

  new PhysicsAggregate(
    box8,
    PhysicsShapeType.BOX,
    { mass: 0.2, restitution: 0.1, friction: 0.4 },
    scene
  );
}


function createArcRotateCamera(scene: Scene) {
  let camAlpha = -Math.PI / 2,
    camBeta = Math.PI / 2.5,
    camDist = 10,
    camTarget = new Vector3(0, 0, 0);

  let camera = new ArcRotateCamera(
    "camera1",
    camAlpha,
    camBeta,
    camDist,
    camTarget,
    scene
  );

  camera.attachControl(true);
  return camera;
}

function createBox1(scene: Scene) {
  let box = MeshBuilder.CreateBox("box", { width: 1, height: 1 }, scene);
  box.position.x = -1;
  box.position.y = 3;
  box.position.z = 1;

  var texture = new StandardMaterial("reflective", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(
    box,
    PhysicsShapeType.BOX,
    { mass: 0.2, restitution: 0.1, friction: 0.4 },
    scene
  );

  return box;
}

function createBox2(scene: Scene) {
  let box = MeshBuilder.CreateBox("box1", { width: 1, height: 1 }, scene);
  box.position.x = -0.7;
  box.position.y = 5;
  box.position.z = 1;

  var texture = new StandardMaterial("reflective", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(
    box,
    PhysicsShapeType.BOX,
    { mass: 0.2, restitution: 0.1, friction: 0.4 },
    scene
  );

  return box;
}

function createBox3(scene: Scene) {
  let box = MeshBuilder.CreateBox("box3", { width: 1, height: 1 }, scene);
  box.position = new Vector3(3, 2, 3);

  var texture = new StandardMaterial("reflective3", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(
    box,
    PhysicsShapeType.BOX,
    { mass: 0.2, restitution: 0.1, friction: 0.4 },
    scene
  );

  return box;
}

function createBox4(scene: Scene) {
  let box = MeshBuilder.CreateBox("box4", { width: 1, height: 1 }, scene);
  box.position = new Vector3(-4, 2, -3);

  var texture = new StandardMaterial("reflective4", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(
    box,
    PhysicsShapeType.BOX,
    { mass: 0.2, restitution: 0.1, friction: 0.4 },
    scene
  );

  return box;
}

function createBox5(scene: Scene) {
  let box = MeshBuilder.CreateBox("box5", { width: 1, height: 1 }, scene);
  box.position = new Vector3(5, 2, -4);

  var texture = new StandardMaterial("reflective5", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(
    box,
    PhysicsShapeType.BOX,
    { mass: 0.2, restitution: 0.1, friction: 0.4 },
    scene
  );

  return box;
}

function createBox6(scene: Scene) {
  let box = MeshBuilder.CreateBox("box6", { width: 1, height: 1 }, scene);
  box.position = new Vector3(-5, 4, 4);

  var texture = new StandardMaterial("reflective6", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(
    box,
    PhysicsShapeType.BOX,
    { mass: 0.2, restitution: 0.1, friction: 0.4 },
    scene
  );

  return box;
}

function mergeAndAggregate(mesh: AbstractMesh[], scene: Scene) {
  const meshesWithGeometry = mesh.filter(
    (m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0
  );

  if (meshesWithGeometry.length > 0) {
    const mergedMesh = Mesh.MergeMeshes(
      meshesWithGeometry,
      true,
      true,
      undefined,
      false,
      true
    );

    if (mergedMesh) {
      new PhysicsAggregate(
        mergedMesh,
        PhysicsShapeType.MESH,
        { mass: 0 },
        scene
      );
    }
  }
}

function addAssets(
  scene: Scene,
  sceneData: {
    farmer?: TransformNode;
    farmerIdleAnimation?: AnimationGroup;
    farmerWalkAnimation?: AnimationGroup;
  }
) {
  const assetsManager = new AssetsManager(scene);

  // Farmer
  const farmer: MeshAssetTask = assetsManager.addMeshTask(
    "farmer task",
    "",
    "./assets/men/",
    "Farmer.gltf"
  );

  farmer.onSuccess = function (task) {
    const root = task.loadedMeshes[0];

    const farmerPivot = new TransformNode("farmer-pivot", scene);
    root!.parent = farmerPivot;

    sceneData.farmer = farmerPivot;

    sceneData.farmerIdleAnimation = task.loadedAnimationGroups.find(
      (animationGroup) => animationGroup.name === "Idle"
    );

    sceneData.farmerWalkAnimation = task.loadedAnimationGroups.find(
      (animationGroup) => animationGroup.name === "Walk"
    );

    sceneData.farmerIdleAnimation?.start(true);
  };

  // Trees
  const tree1 = assetsManager.addMeshTask(
    "tree1 task",
    "",
    "./assets/nature/glTF/",
    "CommonTree_1.gltf"
  );

  tree1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;
    const tree1Clone = root.clone("tree1_clone", null);
    const platformTree1 = root.clone("platformTree1", null);

    root.position = new Vector3(10, 0, 8);
    root.scaling = new Vector3(0.9, 0.9, 0.9);
    mergeAndAggregate(task.loadedMeshes, scene);

    if (tree1Clone) {
      tree1Clone.position = new Vector3(-10, 0, 8);
      tree1Clone.scaling = new Vector3(0.8, 0.8, 0.8);
      const cloneMeshes = [tree1Clone, ...tree1Clone.getChildMeshes()];
      mergeAndAggregate(cloneMeshes, scene);
    }

    if (platformTree1) {
      platformTree1.position = new Vector3(14, 0.75, -2);
      platformTree1.scaling = new Vector3(0.9, 0.9, 0.9);
      const platformTreeMeshes = [platformTree1, ...platformTree1.getChildMeshes()];
      mergeAndAggregate(platformTreeMeshes, scene);
    }
  };

  const tree2 = assetsManager.addMeshTask(
    "tree2 task",
    "",
    "./assets/nature/glTF/",
    "CommonTree_2.gltf"
  );

  tree2.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;
    const tree2Clone = root.clone("tree2_clone", null);
    const platformTree2 = root.clone("platformTree2", null);

    root.position = new Vector3(-10, 0, -8);
    root.scaling = new Vector3(0.85, 0.85, 0.85);
    mergeAndAggregate(task.loadedMeshes, scene);

    if (tree2Clone) {
      tree2Clone.position = new Vector3(10, 0, -8);
      tree2Clone.scaling = new Vector3(0.9, 0.9, 0.9);
      const cloneMeshes = [tree2Clone, ...tree2Clone.getChildMeshes()];
      mergeAndAggregate(cloneMeshes, scene);
    }

    if (platformTree2) {
      platformTree2.position = new Vector3(-14, 1.25, -2);
      platformTree2.scaling = new Vector3(0.85, 0.85, 0.85);
      const platformTreeMeshes = [platformTree2, ...platformTree2.getChildMeshes()];
      mergeAndAggregate(platformTreeMeshes, scene);
    }
  };

  const tree3 = assetsManager.addMeshTask(
    "tree3 task",
    "",
    "./assets/nature/glTF/",
    "CommonTree_3.gltf"
  );

  tree3.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;
    const tree3Clone = root.clone("tree3_clone", null);

    root.position = new Vector3(0, 0, 10);
    root.scaling = new Vector3(0.9, 0.9, 0.9);
    mergeAndAggregate(task.loadedMeshes, scene);

    if (tree3Clone) {
      tree3Clone.position = new Vector3(0, 0, -10);
      tree3Clone.scaling = new Vector3(0.75, 0.75, 0.75);
      const cloneMeshes = [tree3Clone, ...tree3Clone.getChildMeshes()];
      mergeAndAggregate(cloneMeshes, scene);
    }
  };

  // Short grass
  const grass1 = assetsManager.addMeshTask(
    "grass1 task",
    "",
    "./assets/nature/glTF/",
    "Grass_Common_Short.gltf"
  );

  grass1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const positions = [
      new Vector3(-9, 0, -5),
      new Vector3(-6, 0, -8),
      new Vector3(-3, 0, 9),
      new Vector3(3, 0, -8),
      new Vector3(6, 0, 9),
      new Vector3(9, 0, -3),
      new Vector3(-9, 0, 5),
      new Vector3(8, 0, 5),
      new Vector3(-5, 0, 5),
      new Vector3(5, 0, -5)
    ];

    positions.forEach((position, i) => {
      const grass = i === 0 ? root : root.clone("grass1_" + i, null);

      if (grass) {
        grass.position.copyFrom(position);
        grass.scaling = new Vector3(1, 1, 1);
      }
    });
  };

  // Wispy grass
  const grass2 = assetsManager.addMeshTask(
    "grass2 task",
    "",
    "./assets/nature/glTF/",
    "Grass_Wispy_Short.gltf"
  );

  grass2.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const positions = [
      new Vector3(-8, 0, -9),
      new Vector3(-4, 0, -6),
      new Vector3(0, 0, 10),
      new Vector3(4, 0, 8),
      new Vector3(8, 0, -8),
      new Vector3(9, 0, 2),
      new Vector3(-9, 0, 2),
      new Vector3(6, 0, 5)
    ];

    positions.forEach((position, i) => {
      const grass = i === 0 ? root : root.clone("grass2_" + i, null);

      if (grass) {
        grass.position.copyFrom(position);
        grass.scaling = new Vector3(1, 1, 1);
      }
    });
  };

  // Bushes
  const bush1 = assetsManager.addMeshTask(
    "bush1 task",
    "",
    "./assets/nature/glTF/",
    "Bush_Common_Flowers.gltf"
  );

  bush1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const positions = [
      new Vector3(-10, 0, 3),
      new Vector3(10, 0, -5),
      new Vector3(-6, 0, 10),
      new Vector3(5, 0, 10)
    ];

    positions.forEach((position, i) => {
      const bush = i === 0 ? root : root.clone("bush1_" + i, null);

      if (bush) {
        bush.position.copyFrom(position);
        bush.scaling = new Vector3(0.8, 0.8, 0.8);
      }
    });
  };

  // Flowers
  const flowers1 = assetsManager.addMeshTask(
    "flowers1 task",
    "",
    "./assets/nature/glTF/",
    "Flower_4_Group.gltf"
  );

  flowers1.onSuccess = function (task) {
    const root = task.loadedMeshes[0]!;

    const positions = [
      new Vector3(-10, 0, -6),
      new Vector3(10, 0, 6),
      new Vector3(-5, 0, -10),
      new Vector3(5, 0, -10),
      new Vector3(9, 0, 9)
    ];

    positions.forEach((position, i) => {
      const flower = i === 0 ? root : root.clone("flowers1_" + i, null);

      if (flower) {
        flower.position.copyFrom(position);
        flower.scaling = new Vector3(0.8, 0.8, 0.8);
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

  return assetsManager;
}

export default async function createStartScene(engine: Engine) {
  interface SceneData {
    scene: Scene;
    light?: HemisphericLight;
    ground?: PhysicsAggregate;
    camera?: Camera;
    box1?: Mesh;
    box2?: Mesh;
    box3?: Mesh;
    box4?: Mesh;
    box5?: Mesh;
    box6?: Mesh;
    farmer?: TransformNode;
    farmerIdleAnimation?: AnimationGroup;
    farmerWalkAnimation?: AnimationGroup;
  }

  let that: SceneData = { scene: new Scene(engine) };

  const hk = await getHavok();
  that.scene.enablePhysics(
    new Vector3(0, -9.81, 0),
    new HavokPlugin(true, hk)
  );

  that.light = createLight(that.scene);
  that.ground = createGround(that.scene);
  that.camera = createArcRotateCamera(that.scene);
  that.box1 = createBox1(that.scene);
  that.box2 = createBox2(that.scene);
  that.box3 = createBox3(that.scene);
  that.box4 = createBox4(that.scene);
  that.box5 = createBox5(that.scene);
  that.box6 = createBox6(that.scene);
  createJumpPlatforms(that.scene);

  const assetsManager = addAssets(that.scene, that);
  assetsManager.load();

  return that;
}
