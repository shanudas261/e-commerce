const { ObjectId } = require("mongodb");
const collections = require("../config/collections");
var db = require("../config/connection");
var bcrypt = require("bcrypt");
var Razorpay = require("razorpay");

var instance = new Razorpay({
  key_id: "rzp_test_THEGEr6BdlT6kG",
  key_secret: "IAa4BaqMeHA8aeAScRUgXtxo",
});

module.exports = {
  getSignup: (user) => {
    return new Promise(async (res, rej) => {
      user.password = await bcrypt.hash(user.password, 10);
      db.get()
        .collection(collections.USERS_COLLECTION)
        .insertOne(user)
        .then((data) => {
          res(data);
        });
    });
  },
  doLogin: (details) => {
    return new Promise(async (res, rej) => {
      let resposne = {};
      let user = await db
        .get()
        .collection(collections.USERS_COLLECTION)
        .findOne({ email: details.email });
      if (user) {
        bcrypt.compare(details.password, user.password).then((status) => {
          if (status) {
            console.log("login successful");
            resposne.user = user;
            resposne.status = true;
            res(resposne);
          } else {
            console.log("password is incorrect , login failed");
            res({ status: false });
          }
        });
      } else {
        console.log("no user with this mail,login failed");
        res({ status: false });
      }
    });
  },
  addToCart: (prId, usId) => {
    let prObj = {
      item: new ObjectId(prId),
      quantity: 1,
    };
    return new Promise(async (res, rej) => {
      let userCart = await db
        .get()
        .collection(collections.CART_COLLECTION)
        .findOne({ user: new ObjectId(usId) });

      if (userCart) {
        let productExist = userCart.products.findIndex(
          (product) => product.item == prId,
        );
        if (productExist != -1) {
          db.get()
            .collection(collections.CART_COLLECTION)
            .updateOne(
              { user: new ObjectId(usId), "products.item": new ObjectId(prId) },
              {
                $inc: { "products.$.quantity": 1 },
              },
            )
            .then(() => {
              res();
            });
        } else {
          db.get()
            .collection(collections.CART_COLLECTION)
            .updateOne(
              { user: new ObjectId(usId) },
              {
                $push: { products: prObj },
              },
            )
            .then(() => {
              res();
            });
        }
      } else {
        let cartObj = {
          user: new ObjectId(usId),
          products: [prObj],
        };
        db.get()
          .collection(collections.CART_COLLECTION)
          .insertOne(cartObj)
          .then((resposne) => {
            res();
          });
      }
    });
  },
  getCartProducts: (userId) => {
    return new Promise(async (resolve, reject) => {
      try {
        let cartItems = await db
          .get()
          .collection(collections.CART_COLLECTION)
          .aggregate([
            {
              $match: {
                user: new ObjectId(userId),
              },
            },
            {
              $unwind: "$products",
            },
            {
              $lookup: {
                from: collections.PRODUCT_COLLECTIONS,
                localField: "products.item",
                foreignField: "_id",
                as: "product",
              },
            },
            {
              $project: {
                _id: 1,
                item: "$products.item",
                quantity: "$products.quantity",
                product: {
                  $arrayElemAt: ["$product", 0],
                },
              },
            },
          ])
          .toArray();

        resolve(cartItems);
      } catch (error) {
        reject(error);
      }
    });
  },
  getCartCount: (userId) => {
    return new Promise(async (res, rej) => {
      let count = 0;
      let cart = await db
        .get()
        .collection(collections.CART_COLLECTION)
        .findOne({ user: new ObjectId(userId) });

      if (cart) {
        count = cart.products.length;
      }
      res(count);
    });
  },
  changeProductQuantity: (details) => {
    return new Promise(async (resolve, reject) => {
      details.count = parseInt(details.count);

      // Find the cart containing the product
      let cart = await db
        .get()
        .collection(collections.CART_COLLECTION)
        .findOne({
          _id: new ObjectId(details.cart),
          "products.item": new ObjectId(details.product),
        });

      // Find the specific product in the products array
      let product = cart.products.find(
        (p) => p.item.toString() === details.product,
      );

      if (product.quantity === 1 && details.count === -1) {
        // Remove product from cart
        db.get()
          .collection(collections.CART_COLLECTION)
          .updateOne(
            {
              _id: new ObjectId(details.cart),
            },
            {
              $pull: {
                products: {
                  item: new ObjectId(details.product),
                },
              },
            },
          )
          .then(() => {
            resolve({ removeProduct: true });
          });
      } else {
        // Increase or decrease quantity
        db.get()
          .collection(collections.CART_COLLECTION)
          .updateOne(
            {
              _id: new ObjectId(details.cart),
              "products.item": new ObjectId(details.product),
            },
            {
              $inc: {
                "products.$.quantity": details.count,
              },
            },
          )
          .then(() => {
            resolve({ status: true });
          });
      }
    });
  },
  removeCartProduct: (prId, userId) => {
    return db
      .get()
      .collection(collections.CART_COLLECTION)
      .updateOne(
        {
          user: new ObjectId(userId),
        },
        {
          $pull: {
            products: {
              item: new ObjectId(prId),
            },
          },
        },
      );
  },
  getTotalPrice: (userId) => {
    return new Promise(async (resolve, reject) => {
      let total = await db
        .get()
        .collection(collections.CART_COLLECTION)
        .aggregate([
          {
            $match: {
              user: new ObjectId(userId),
            },
          },
          {
            $unwind: "$products",
          },
          {
            $lookup: {
              from: collections.PRODUCT_COLLECTIONS,
              localField: "products.item",
              foreignField: "_id",
              as: "product",
            },
          },
          {
            $project: {
              quantity: "$products.quantity",
              product: { $arrayElemAt: ["$product", 0] },
            },
          },
          {
            $group: {
              _id: null,
              total: {
                $sum: {
                  $multiply: ["$quantity", { $toInt: "$product.price" }],
                },
              },
            },
          },
        ])
        .toArray();

      if (total.length > 0) {
        resolve(total[0].total);
      } else {
        resolve(0);
      }
    });
  },
  getProductsList: (userId) => {
    return new Promise((res, rej) => {
      db.get()
        .collection(collections.CART_COLLECTION)
        .findOne({ user: new ObjectId(userId) })
        .then((result) => {
          res(result.products);
        });
    });
  },
  placeOrder: (order, products, totalPrice) => {
    return new Promise((res, rej) => {
      let status = order.paymentMethod == "COD" ? "placed" : "pending";
      let orderObj = {
        deliveryDetails: {
          mobile: order.mobile,
          adress: order.address,
          pincode: order.pincode,
        },
        userId: new ObjectId(order.userId),
        paymentMethod: order.paymentMethod,
        products: products,
        totalPrice: totalPrice,
        status: status,
        date: new Date(),
      };

      db.get()
        .collection(collections.ORDER_COLLECTION)
        .insertOne(orderObj)
        .then((response) => {
          //remove user cart
          let orderId = response.insertedId;
          db.get()
            .collection(collections.CART_COLLECTION)
            .deleteOne({ user: new ObjectId(order.userId) })
            .then(() => {
              res(orderId);
            });
        });
    });
  },
  getAllOrders: (userId) => {
    return new Promise(async (resolve, reject) => {
      let orders = await db
        .get()
        .collection(collections.ORDER_COLLECTION)
        .find({
          userId: new ObjectId(userId),
        })
        .toArray();

      resolve(orders);
    });
  },
  createRazorpayOrder: (orderId, totalPrice) => {
    return new Promise((resolve, reject) => {
      var options = {
        amount: totalPrice * 100,
        currency: "INR",
        receipt: "" + orderId,
      };

      instance.orders.create(options, function (err, order) {
        if (err) {
          reject(err);
        } else {
          console.log(order);
          resolve(order);
        }
      });
    });
  },
  verifyPayment: (details) => {
    return new Promise((res, rej) => {
      const crypto = require("crypto");
      let hmac = crypto.createHmac("sha256", "IAa4BaqMeHA8aeAScRUgXtxo");

      hmac.update(
        details["Payment[razorpay_order_id]"] +
          "|" +
          details["Payment[razorpay_payment_id]"],
      );

      hmac = hmac.digest("hex");

      if (hmac == details["Payment[razorpay_signature]"]) {
        res();
      } else {
        rej();
      }
    });
  },
  changeOrderStatus: (orderId) => {
    return new Promise((res, rej) => {
      db.get()
        .collection(collections.ORDER_COLLECTION)
        .updateOne(
          { _id: new ObjectId(orderId) },
          {
            $set: {
              status: "placed",
            },
          },
        )
        .then(() => {
          res();
        });
    });
  },
};
