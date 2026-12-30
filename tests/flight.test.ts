import {it,expect} from 'vitest'
import {ShipState,newInput,step,rocks,route} from '../src/flight/model'
it('suit toutes les balises puis attend la commande à quai',()=>{
 const s=new ShipState(),i=newInput()
 i.keys.add('assist')
 for(let n=0;n<85/step&&!s.dockable;n++)expect(s.tick(i)).toBe('flight')
 expect(s.stage).toBe(route.length-1)
 expect(s.shield).toBe(100)
 expect(s.dockable).toBe(true)
 i.keys.add('dock')
 expect(s.tick(i)).toBe('success')
})
it('conserve la vitesse en dérive et consomme de l’énergie en postcombustion',()=>{
 const s=new ShipState(),i=newInput()
 i.keys.add('boost')
 for(let n=0;n<60;n++)s.tick(i)
 expect(s.energy).toBeLessThan(80)
 const vel=s.vel.clone()
 i.keys.clear(); i.keys.add('drift');i.x=1
 for(let n=0;n<60;n++)s.tick(i)
 expect(s.vel.equals(vel)).toBe(true)
 expect(s.forward.x).toBeGreaterThan(.95)
})
it('repousse le chasseur à l’impact et transfère les dégâts excédentaires à la coque',()=>{
 const s=new ShipState(),r=rocks[0]
 s.shield=1;s.pos.copyFrom(r.pos);s.pos.z-=r.radius+4.1;s.vel.z=120
 s.tick(newInput())
 expect(s.vel.z).toBeLessThan(0)
 expect(s.shield).toBe(0)
 expect(s.hull).toBeLessThan(100)
})
