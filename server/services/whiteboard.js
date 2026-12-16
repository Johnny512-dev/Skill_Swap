const colors=['#172144','#4f46e5','#059669','#dc2626'];
function validBoardMessage(payload){if(!payload||typeof payload!=='object')return false;if(payload.action==='clear')return true;return payload.action==='stroke'&&colors.includes(payload.color)&&Array.isArray(payload.points)&&payload.points.length>=2&&payload.points.length<=200&&payload.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1000));}
module.exports={validBoardMessage};
