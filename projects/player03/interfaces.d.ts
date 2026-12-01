
import {
  Scene,
  Mesh,
  HemisphericLight,
  Camera,
  PhysicsAggregate,
  TransformNode,
  AnimationGroup,
} from "@babylonjs/core";

export interface SceneData {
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
