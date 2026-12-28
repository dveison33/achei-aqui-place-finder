type Point={latitude:number;longitude:number};

/** Distância em linha reta (haversine), em quilômetros. */
export function distanceKm(a:Point,b:Point):number{
  const rad=(d:number)=>d*Math.PI/180;
  const h=Math.sin(rad(b.latitude-a.latitude)/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(rad(b.longitude-a.longitude)/2)**2;
  return 12742*Math.asin(Math.sqrt(h));
}
export const formatDistance=(km:number)=>km<1?`${Math.round(km*100)*10} m`:`${km.toFixed(1).replace('.',',')} km`;
