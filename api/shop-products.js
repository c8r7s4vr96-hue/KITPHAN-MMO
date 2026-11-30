'use strict';
const {products,getCatalogDiagnostics,jsonError,firebase}=require('../lib/shop-common');
const {pricedProducts,publicProduct}=require('../lib/shop-pricing');
const {access}=require('../lib/shop-access');

async function handleLocketResolve(req,res){
 res.setHeader('Cache-Control','private, no-store');
 if(req.method!=='POST')return res.status(405).json({ok:false,error:'Method not allowed'});
 try{
   const {identity,checkOrigin}=require('../lib/secure-accounts');
   checkOrigin(req);
   await identity(req);
   const identifier=String(req.body?.identifier||req.body?.username||'').trim();
   if(!identifier||identifier.length>100||/[\x00-\x1f<>]/.test(identifier))
     return res.status(422).json({ok:false,error:'Vui lòng nhập username hoặc link Locket hợp lệ.'});
   const {resolveLocketUsername,checkLocketUid}=require('../lib/locket-provider');
   const resolved=await resolveLocketUsername(identifier);
   let checkRaw=null;
   try{ checkRaw=await checkLocketUid(resolved?.username||identifier); }catch{}
   const check=checkRaw?{
     active:Boolean(checkRaw.active),
     expiresAt:checkRaw.expiresAt||null,
     package:checkRaw.package||null,
     tier:checkRaw.tier??checkRaw.package??null
   }:null;
   return res.status(200).json({ok:true,data:{
     uid:resolved?.uid??null,
     username:resolved?.username||identifier,
     avatarUrl:resolved?.avatarUrl||'',
     check
   }});
 }catch(e){
   if(e?.message==='Missing LOCKET_SECRET_KEY'){
     console.warn('[Locket resolve] Missing LOCKET_SECRET_KEY');
     return res.status(503).json({ok:false,error:'Hệ thống Locket chưa cấu hình khóa kết nối (LOCKET_SECRET_KEY).'});
   }
   if(!(Number.isInteger(e?.status)&&e.status>=400&&e.status<500)){
     console.warn('[Locket resolve] upstream error:',e?.message||'unknown');
     return res.status(502).json({ok:false,error:'Nhà cung cấp Locket tạm thời không phản hồi. Vui lòng thử lại sau.'});
   }
   return jsonError(res,e);
 }
}

module.exports=async(req,res)=>{
 if(req.query?.action==='locket_catalog')return require('../lib/locket-catalog')(req,res);
 if(req.query?.action==='locket_resolve')return handleLocketResolve(req,res);
 if(req.query?.action==='pricing_admin')return require('../lib/shop-admin-prices-handler')(req,res);
 if(req.method!=='GET')return res.status(405).json({ok:false,error:'Method not allowed'});
 res.setHeader('Cache-Control','private, no-store'); // checkoutEnabled is account-scoped
 try{
   const rows=await pricedProducts(firebase().database(),await products(false));
   let checkoutEnabled=false;
   let checkoutReason='PURCHASES_NOT_READY';
   let checkoutMode='legacy';
   const {identity}=require('../lib/secure-accounts');
   const db=firebase().database();
   let uid=null;
   if(String(req.headers?.authorization||'').startsWith('Bearer ')) {
     try { const ctx=await identity(req); uid=ctx.uid; }
     catch(e) { checkoutReason=e?.status===409?'ACCOUNT_SETUP_REQUIRED':e?.status===401?'SIGN_IN_REQUIRED':'ACCOUNT_VERIFICATION_REQUIRED'; }
   }
   const gate=await access(db,uid);
   checkoutMode=gate.mode;
   if(uid) {checkoutEnabled=gate.enabled; checkoutReason=gate.reason;}
   else if(checkoutReason==='PURCHASES_NOT_READY') checkoutReason=gate.mode==='pilot'?'PILOT_ONLY':
     gate.mode==='public'?'SIGN_IN_REQUIRED':gate.reason;
   return res.status(200).json({ok:true,products:rows.map(publicProduct),checkoutEnabled,checkoutReason,checkoutMode,verifiedWalletOnly:true,
     checkedAt:new Date().toISOString(),...(req.query?.debug==='1'?{diagnostics:getCatalogDiagnostics()}: {})});
 }catch(e){res.setHeader('Cache-Control','no-store');return jsonError(res,e)}
};
