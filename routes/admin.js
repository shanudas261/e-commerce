var express = require("express");
var router = express.Router();
var productHelpers = require("../helpers/connection-helpers");
var path = require("path");

const verifyAdminLogin=(req,res,next)=>{
  if (req.session.admin){
    next()
  }else{
    res.redirect('/admin/admin-login')
  }
}

const admindetails = {
  email: "admin@gmail.com",
  password: "12345",
};
/* GET users listing. */
router.get("/",verifyAdminLogin, function (req, res, next) {
  productHelpers.getAllProducts().then((products) => {
    res.render("admin/view-products", { products ,admin:true});
  });
});
router.get('/admin-login',(req,res)=>{
  res.render('admin/admin-loginpage',{admin:true})
})
router.post("/admin-login", (req, res) => {
  if (
    req.body.email == admindetails.email &&
    req.body.password == admindetails.password
  ) {
    req.session.admin = true;
  } else {
    console.log("admin details are wrong");
  }
  res.redirect("/admin");
});

router.get('/logout',(req,res)=>{
  req.session.admin=false
  res.redirect('/admin')
})

router.get("/add-product",verifyAdminLogin, (req, res) => {
  res.render("admin/add-product",{admin:true });
});

router.post("/add-product",verifyAdminLogin, (req, res) => {
  productHelpers.addProducts(req.body, (id) => {
    let image = req.files.image;
    image.mv(
      path.join(__dirname, "../public/product-images/", id + ".jpg"),
      (err, data) => {
        if (err) {
          console.log(err);
        } else {
          res.render("admin/add-product",{admin:true});
        }
      },
    );
  });
});

router.get("/delete/:id", verifyAdminLogin,(req, res) => {
  let paraId = req.params.id;
  productHelpers.deleteProduct(paraId).then(() => {
    res.redirect("/admin");
  });
});
router.get("/edit/:id",verifyAdminLogin, async (req, res) => {
  let product = await productHelpers.getProductDetails(req.params.id);
  console.log(product);
  res.render("admin/edit-product", { product,admin:true });
});
router.post("/edit-product/:id",verifyAdminLogin, (req, res) => {
  let id = req.params.id;
  productHelpers.editProduct(req.params.id, req.body).then(() => {
    res.redirect("/admin");
  });
  if (req.files.image) {
    let image = req.files.image;
    image.mv(path.join(__dirname, "../public/product-images/", id + ".jpg"));
  }
});

router.get('/products',verifyAdminLogin,(req,res)=>{
  res.redirect('/admin')
})
router.get('/all-orders',verifyAdminLogin,async(req,res)=>{
  let orders=await productHelpers.getAllOrders()
  console.log(orders)
  res.render('admin/order-list',{orders,admin:true})
})

router.get('/all-users',async(req,res)=>{
  let users=await productHelpers.getAllUsers()
  res.render('admin/users-list',{users,admin:true})
})

router.post('/delete-user',(req,res)=>{
  productHelpers.deleteUser(req.body.userId).then(()=>{
    res.json({status:true})
})
})

module.exports = router;
