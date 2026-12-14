export const CHARACTER_ASSETS = {
  pathfinder: "/models/characters/Universal%20Base%20Characters%5BStandard%5D/Base%20Characters/Godot%20-%20UE/Superhero_Male_FullBody.gltf",
  explorer: "/models/characters/Universal%20Base%20Characters%5BStandard%5D/Base%20Characters/Godot%20-%20UE/Superhero_Female_FullBody.gltf",
  animations: "/models/animations/Universal%20Animation%20Library%202%5BStandard%5D/Unreal-Godot/UAL2_Standard.glb",
} as const;

/** Selected downloaded landmarks only. The remaining downloaded GLBs stay out of the initial scene. */
export const DOWNLOADED_ASSETS = {
  bridge: "/models/downloaded/bridge.glb",
  villageHouse: "/models/downloaded/fishing_village_house.glb",
  mountainRange: "/models/downloaded/mountain_range_01.glb",
  waterfallRiver: "/models/downloaded/waterfall_mountain_river.glb",
} as const;

/** Placement scales calibrated against the 1.8 m normalized Explorer model. */
export const DOWNLOADED_ASSET_SCALES = {
  bridge: 0.2,
  villageHouse: 0.22,
  mountainRange: 38,
  waterfallRiver: 0.42,
} as const;

/** The available pine asset is retained for the main trail forest. */
export const PINE_TREE_ASSET = "/models/environment/Stylized%20Nature%20MegaKit%5BStandard%5D/glTF/Pine_1.gltf";

export const ENVIRONMENT_ASSETS = {
  trees: [
    "/models/environment/Stylized%20Nature%20MegaKit%5BStandard%5D/glTF/CommonTree_1.gltf",
    "/models/environment/Stylized%20Nature%20MegaKit%5BStandard%5D/glTF/CommonTree_2.gltf",
    "/models/environment/Stylized%20Nature%20MegaKit%5BStandard%5D/glTF/Pine_1.gltf",
    "/models/environment/Stylized%20Nature%20MegaKit%5BStandard%5D/glTF/TwistedTree_1.gltf",
  ],
  rocks: [
    "/models/environment/Stylized%20Nature%20MegaKit%5BStandard%5D/glTF/Rock_Medium_1.gltf",
    "/models/environment/Stylized%20Nature%20MegaKit%5BStandard%5D/glTF/Rock_Medium_2.gltf",
    "/models/environment/Stylized%20Nature%20MegaKit%5BStandard%5D/glTF/RockPath_Round_Wide.gltf",
  ],
} as const;
