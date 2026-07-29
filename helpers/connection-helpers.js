var db = require("../config/connection");
var collections = require("../config/collections");
var objeId = require("mongodb").ObjectId;

module.exports = {
  addProducts: (product, callback) => {
    db.get()
      .collection("product")
      .insertOne(product)
      .then((data) => {
        callback(data.insertedId);
      });
  },
  getAllProducts: (search) => {
    return new Promise(async (res, rej) => {
      let products = await db
        .get()
        .collection(collections.PRODUCT_COLLECTIONS)
        .find({
          name: {
            $regex: search,
            $options: "i",
          },
        })
        .toArray();
      res(products);
    });
  },
  deleteProduct: (pridId) => {
    return new Promise(async (res, rej) => {
      await db
        .get()
        .collection(collections.PRODUCT_COLLECTIONS)
        .deleteOne({ _id: new objeId(pridId) });
      res();
    });
  },
  getProductDetails: (prId) => {
    return new Promise((res, rej) => {
      db.get()
        .collection(collections.PRODUCT_COLLECTIONS)
        .findOne({ _id: new objeId(prId) })
        .then((product) => {
          res(product);
        });
    });
  },
  editProduct: (proId, prDetail) => {
    return new Promise((res, rej) => {
      db.get()
        .collection(collections.PRODUCT_COLLECTIONS)
        .updateOne(
          { _id: new objeId(proId) },
          {
            $set: {
              name: prDetail.name,
              price: prDetail.price,
              description: prDetail.description,
              author: prDetail.author,
            },
          },
        )
        .then(() => {
          res();
        });
    });
  },
  getAllOrders: () => {
    return new Promise(async (res, rej) => {
      let orders = await db
        .get()
        .collection(collections.ORDER_COLLECTION)
        .find()
        .toArray();
      res(orders);
    });
  },
  getAllUsers: () => {
    return new Promise(async (res, rej) => {
      let users = await db
        .get()
        .collection(collections.USERS_COLLECTION)
        .find({ isDeleted: { $ne: true } })
        .toArray();
      res(users);
    });
  },
  deleteUser: (userId) => {
    return new Promise((res, rej) => {
      db.get()
        .collection(collections.USERS_COLLECTION)
        .updateOne(
          { _id: new objeId(userId) },
          {
            $set: {
              isDeleted: true,
            },
          },
        )
        .then(() => {
          res();
        });
    });
  },
};
