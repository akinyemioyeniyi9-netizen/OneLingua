import {Pool,type PoolClient} from "pg";
import {score,type Learner,type AttemptInput} from "../../../packages/domain/src/index.ts";
let pool:Pool|undefined;
function getPool():Pool {
  if(!process.env.DATABASE_URL) throw new Error("Local fixture database is not configured");
  const url=new URL(process.env.DATABASE_URL);
  if(url.hostname!=="127.0.0.1" || url.username!=="fixture_app" || url.pathname!=="/onelingua") throw new Error("Only the local fixture database is permitted in B1");
  return pool??=new Pool({connectionString:process.env.DATABASE_URL,max:4,connectionTimeoutMillis:3000,statement_timeout:3000});
}
export async function withLearner<T>(learner:Learner,fn:(client:PoolClient)=>Promise<T>):Promise<T>{
  const client=await getPool().connect();
  try{
    await client.query("BEGIN");
    await client.query("SELECT set_config('onelingua.learner_id',$1,true)",[learner]);
    const result=await fn(client);
    await client.query("COMMIT");return result;
  }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}
  finally{client.release();}
}
export type StoredAttempt={id:string;version:string;answer:string;correct:boolean;created_at:string};
export async function listAttempts(learner:Learner):Promise<StoredAttempt[]>{
  return withLearner(learner,async client=>{
    const r=await client.query("SELECT id,version,answer,correct,created_at FROM fixture.attempts WHERE learner=$1 ORDER BY created_at DESC,id LIMIT 100",[learner]);
    return r.rows;
  });
}
export async function saveAttempt(learner:Learner,input:AttemptInput):Promise<"saved"|"duplicate"|"conflict">{
  return withLearner(learner,async client=>{
    const inserted=await client.query("INSERT INTO fixture.attempts(learner,id,version,answer,correct) VALUES($1,$2,$3,$4,$5) ON CONFLICT (learner,id) DO NOTHING RETURNING id",[learner,input.id,input.version,input.answer,score(input.answer)]);
    if(inserted.rowCount===1)return "saved";
    const existing=await client.query("SELECT version,answer FROM fixture.attempts WHERE learner=$1 AND id=$2",[learner,input.id]);
    return existing.rows[0]?.version===input.version&&existing.rows[0]?.answer===input.answer?"duplicate":"conflict";
  });
}
export async function closeDatabase(){if(pool){await pool.end();pool=undefined;}}
