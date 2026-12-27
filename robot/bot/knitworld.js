// createKnitWorld({THREE, renderer, phone, palette:'white'|'lime'}) -> robot, prop(kind), ball(), rope(), mini(): one kind of yarn for everything.
import {makeTextures} from './yarn-tex.js';
import {makeKit} from './figure.js';
import {makeRobot} from './robot.js';
import {makeProp,KINDS,TOWER} from './props.js';
import {makeRope,makeBall} from './rope.js';
import {makeMini} from './mini.js';
export async function createKnitWorld({THREE,renderer,phone=false,palette='white'}){
 const kit=makeKit(THREE,makeTextures(THREE,phone),phone,palette),robot=makeRobot(kit);
 return{robot,kit,phone,kinds:KINDS,tower:TOWER,prop:(kind,o)=>makeProp(kit,kind,o),ball:o=>makeBall(kit,o),rope:o=>makeRope(kit,o),mini:o=>makeMini(kit,o),
  // recolours the robot while he runs; made things keep their colours
  palette(n){kit.setPalette(n)}};
}
