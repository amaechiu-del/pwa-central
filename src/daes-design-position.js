export function positionLayer(layer,x,y,grid=1){
 if(![layer?.width,layer?.height,x,y,grid].every(Number.isFinite)||grid<1||grid>100||layer.width<1||layer.width>1000||layer.height<1||layer.height>1000)throw Error("Invalid position");
 return {x:Math.max(0,Math.min(1000-layer.width,Math.round(x/grid)*grid)),y:Math.max(0,Math.min(1000-layer.height,Math.round(y/grid)*grid))};
}
