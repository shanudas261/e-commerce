var express = require('express');
var router = express.Router();
var productHelpers=require('../helpers/connection-helpers')
var userHelpers=require('../helpers/user-helper');
const session = require('express-session');

const loginCheck=(req,res,next)=>{
  if (req.session.user.loggedIn){
    next()
  }else{
    res.redirect('/login')
  }
}

/* GET home page. */
router.get('/', async function(req, res, next) {
  let cartCount=null

  let search=req.query.search || ''
  console.log(search)
  if(req.session.user){
    cartCount=await userHelpers.getCartCount(req.session.user._id)
  }
  
  productHelpers.getAllProducts(search).then((products)=>{
      let user=req.session.user
      res.render('user/view-products',{admin:false,products,user,cartCount,searching:true});
    })
  
});

router.get('/login',(req,res)=>{
  res.set('Cache-Control', 'no-store');
  if (req.session.user){
    res.redirect('/')
  }else{
    res.render('user/login',{'loginErr':req.session.userloginErr})
    req.session.userloginErr=false
  }
  
  
})

router.get('/signup',(req,res)=>{
  res.render('user/signup')
})

router.post('/signup',(req,res)=>{
  userHelpers.getSignup(req.body).then((data)=>{
  
    req.session.user=req.body
    req.session.user.loggedIn=true
    res.redirect('/')
  })
})

router.post('/login',(req,res)=>{
  userHelpers.doLogin(req.body).then((resposne)=>{
    if (resposne.status){
      req.session.user=resposne.user
      req.session.user.loggedIn=true
      
      res.redirect('/')
    }else{
      req.session.loginErr=true
      res.redirect('/login')
    }
  })
})

router.get('/logout',(req,res)=>{
  req.session.user=null
  req.session.user.loggedIn=false
  res.redirect('/')
})

router.get('/cart',loginCheck,async(req,res)=>{
  let total=await userHelpers.getTotalPrice(req.session.user._id)

  userHelpers.getCartProducts(req.session.user._id).then((products)=>{
    
    res.render('user/user-cart',{products,user:req.session.user,total:total})
  })
})
router.get('/add-to-cart/:id',loginCheck,async(req,res)=>{
  
  userHelpers.addToCart(req.params.id,req.session.user._id).then(()=>{
    res.json({status:true})
  })
})

router.post('/change-product-quantity',(req,res)=>{
  
  userHelpers.changeProductQuantity(req.body).then(async(response)=>{
    response.total=await userHelpers.getTotalPrice(req.body.user)
    console.log(response)
    res.json(response)
  })
})

router.post('/remove-cart-product',(req,res)=>{
  
  userHelpers.removeCartProduct(req.body.productId,req.session.user._id).then(()=>{
    res.json({status1:true})
  })
})

router.get('/place-order',loginCheck,async(req,res)=>{  
  let total= await userHelpers.getTotalPrice(req.session.user._id)

  res.render('user/adress',{total:total,user:req.session.user})
})

router.post('/place-order',async(req,res,)=>{
  let totalPrice=await userHelpers.getTotalPrice(req.session.user._id)
  let products=await userHelpers.getProductsList(req.session.user._id)

  userHelpers.placeOrder(req.body,products,totalPrice).then((orderId)=>{
    if(req.body.paymentMethod=='COD'){
      res.json({codSuccess:true})
    }else{
      userHelpers.createRazorpayOrder(orderId,totalPrice).then((result)=>{
       
        res.json(result)
      })
    }
    
  })
})

router.get('/order-placed',loginCheck,(req,res)=>{
  res.render('user/orderPlaced',{user:req.session.user})
})

router.get('/order-history',loginCheck,async(req,res)=>{
  let orders=await userHelpers.getAllOrders(req.session.user._id)
  
  res.render('user/order-history',{user:req.session.user,orders:orders })
})

router.post('/verify-payment',(req,res)=>{
  userHelpers.verifyPayment(req.body).then(()=>{
    userHelpers.changeOrderStatus(req.body['order[receipt]']).then(()=>{
      console.log('payment status has been changed')
      res.json({status:true})
    })
  }).catch((err)=>{
    res.json({status:false})
  })
})




module.exports = router;