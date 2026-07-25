var express = require('express');
var router = express.Router();
var productHelpers=require('../helpers/connection-helpers')
var path=require('path')

/* GET users listing. */
router.get('/', function(req, res, next) {
  
  productHelpers.getAllProducts().then((products)=>{
    console.log(products)
    res.render('admin/view-products',{admin:true,products});
  })
  
});

router.get('/add-product',(req,res)=>{
  res.render('admin/add-product')
})

router.post('/add-product',(req,res)=>{
  
  productHelpers.addProducts(req.body,(id)=>{
    let image=req.files.image
    image.mv(path.join(__dirname, '../public/product-images/', id + '.jpg'),(err,data)=>{
      if (err){
        console.log(err)
      }else{
        res.render('admin/add-product')
      }
    })
    
  })
  
  
})

router.get('/delete/:id',(req,res)=>{
  let paraId=req.params.id
  productHelpers.deleteProduct(paraId).then(()=>{
    res.redirect('/admin')
  })
})
router.get('/edit/:id',async(req,res)=>{
  let product=await productHelpers.getProductDetails(req.params.id)
  console.log(product)
  res.render('admin/edit-product',{product})
  
})
router.post('/edit-product/:id',(req,res)=>{
  let id=req.params.id
  productHelpers.editProduct(req.params.id,req.body).then(()=>{
    res.redirect('/admin')
  })
  if(req.files.image){
    let image=req.files.image
    image.mv(path.join(__dirname, '../public/product-images/', id + '.jpg'))
  }
})


module.exports = router;
