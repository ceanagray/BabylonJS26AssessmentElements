
//import "@babylonjs/core/Debug/debugLayer";
//import "@babylonjs/inspector";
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

  let grassTexture = new Texture(
    "./assets/nature/textures/grass.jpg",
    scene
  );

  grassTexture.uScale = 8;
  grassTexture.vScale = 8;

  groundMaterial.diffuseTexture = grassTexture;
  ground.material = groundMaterial;

  // Create a static box shape.
  let groundAggregate = new PhysicsAggregate(ground, PhysicsShapeType.BOX, { mass: 0 }, scene);
  return groundAggregate;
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
  texture.ambientTexture = new Texture(
    "./assets/nature/textures/wood.jpg",
    scene
  );
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;
  new PhysicsAggregate(box, PhysicsShapeType.BOX, {mass: 0.2, restitution:0.1, friction:0.4}, scene);
  return box;

}

function createBox2(scene: Scene) {
  let box = MeshBuilder.CreateBox("box", { width: 1, height: 1 }, scene);
  box.position.x = -0.7;
  box.position.y = 5;
  box.position.z = 1;

  var texture = new StandardMaterial("reflective", scene);
  texture.ambientTexture = new Texture(
    "./assets/nature/textures/wood.jpg",
    scene
  );
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;
  new PhysicsAggregate(box, PhysicsShapeType.BOX, {mass: 0.2, restitution:0.1, friction:0.4}, scene);
  return box;
}

function createBox3(scene: Scene) {
  let box = MeshBuilder.CreateBox("box3", { width: 1, height: 1 }, scene);
  box.position = new Vector3(3, 2, 3);

  var texture = new StandardMaterial("reflective3", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(box, PhysicsShapeType.BOX, {mass: 0.2, restitution:0.1, friction:0.4}, scene);
  return box;
}

function createBox4(scene: Scene) {
  let box = MeshBuilder.CreateBox("box4", { width: 1, height: 1 }, scene);
  box.position = new Vector3(-4, 2, -3);

  var texture = new StandardMaterial("reflective4", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(box, PhysicsShapeType.BOX, {mass: 0.2, restitution:0.1, friction:0.4}, scene);
  return box;
}

function createBox5(scene: Scene) {
  let box = MeshBuilder.CreateBox("box5", { width: 1, height: 1 }, scene);
  box.position = new Vector3(5, 2, -4);

  var texture = new StandardMaterial("reflective5", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(box, PhysicsShapeType.BOX, {mass: 0.2, restitution:0.1, friction:0.4}, scene);
  return box;
}

function createBox6(scene: Scene) {
  let box = MeshBuilder.CreateBox("box6", { width: 1, height: 1 }, scene);
  box.position = new Vector3(-5, 4, 4);

  var texture = new StandardMaterial("reflective6", scene);
  texture.ambientTexture = new Texture("./assets/nature/textures/wood.jpg", scene);
  texture.diffuseColor = new Color3(1, 1, 1);
  box.material = texture;

  new PhysicsAggregate(box, PhysicsShapeType.BOX, {mass: 0.2, restitution:0.1, friction:0.4}, scene);
  return box;
}

function mergeAndAggregate(mesh: AbstractMesh[], scene: Scene) {
  // Filter meshes with geometry
  const meshesWithGeometry = mesh.filter(
    (m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0
  );

  if (meshesWithGeometry.length > 0) {
    // MergeMeshes bakes world transforms into vertices, so merged mesh stays at origin
    const mergedMesh = Mesh.MergeMeshes(meshesWithGeometry, true, true, undefined, false, true);
    if (mergedMesh) {
      // Position is already baked into vertices - don't transform again
      new PhysicsAggregate(mergedMesh, PhysicsShapeType.MESH, { mass: 0 }, scene);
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
  // add fixed scene objects here (mass 0)
  const assetsManager = new AssetsManager(scene);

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

    root.position = new Vector3(10, 0, 8);
    root.scaling = new Vector3(0.9, 0.9, 0.9);
    mergeAndAggregate(task.loadedMeshes, scene);

    if (tree1Clone) {
      tree1Clone.position = new Vector3(-10, 0, 8);
      tree1Clone.scaling = new Vector3(0.8, 0.8, 0.8);
      const cloneMeshes = [tree1Clone, ...tree1Clone.getChildMeshes()];
      mergeAndAggregate(cloneMeshes, scene);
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

    root.position = new Vector3(-10, 0, -8);
    root.scaling = new Vector3(0.85, 0.85, 0.85);
    mergeAndAggregate(task.loadedMeshes, scene);

    if (tree2Clone) {
      tree2Clone.position = new Vector3(10, 0, -8);
      tree2Clone.scaling = new Vector3(0.9, 0.9, 0.9);
      const cloneMeshes = [tree2Clone, ...tree2Clone.getChildMeshes()];
      mergeAndAggregate(cloneMeshes, scene);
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
  that.scene.enablePhysics(new Vector3(0, -9.81, 0), new HavokPlugin(true, hk));

  //that.scene.debugLayer.show();

  that.light = createLight(that.scene);
  that.ground = createGround(that.scene);
  that.camera = createArcRotateCamera(that.scene);
  that.box1 = createBox1(that.scene);
  that.box2 = createBox2(that.scene);
  that.box3 = createBox3(that.scene);
  that.box4 = createBox4(that.scene);
  that.box5 = createBox5(that.scene);
  that.box6 = createBox6(that.scene);

  const assetsManager = addAssets(that.scene, that);
  assetsManager.load();

  return that;
}
