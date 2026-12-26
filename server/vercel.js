// Vercel Blob (private store) and Google's public keys.
import {put,get,list,del} from '@vercel/blob';
import {createRemoteJWKSet} from 'jose';
import {createApi} from './pustaka.js';
const store={
  async put(path,body){ await put(path,body,{access:'private',allowOverwrite:true,contentType:'application/octet-stream'}) },
  async get(path){ const r=await get(path,{access:'private'}); return r?.statusCode===200?r.stream:null },
  async list(prefix){ const all=[]; let cursor; do{const r=await list({prefix,cursor,limit:1000}); all.push(...r.blobs); cursor=r.hasMore?r.cursor:null}while(cursor); return all },
  async del(path){ await del(path) } };
export default createApi({store,env:process.env,googleKeys:createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))});
