export const STATUS_TTL=60000;
const known=new Set(['idle','working','waiting','error']);
export const retryDelay=n=>n<=0?5000:Math.min(30000,2000*2**Math.min(n-1,4));
export class StatusCache{
 constructor(ttl=STATUS_TTL){this.ttl=ttl;this.rows=new Map();}
 accept(bots,now,showTasks=false){
  const next=new Map();
  for(const b of bots){
   if(!b||typeof b.key!=='string')continue;
   const previous=this.rows.get(b.key);
   const {taskTitle,...identity}=b;
   if(known.has(b.status)){
    next.set(b.key,{bot:{...identity,...(showTasks&&taskTitle?{taskTitle}:{})},at:now,confirmed:true});
   }else if(previous&&known.has(previous.bot.status)&&now-previous.at<this.ttl){
    // A failed status read is not a new task or completion. Retain only the last verified state.
    next.set(b.key,{bot:{...identity,status:previous.bot.status,...(showTasks&&previous.bot.taskTitle?{taskTitle:previous.bot.taskTitle}:{})},at:previous.at,confirmed:false});
   }else next.set(b.key,{bot:{...identity,status:'unknown'},at:null,confirmed:false});
  }
  this.rows=next;
 }
 fail(){for(const row of this.rows.values())row.confirmed=false;}
 hideTitles(){for(const row of this.rows.values())delete row.bot.taskTitle;}
 clear(){this.rows.clear();}
 view(now){
  return [...this.rows.values()].map(({bot,at,confirmed})=>{
   if(at===null||now-at>=this.ttl){const {taskTitle,...safe}=bot;return {...safe,status:'unknown',stale:false};}
   return {...bot,stale:!confirmed||now-at>=10000};
  });
 }
}
