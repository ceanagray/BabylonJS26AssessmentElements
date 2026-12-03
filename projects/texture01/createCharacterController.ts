
import "@babylonjs/loaders/glTF/2.0";
import * as GUI from "@babylonjs/gui";

import {
  Scene,
  AbstractMesh,
  Vector3,
  MeshBuilder,
  PhysicsCharacterController,
  Quaternion,
  CharacterSupportedState,
  KeyboardEventTypes,
  StandardMaterial,
  Color3,
  ArcRotateCamera,
} from "@babylonjs/core";
import type { SceneData } from "./interfaces";

export function createCharacterController(sceneData: SceneData) {
  const scene = sceneData.scene;
  const followCamera = sceneData.camera as ArcRotateCamera; // Get the existing camera
  const cameraTarget = followCamera.target.clone(); // Store the camera target

  // Character state machine
  let characterState = "ON_GROUND";
  const inAirSpeed = 8.0;
  const onGroundSpeed = 10;
  const jumpHeight = 1.5;
  const characterGravity = new Vector3(0, -18, 0);

  // Speed settings
  let playerSpeed = onGroundSpeed; // Initial speed setting
  const minSpeed = 2; // Minimum speed setting
  const maxSpeed = 20; // Maximum speed setting
  const speedStep = 1; // Step size for speed adjustment

  // Box collision tracking
  const collisionBoxes = ["box1", "box2", "box3", "box4", "box5", "box6"]
    .map((name) => scene.getMeshByName(name))
    .filter((box): box is AbstractMesh => box !== null);

  let collisionCount = 0;
  let currentlyColliding = new Set<AbstractMesh>();


  // Create GUI
  const advancedTexture = GUI.AdvancedDynamicTexture.CreateFullscreenUI(
    "PlayerHUD",
    true,
    scene
  );

  const controls = new GUI.StackPanel(); // Create a stack panel to hold the GUI controls
  controls.width = "220px"; // Set the width of the controls
  controls.height = "155px"; // Set the height of the controls
  controls.horizontalAlignment = GUI.Control.HORIZONTAL_ALIGNMENT_LEFT; // Align controls to the left
  controls.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP; // Align controls to the top
  controls.left = "20px"; // Set the distance from the left side
  controls.top = "20px"; // Set the distance from the top
  advancedTexture.addControl(controls); // Add controls to the screen

  const titleText = new GUI.TextBlock(); // Create a text block for the title
  titleText.text = "PLAYER CONTROLS"; // Set the title text
  titleText.height = "30px"; // Set the height of the title
  titleText.color = "#8db9ff"; // Set the title text colour
  titleText.fontSize = 18; // Set the title font size
  titleText.fontWeight = "bold"; // Make the title bold
  controls.addControl(titleText); // Add the title to the controls

  const speedText = new GUI.TextBlock(); // Create a text block for displaying the speed setting
  speedText.text = "Speed: " + playerSpeed; // Set the initial speed text
  speedText.height = "30px"; // Set the height of the speed text
  speedText.color = "white"; // Set the speed text colour
  speedText.fontSize = 16; // Set the speed text font size
  controls.addControl(speedText); // Add the speed text to the controls

  const actualSpeedText = new GUI.TextBlock(); // Create a text block for displaying the actual speed
  actualSpeedText.text = "Current speed: 0.0"; // Set the initial actual speed
  actualSpeedText.height = "25px"; // Set the height of the actual speed text
  actualSpeedText.color = "#c3ccdc"; // Set the actual speed text colour
  actualSpeedText.fontSize = 14; // Set the actual speed font size
  controls.addControl(actualSpeedText); // Add the actual speed text to the controls

  const buttonRow = new GUI.StackPanel(); // Create a stack panel to hold the buttons
  buttonRow.isVertical = false; // Set the buttons to display horizontally
  buttonRow.height = "45px"; // Set the height of the button row
  controls.addControl(buttonRow); // Add the button row to the controls

  const minusButton = GUI.Button.CreateSimpleButton("MinusButton", "-"); // Create a button for decreasing speed
  minusButton.width = "65px"; // Set the width of the minus button
  minusButton.height = "35px"; // Set the height of the minus button
  minusButton.color = "white"; // Set the text colour of the minus button
  minusButton.background = "#3975bd"; // Set the background colour of the minus button
  minusButton.fontSize = 22; // Set the font size of the minus button
  buttonRow.addControl(minusButton); // Add the minus button to the button row

  const plusButton = GUI.Button.CreateSimpleButton("PlusButton", "+"); // Create a button for increasing speed
  plusButton.width = "65px"; // Set the width of the plus button
  plusButton.height = "35px"; // Set the height of the plus button
  plusButton.color = "white"; // Set the text colour of the plus button
  plusButton.background = "#27834a"; // Set the background colour of the plus button
  plusButton.fontSize = 22; // Set the font size of the plus button
  buttonRow.addControl(plusButton); // Add the plus button to the button row

  // Decrease player speed when the minus button is clicked
  minusButton.onPointerClickObservable.add(() => {
    playerSpeed = Math.max(minSpeed, playerSpeed - speedStep); // Decrease speed but not below the minimum
    speedText.text = "Speed: " + playerSpeed; // Update the speed setting text
  });

  // Increase player speed when the plus button is clicked
  plusButton.onPointerClickObservable.add(() => {
    playerSpeed = Math.min(maxSpeed, playerSpeed + speedStep); // Increase speed but not above the maximum
    speedText.text = "Speed: " + playerSpeed; // Update the speed setting text
  });

  // Display the number of box collisions
  const collisionText = new GUI.TextBlock(); // Create a text block for displaying the number of box collisions
  collisionText.text = "BOX COLLISIONS: 0"; // Set the initial collision count text
  collisionText.width = "250px"; // Set the width of the collision text
  collisionText.height = "45px"; // Set the height of the collision text
  collisionText.color = "#8db9ff"; // Set the collision text colour
  collisionText.fontSize = 18; // Set the collision text font size
  collisionText.fontWeight = "bold"; // Make the collision text bold
  collisionText.horizontalAlignment = GUI.Control.HORIZONTAL_ALIGNMENT_RIGHT; // Align the collision text to the right
  collisionText.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP; // Align the collision text to the top
  collisionText.textHorizontalAlignment = GUI.Control.HORIZONTAL_ALIGNMENT_CENTER; // Center the text horizontally within the control
  collisionText.top = "20px"; // Set the distance from the top of the screen
  collisionText.left = "-20px"; // Set the distance from the right side of the screen (negative value for right alignment)
  advancedTexture.addControl(collisionText);

  // Input tracking
  let keyInput = new Vector3(0, 0, 0);
  let wantJump = false;

  // Character orientation
  let characterOrientation = Quaternion.Identity();
  let forwardLocalSpace = new Vector3(0, 0, 1);

  const getCameraRelativeInput = () => { // Get movement directions based on the camera
    const forward = new Vector3(-Math.cos(followCamera.alpha), 0, -Math.sin(followCamera.alpha)); // Get the forward direction
    const right = new Vector3(-Math.sin(followCamera.alpha), 0, Math.cos(followCamera.alpha)); // Get the right direction
    return right.scale(keyInput.x).addInPlace(forward.scale(keyInput.z)); // Combine the movement directions
  };

  // Create visual capsule mesh
  const h = 1.8;
  const r = 0.6;
  let displayCapsule = MeshBuilder.CreateCapsule(
    "CharacterDisplay",
    { height: h, radius: r },
    scene
  );
  displayCapsule.position = new Vector3(0, h / 2, 0);

  // Apply material for visibility
  const capsuleMat = new StandardMaterial("capsuleMat", scene);
  capsuleMat.diffuseColor = new Color3(0.8, 0.2, 0.2);
  capsuleMat.emissiveColor = new Color3(0.3, 0.1, 0.1);
  displayCapsule.material = capsuleMat;
  displayCapsule.isVisible = false;

  // Debug: log initial position
  console.log("Capsule initial position:", displayCapsule.position);

  // Create physics character controller
  let characterController = new PhysicsCharacterController(
    displayCapsule.position.clone(),
    { capsuleHeight: h, capsuleRadius: r },
    scene
  );

  // Compute desired velocity based on input and state
  const getDesiredVelocity = function (
    deltaTime: number,
    supportInfo: {
      supportedState: CharacterSupportedState;
      averageSurfaceNormal: Vector3;
      averageSurfaceVelocity: Vector3;
    },
    currentVelocity: Vector3
  ): Vector3 {
    // Update state
    if (characterState === "ON_GROUND" && supportInfo.supportedState !== CharacterSupportedState.SUPPORTED) {
      characterState = "IN_AIR";
    } else if (characterState === "IN_AIR" && supportInfo.supportedState === CharacterSupportedState.SUPPORTED) {
      characterState = "ON_GROUND";
    }

    // Check for jump transition
    if (characterState === "ON_GROUND" && wantJump) {
      characterState = "START_JUMP";
    } else if (characterState === "START_JUMP") {
      characterState = "IN_AIR";
    }

    let upWorld = characterGravity.normalizeToNew();
    upWorld.scaleInPlace(-1.0);
    let forwardWorld = forwardLocalSpace.applyRotationQuaternion(characterOrientation);

    if (characterState === "IN_AIR") {
      let desiredVelocity = getCameraRelativeInput().scale(inAirSpeed * (playerSpeed / onGroundSpeed)); // Calculate movement relative to the camera
      let outputVelocity = characterController.calculateMovement(
        deltaTime,
        forwardWorld,
        upWorld,
        currentVelocity,
        Vector3.ZeroReadOnly,
        desiredVelocity,
        upWorld
      );
      // Restore vertical component and apply gravity
      outputVelocity.addInPlace(upWorld.scale(-outputVelocity.dot(upWorld)));
      outputVelocity.addInPlace(upWorld.scale(currentVelocity.dot(upWorld)));
      outputVelocity.addInPlace(characterGravity.scale(deltaTime));
      return outputVelocity;
    } else if (characterState === "ON_GROUND") {
      let desiredVelocity = getCameraRelativeInput().scale(playerSpeed); // Calculate movement relative to the camera

      let outputVelocity = characterController.calculateMovement(
        deltaTime,
        forwardWorld,
        supportInfo.averageSurfaceNormal,
        currentVelocity,
        supportInfo.averageSurfaceVelocity,
        desiredVelocity,
        upWorld
      );
      // Project velocity onto ground plane
      outputVelocity.subtractInPlace(supportInfo.averageSurfaceVelocity);
      let inv1k = 1e-3;
      if (outputVelocity.dot(upWorld) > inv1k) {
        let velLen = outputVelocity.length();
        outputVelocity.normalizeFromLength(velLen);
        let horizLen = velLen / supportInfo.averageSurfaceNormal.dot(upWorld);
        let c = supportInfo.averageSurfaceNormal.cross(outputVelocity);
        outputVelocity = c.cross(upWorld);
        outputVelocity.scaleInPlace(horizLen);
      }
      outputVelocity.addInPlace(supportInfo.averageSurfaceVelocity);
      return outputVelocity;
    } else if (characterState === "START_JUMP") {
      let u = Math.sqrt(2 * characterGravity.length() * jumpHeight);
      let curRelVel = currentVelocity.dot(upWorld);
      return currentVelocity.add(upWorld.scale(u - curRelVel));
    }
    return Vector3.Zero();
  };

  // Sync visual mesh with physics controller every frame
  scene.onBeforeRenderObservable.add(() => {
    const position = characterController.getPosition(); // Get the player's position
    displayCapsule.position.copyFrom(position); // Move the capsule to the player's position
// Check for box collisions
   const newCollisions = new Set<AbstractMesh>();

   collisionBoxes.forEach((box) => 
    {
    if (displayCapsule.intersectsMesh(box, false))
       {
        newCollisions.add(box);

    if (!currentlyColliding.has(box)) 
      {
      collisionCount++;
      collisionText.text = "BOX COLLISIONS: " + collisionCount;
      }
        }
    });

    currentlyColliding = newCollisions;

    const velocity = characterController.getVelocity(); // Get the player's movement speed

    const deltaTime = scene.getEngine().getDeltaTime() / 1000; // Get the time between frames
    const smoothFactor = 1 - Math.exp(-8 * deltaTime); // Set the camera smoothing speed

    // Camera follow system
    const targetPosition = new Vector3(position.x, position.y + h / 2, position.z); // Get the player's position for the camera
    Vector3.LerpToRef(cameraTarget, targetPosition, smoothFactor, cameraTarget); // Smoothly move the camera target
    followCamera.target.copyFrom(cameraTarget); // Move the camera with the player
    followCamera.radius = 10; // Keep the camera at a fixed distance

    const actualSpeed = Math.sqrt( // Calculate the player's horizontal speed
      velocity.x * velocity.x + velocity.z * velocity.z
    );
    actualSpeedText.text = "Current speed: " + actualSpeed.toFixed(1); // Display the current speed

    const farmer = sceneData.farmer; // Get the farmer model
    if (!farmer) return; // Stop if the farmer model is not loaded

    farmer.position.set(position.x, position.y - h / 2, position.z); // Move the farmer with the physics controller

    const isMoving = velocity.x * velocity.x + velocity.z * velocity.z > 0.01; // Check if the player is moving
    const animation = isMoving // Choose the correct animation
      ? sceneData.farmerWalkAnimation // Use walking animation when moving
      : sceneData.farmerIdleAnimation; // Use idle animation when standing still

    if (animation && !animation.isPlaying) { // Check if the animation needs to change
      sceneData.farmerIdleAnimation?.stop(); // Stop the idle animation
      sceneData.farmerWalkAnimation?.stop(); // Stop the walking animation
      animation.start(true); // Start the selected animation
    }

    if (isMoving) { // Check if the player is moving
      farmer.rotationQuaternion = Quaternion.RotationYawPitchRoll( // Rotate the farmer towards movement
        Math.atan2(velocity.x, velocity.z), // Calculate the direction of movement
        0, // Keep the farmer upright
        0 // Do not tilt the farmer
      );
    }
  });

  // Update physics each frame
  scene.onAfterPhysicsObservable?.add(() => {
    if (scene.deltaTime === undefined) return;
    let dt = scene.deltaTime / 1000.0;
    if (dt === 0) return;

    let down = new Vector3(0, -1, 0);
    let support = characterController.checkSupport(dt, down);

    let desiredLinearVelocity = getDesiredVelocity(
      dt,
      support,
      characterController.getVelocity()
    );
    characterController.setVelocity(desiredLinearVelocity);
    characterController.integrate(dt, support, characterGravity);
  });

  // Keyboard input handler
  scene.onKeyboardObservable.add((kbInfo) => {
    const key = kbInfo.event.key;

    switch (kbInfo.type) {
      case KeyboardEventTypes.KEYDOWN:
        if (key === "w" || key === "ArrowUp") {
          keyInput.z = 1;
        } else if (key === "s" || key === "ArrowDown") {
          keyInput.z = -1;
        } else if (key === "a" || key === "ArrowLeft") {
          keyInput.x = -1;
        } else if (key === "d" || key === "ArrowRight") {
          keyInput.x = 1;
        } else if (key === " ") {
          wantJump = true;
        }
        break;

      case KeyboardEventTypes.KEYUP:
        if (key === "w" || key === "s" || key === "ArrowUp" || key === "ArrowDown") {
          keyInput.z = 0;
        }
        if (key === "a" || key === "d" || key === "ArrowLeft" || key === "ArrowRight") {
          keyInput.x = 0;
        }
        if (key === " ") {
          wantJump = false;
        }
        break;
    }
  });
}


