// Manual measurement in the roundtable gameplay viewport, excluding stream frame.
// Coordinates describe room ROIs, not a claim of production-game compatibility.
export const FLAT_LAYOUT={
  version:'roundtable-flat-v1',referenceSize:[1920,1080],viewport:[70,50,1780,974],
  rooms:[
    [477,120,151,116],[641,120,151,116],[804,120,151,116],
    [966,120,151,116],[1129,120,151,116],[1292,120,151,116],
    [1292,250,151,116],[1292,383,151,116],
    [1292,512,151,116],[1129,512,151,116],[966,512,151,116],
    [804,512,151,116],[641,512,151,116],[477,512,151,116],
    [477,383,151,116],[477,250,151,116],
  ],
};
export function normalizedRooms(){
  const [x,y,w,h]=FLAT_LAYOUT.viewport;
  return FLAT_LAYOUT.rooms.map(([rx,ry,rw,rh],id)=>({id,x:(rx-x)/w,y:(ry-y)/h,width:rw/w,height:rh/h}));
}
export class FlatPrisonScene{
  constructor({options,canAttach=()=>true,load=()=>import('./ui-model-scene.js?v=0.6.18-20261030')}){
    this.options=options;this.stage=options.stage;this.board=options.board;this.canAttach=canAttach;this.load=load;this.disposed=false;
    this.stage.classList.add('flat-reference');Object.assign(this.stage.dataset,{renderer:'flat-reference',projection:'none',layoutVersion:FLAT_LAYOUT.version});
  }
  get ready(){return !!this.model&&!this.model.disposed;}
  get active(){return this.model?.active??false;}
  start(){
    this.resize();
    return this.loading??=this.load().then(module=>{if(!this.disposed){this.loaded=module;this.attach();}return this.ready;}).catch(()=>{this.stage.dataset.modelStatus='unavailable';return false;});
  }
  attach(){
    if(this.disposed||this.model||!this.loaded||!this.canAttach())return;
    try{
      const candidate=new this.loaded.UiModelScene(this.options);
      this.model=candidate;this.loaded=null;
      if(this.latest)this.model.sync(...this.latest);
      this.model.resize();
    }catch{this.model?.dispose();this.model=null;this.loaded=null;this.stage.dataset.modelStatus='unavailable';}
  }
  sync(state,selection={}){this.latest=[state,selection];this.attach();this.resize();this.model?.sync(state,selection);}
  resize(){for(const r of normalizedRooms()){const node=this.board.querySelector(`[data-room="${r.id}"]`);if(node){Object.assign(node.style,{left:`${r.x*100}%`,top:`${r.y*100}%`,width:`${r.width*100}%`,height:`${r.height*100}%`});node.dataset.layoutVersion=FLAT_LAYOUT.version;}}this.model?.resize();}
  request(){this.model?.request();}
  finishTweens(){this.model?.finishTweens();}
  effectBefore(action,state){return this.options.effects?.before(action,state)??Promise.resolve();}
  effectAfter(before,after,action){return this.options.effects?.after(before,after,action)??Promise.resolve();}
  dispose(){if(this.disposed)return;this.disposed=true;this.model?.dispose();this.model=null;this.loaded=null;}
}
