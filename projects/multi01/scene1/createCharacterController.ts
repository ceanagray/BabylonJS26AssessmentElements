
import "@babylonjs/loaders/glTF/2.0";

import {
  Vector3,
  MeshBuilder,
  PhysicsCharacterController,
  Quaternion,
  CharacterSupportedState,
  KeyboardEventTypes,
  StandardMaterial,
  Color3,
  FollowCamera,
} from "@babylonjs/core";

import type { SceneData } from "../interfaces";

export function createCharacterController(sceneData: SceneData) {
  const scene = sceneData.scene;

  const collectibleData = sceneData as any;
  let crystalsCollected = 0;
  const totalCrystals = 6;

  // Character state machine
  let characterState = "ON_GROUND";

  const inAirSpeed = 8;
  const onGroundSpeed = 10;
  const jumpHeight = 1.5;
  const characterGravity = new Vector3(0, -18, 0);

  // Speed settings
  let playerSpeed = onGroundSpeed;
  const minSpeed = 2;
  const maxSpeed = 20;
  const speedStep = 1;

  // Input tracking
  let keyInput = new Vector3(0, 0, 0);
  let wantJump = false;

  // Character orientation
  let characterOrientation = Quaternion.Identity();
  let forwardLocalSpace = new Vector3(0, 0, 1);

  // Create visual capsule mesh
  const h = 1.8;
  const r = 0.6;

  const displayCapsule = MeshBuilder.CreateCapsule(
    "CharacterDisplay",
    { height: h, radius: r },
    scene
  );

  displayCapsule.position = new Vector3(0, h / 2, 0);

  const capsuleMat = new StandardMaterial("capsuleMat", scene);
  capsuleMat.diffuseColor = new Color3(0.8, 0.2, 0.2);
  capsuleMat.emissiveColor = new Color3(0.3, 0.1, 0.1);

  displayCapsule.material = capsuleMat;
  displayCapsule.isVisible = false;

  // Create physics character controller
  const characterController = new PhysicsCharacterController(
    displayCapsule.position.clone(),
    { capsuleHeight: h, capsuleRadius: r },
    scene
  );

  // Keep camera attached to the invisible character capsule
  if (sceneData.camera instanceof FollowCamera) {
    sceneData.camera.lockedTarget = displayCapsule;
  }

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
    if (
      characterState === "ON_GROUND" &&
      supportInfo.supportedState !== CharacterSupportedState.SUPPORTED
    ) {
      characterState = "IN_AIR";
    } else if (
      characterState === "IN_AIR" &&
      supportInfo.supportedState === CharacterSupportedState.SUPPORTED
    ) {
      characterState = "ON_GROUND";
    }

    if (characterState === "ON_GROUND" && wantJump) {
      characterState = "START_JUMP";
    } else if (characterState === "START_JUMP") {
      characterState = "IN_AIR";
    }

    const upWorld = characterGravity.normalizeToNew().scaleInPlace(-1);
    const forwardWorld =
      forwardLocalSpace.applyRotationQuaternion(characterOrientation);

    if (characterState === "IN_AIR") {
      const desiredVelocity = keyInput
        .scale(inAirSpeed * (playerSpeed / onGroundSpeed))
        .applyRotationQuaternion(characterOrientation);

      const outputVelocity = characterController.calculateMovement(
        deltaTime,
        forwardWorld,
        upWorld,
        currentVelocity,
        Vector3.ZeroReadOnly,
        desiredVelocity,
        upWorld
      );

      outputVelocity.addInPlace(upWorld.scale(-outputVelocity.dot(upWorld)));
      outputVelocity.addInPlace(upWorld.scale(currentVelocity.dot(upWorld)));
      outputVelocity.addInPlace(characterGravity.scale(deltaTime));

      return outputVelocity;
    } else if (characterState === "ON_GROUND") {
      const desiredVelocity = keyInput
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

      outputVelocity.subtractInPlace(supportInfo.averageSurfaceVelocity);

      const inv1k = 1e-3;

      if (outputVelocity.dot(upWorld) > inv1k) {
        const velLen = outputVelocity.length();
        outputVelocity.normalizeFromLength(velLen);

        const horizLen =
          velLen / supportInfo.averageSurfaceNormal.dot(upWorld);

        const c = supportInfo.averageSurfaceNormal.cross(outputVelocity);
        outputVelocity = c.cross(upWorld);
        outputVelocity.scaleInPlace(horizLen);
      }

      outputVelocity.addInPlace(supportInfo.averageSurfaceVelocity);

      return outputVelocity;
    } else if (characterState === "START_JUMP") {
      const u = Math.sqrt(2 * characterGravity.length() * jumpHeight);
      const curRelVel = currentVelocity.dot(upWorld);

      return currentVelocity.add(upWorld.scale(u - curRelVel));
    }

    return Vector3.Zero();
  };

  // Sync visual mesh with physics controller every frame
  scene.onBeforeRenderObservable.add(() => {
    const position = characterController.getPosition();

    displayCapsule.position.copyFrom(position);

    const velocity = characterController.getVelocity();

    const farmer = sceneData.farmer;
    if (!farmer) return;

    farmer.position.set(position.x, position.y - h / 2, position.z);

    // Collect crystals
    const crystals = collectibleData.crystalCollectibles || [];

    crystals.forEach((crystal: any) => {
      if (!crystal.isEnabled()) return;

      const distance = Vector3.Distance(position, crystal.position);

      if (distance < 2.2) {
        crystal.setEnabled(false);
        crystalsCollected++;

        const countText = collectibleData.crystalCountText;

        if (countText) {
          countText.text =
            `◇  CRYSTALS  ${crystalsCollected} / ${totalCrystals}`;
        }
      }
    });

    // Farmer animations
    const isMoving =
      velocity.x * velocity.x + velocity.z * velocity.z > 0.01;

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

    const dt = scene.deltaTime / 1000;
    if (dt === 0) return;

    const down = new Vector3(0, -1, 0);
    const support = characterController.checkSupport(dt, down);

    const desiredLinearVelocity = getDesiredVelocity(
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
        if (
          key === "w" ||
          key === "s" ||
          key === "ArrowUp" ||
          key === "ArrowDown"
        ) {
          keyInput.z = 0;
        }

        if (
          key === "a" ||
          key === "d" ||
          key === "ArrowLeft" ||
          key === "ArrowRight"
        ) {
          keyInput.x = 0;
        }

        if (key === " ") {
          wantJump = false;
        }
        break;
    }
  });
}


