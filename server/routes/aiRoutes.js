const router=require('express').Router();
const {authenticate,requireRole}=require('../middleware/authMiddleware');
const {asyncHandler}=require('../middleware/errorMiddleware');
const {validate,generate,createQuota}=require('../services/aiStudy');
const acquire=createQuota();
router.use(authenticate,requireRole('Student'));
router.get('/status',(_req,res)=>res.json({enabled:Boolean(process.env.OPENAI_API_KEY)}));
router.post('/study',asyncHandler(async(req,res)=>{validate(req.body);const release=acquire(req.user.userId);try{res.json(await generate(req.body));}finally{release();}}));
module.exports=router;
