import * as THREE from './vendor/three/three.module.js?v=0.6.18-20261030';
import {createUiPrison,fitUiCamera,UI_PRESET} from './model/ui-v2/ui-layout.js?v=0.6.18-20261030';

// Visual adapter only. The engine owns state, costs, rewards and action commits.
export class UiModelScene{
  constructor({stage,motion=()=>true,fast=()=>false}){
    this.stage=stage;this.motion=motion;this.fast=fast;this.disposed=false;this.raf=0;this.elapsed=0;this.previous=0;this.statuses=[];
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
    try{
      this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
      this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.06;
      this.renderer.setClearColor(0x100e0a);this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;
      this.renderer.shadowMap.autoUpdate=false;
      this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera();this.asset=createUiPrison({labels:false});this.scene.add(this.asset.root);
      this.asset.lights.key.shadow.mapSize.set(1024,1024);
      this.canvas=this.renderer.domElement;this.canvas.className='scene-3d-canvas';this.canvas.setAttribute('aria-hidden','true');
      this.stage.prepend(this.canvas);this.stage.classList.add('ui-model-ready');
      Object.assign(stage.dataset,{renderer:'ui-model',projection:'orthographic',modelVersion:UI_PRESET.version,modelStatus:'ready'});
      this.wake=()=>{this.previous=0;this.request();};
      this.onLost=event=>{event.preventDefault();this.dispose();this.stage.dataset.modelStatus='context-lost';};
      this.canvas.addEventListener('webglcontextlost',this.onLost);
      document.addEventListener('visibilitychange',this.wake);this.reduced.addEventListener('change',this.wake);
      this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(stage);
      this.visibilityObserver=new MutationObserver(this.wake);
      const screen=stage.closest('.game-screen');if(screen)this.visibilityObserver.observe(screen,{attributes:true,attributeFilter:['hidden','aria-hidden']});
      for(const dialog of document.querySelectorAll('dialog'))this.visibilityObserver.observe(dialog,{attributes:true,attributeFilter:['open']});
      this.resize();
    }catch(error){this.dispose();throw error;}
  }
  get active(){return !this.disposed&&this.motion()&&!this.reduced.matches;}
  get visible(){return !document.hidden&&!this.stage.closest('[hidden]');}
  get animating(){return this.active&&this.visible&&!document.querySelector('dialog[open]');}
  sync(state,{selected=null,pairTarget=null,routeRooms=[]}={}){
    if(this.disposed)return;
    for(const room of state.rooms){
      if(this.statuses[room.id]!==room.status){
        this.asset.setDoor(room.id,room.status==='closed'?0:1,{animate:this.active&&this.statuses[room.id]!==undefined});
        this.statuses[room.id]=room.status;this.renderer.shadowMap.needsUpdate=true;
      }
    }
    this.asset.setSelection({selected,target:pairTarget,candidates:routeRooms});this.request();
  }
  resize(){
    if(this.disposed)return;
    const {width,height}=this.stage.getBoundingClientRect();if(width<=0||height<=0)return;
    if(this.width===width&&this.height===height){this.request();return;}
    this.width=width;this.height=height;
    // Cap GPU allocation independently of the fixed CSS coordinate plane.
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5,1920/width));
    this.renderer.setSize(width,height,false);fitUiCamera(this.camera,width,height);this.renderer.shadowMap.needsUpdate=true;this.request();
  }
  finishTweens(){
    if(this.disposed)return;
    for(const room of this.asset.rooms)this.asset.setDoor(room.id,room.targetOpen);
    this.renderer.shadowMap.needsUpdate=true;this.request();
  }
  request(){if(this.disposed||this.raf||!this.visible)return;this.raf=requestAnimationFrame(time=>this.frame(time));}
  frame(time){
    this.raf=0;if(this.disposed||!this.visible||!this.width)return;
    const delta=this.previous?Math.min(.05,(time-this.previous)/1000):0;this.previous=time;
    if(this.animating){
      this.elapsed+=delta;
      if(this.asset.rooms.some(room=>Math.abs(room.open-room.targetOpen)>.0001))this.renderer.shadowMap.needsUpdate=true;
      this.asset.update(delta*(this.fast()?2:1),this.elapsed);
    }else for(const room of this.asset.rooms)this.asset.setDoor(room.id,room.targetOpen);
    this.renderer.render(this.scene,this.camera);
    if(this.animating)this.request();else this.previous=0;
  }
  dispose(){
    if(this.disposed)return;this.disposed=true;cancelAnimationFrame(this.raf);this.raf=0;
    this.resizeObserver?.disconnect();this.visibilityObserver?.disconnect();
    if(this.wake){document.removeEventListener('visibilitychange',this.wake);this.reduced?.removeEventListener('change',this.wake);}
    this.canvas?.removeEventListener('webglcontextlost',this.onLost);this.asset?.dispose();this.renderer?.dispose();this.canvas?.remove();
    this.stage.classList.remove('ui-model-ready');Object.assign(this.stage.dataset,{renderer:'flat-reference',projection:'none'});
  }
}
