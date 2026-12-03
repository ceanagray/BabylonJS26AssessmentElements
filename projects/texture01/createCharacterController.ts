
import "@babylonjs/loaders/glTF/2.0";
import * as GUI from "@babylonjs/gui";

import {
  Scene,
  Vector3,
  MeshBuilder,
  PhysicsCharacterController,
  Quaternion,
  CharacterSupportedState,
  KeyboardEventTypes,
  StandardMaterial,
  Color3,
} from "@babylonjs/core";
import type { SceneData } from "./interfaces";

export function createCharacterController(sceneData: SceneData) {
  const scene = sceneData.scene;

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
  titleText.color = "white"; // Set the title text colour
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
  actualSpeedText.color = "white"; // Set the actual speed text colour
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
  minusButton.background = "#a83232"; // Set the background colour of the minus button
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


  // Input tracking
  let keyInput = new Vector3(0, 0, 0);
  let wantJump = false;

  // Character orientation
  let characterOrientation = Quaternion.Identity();
  let forwardLocalSpace = new Vector3(0, 0, 1);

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
      let desiredVelocity = keyInput
        .scale(inAirSpeed * (playerSpeed / onGroundSpeed))
        .applyRotationQuaternion(characterOrientation);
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
      let desiredVelocity = keyInput
        .scale(playerSpeed)
        .applyRotationQuaternion(characterOrientation);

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
    const position = characterController.getPosition();
    displayCapsule.position.copyFrom(position);

    const velocity = characterController.getVelocity();

    const actualSpeed = Math.sqrt(
      velocity.x * velocity.x + velocity.z * velocity.z
    );
    actualSpeedText.text = "Current speed: " + actualSpeed.toFixed(1);

    const farmer = sceneData.farmer;
    if (!farmer) return;

    farmer.position.set(position.x, position.y - h / 2, position.z);

    const isMoving = velocity.x * velocity.x + velocity.z * velocity.z > 0.01;
    const animation = isMoving
      ? sceneData.farmerWalkAnimation
      : sceneData.farmerIdleAnimation;

    if (animation && !animation.isPlaying) {
      sceneData.farmerIdleAnimation?.stop();
      sceneData.farmerWalkAnimation?.stop();
      animation.start(true);
    }

    if (isMoving) {
      farmer.rotationQuaternion = Quaternion.RotationYawPitchRoll(
        Math.atan2(velocity.x, velocity.z),
        0,
        0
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
