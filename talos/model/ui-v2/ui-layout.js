import * as THREE from '../../vendor/three/three.module.js?v=0.6.18-20261030';
import {createTalosPrison} from './prison.js?v=0.6.18-20261030';

// Frozen from 塔罗斯玩法 (2), roundtable-flat-v1. No runtime link to gameplay.
const xs=[.22865168539325842,.32078651685393256,.41235955056179774,.503370786516854,.5949438202247191,.6865168539325842];
const ys=[.07186858316221766,.2053388090349076,.34188911704312114,.47433264887063653];
const cells=[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[5,1],[5,2],[5,3],[4,3],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1]];
export const ROOM_ROIS=Object.freeze(cells.map(([col,row],id)=>Object.freeze({id,col,row,x:xs[col],y:ys[row],width:.0848314606741573,height:.11909650924024641})));
export const UI_PRESET=Object.freeze({version:'ui-match-20261015-v2',wallHeight:.75,elevation:75,viewWidth:32.76073619631902,centerY:.3326488706365503,rootDepthScale:.8,roomScale:[.865,1,.73],targetHeight:.6});

/** Same named editable geometry; only transforms and camera are calibrated. */
export function applyUiLayout(asset){
  asset.root.scale.set(1,1,UI_PRESET.rootDepthScale);
  const viewHeight=UI_PRESET.viewWidth*9/16, sin=Math.sin(THREE.MathUtils.degToRad(UI_PRESET.elevation));
  for(const roi of ROOM_ROIS){
    const c=asset.rooms[roi.id];
    c.root.position.set((roi.x+roi.width/2-.5)*UI_PRESET.viewWidth,0,(roi.y+roi.height/2-UI_PRESET.centerY)*viewHeight/sin/UI_PRESET.rootDepthScale);
    c.root.scale.fromArray(UI_PRESET.roomScale);
    c.lock.rotation.x=-Math.PI*5/12;
    c.lock.scale.setScalar(1.6);
    // Labels stay editable but live outside the reduced room silhouette.
    c.labelAnchor.position.set(roi.col===0&&roi.row>0&&roi.row<3?-1.94:roi.col===5&&roi.row>0&&roi.row<3?1.94:0,.6,roi.row===0?-2.05:roi.row===3?2.08:0);
  }
  asset.root.userData.layoutVersion=UI_PRESET.version;
  asset.root.updateMatrixWorld(true);
  return asset;
}
export function createUiPrison(options={}){
  const asset=createTalosPrison({wallHeight:UI_PRESET.wallHeight,...options});
  // The shallower camera sees more horizontal stone. Keep it black slate rather
  // than exposing the pale foundation; these are editable material values.
  asset.materials.stone.color.multiplyScalar(.43);
  asset.materials.stoneDark.color.multiplyScalar(.6);
  asset.materials.slab.color.multiplyScalar(.7);
  asset.materials.warmStone.color.multiplyScalar(.58);
  asset.materials.brass.color.set(0xf5dfac);asset.materials.brass.metalness=.35;
  asset.lights.key.intensity=2.5;asset.lights.hemi.intensity=1.4;
  return applyUiLayout(asset);
}

/** Fixed-stage orthographic view: exact parallel rows, no perspective taper.
 *  Caller must letterbox the gameplay preview to 16:9. Editor can use any ratio.
 *  Returns OrbitControls target; no controls or rendering loop are created here.
 */
export function fitUiCamera(camera,width,height,{boardCentered=false,elevation=UI_PRESET.elevation}={}){
  if(!camera?.isOrthographicCamera)throw new TypeError('UI layout requires OrthographicCamera');
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Number.isFinite(elevation)||elevation<45||elevation>90)throw new RangeError('Invalid viewport or elevation');
  const aspect=width/height;
  const viewWidth=boardCentered?Math.max(25,18*aspect):UI_PRESET.viewWidth;
  const viewHeight=viewWidth/aspect, centerY=boardCentered?.5:UI_PRESET.centerY;
  Object.assign(camera,{left:-viewWidth/2,right:viewWidth/2,top:viewHeight*centerY,bottom:-viewHeight*(1-centerY),near:.1,far:150,zoom:1});
  const target=new THREE.Vector3(0,UI_PRESET.targetHeight,0),radians=THREE.MathUtils.degToRad(elevation);
  camera.position.copy(target).add(new THREE.Vector3(0,40*Math.sin(radians),40*Math.cos(radians)));
  camera.up.set(0,1,0);if(elevation===90)camera.up.set(0,0,-1);
  camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return target;
}
