import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
const key = new TextEncoder().encode(process.env.AUTH_SECRET || 'development-secret-change-this-before-deploying');
export async function createSession(user: {id:number|string; nama:string; username:string}) {
 const token = await new SignJWT({ uid: String(user.id), nama: user.nama, username: user.username }).setProtectedHeader({alg:'HS256'}).setIssuedAt().setExpirationTime('7d').sign(key);
 (await cookies()).set('finmate_session', token, {httpOnly:true, secure:process.env.NODE_ENV==='production', sameSite:'lax', path:'/', maxAge:60*60*24*7});
}
export async function getSession() {
 const token=(await cookies()).get('finmate_session')?.value; if(!token) return null;
 try { const {payload}=await jwtVerify(token,key); return {uid:String(payload.uid),nama:String(payload.nama),username:String(payload.username)}; } catch { return null; }
}
export async function destroySession(){ (await cookies()).delete('finmate_session'); }
