var db=require('../config/connection')
var collections=require('../config/collections')
var objeId=require('mongodb').ObjectId

module.exports={
    addProducts:(product,callback)=>{
        db.get().collection('product').insertOne(product).then((data)=>{
            
            callback(data.insertedId)
        })
    },
    getAllProducts:()=>{
        return new Promise(async(res,rej)=>{
            let products=await db.get().collection(collections.PRODUCT_COLLECTIONS).find().toArray()
            res(products)
    })
    },
    deleteProduct:(pridId)=>{
        return new Promise(async(res,rej)=>{
            await db.get().collection(collections.PRODUCT_COLLECTIONS).deleteOne({_id:new objeId(pridId)})
            res()
        })
    },
    getProductDetails:(prId)=>{
        return new Promise((res,rej)=>{
            db.get().collection(collections.PRODUCT_COLLECTIONS).findOne({_id:new objeId(prId)}).then((product)=>{
                res(product)
            })
        })
    },
    editProduct:(proId,prDetail)=>{
        return new Promise((res,rej)=>{
            db.get().collection(collections.PRODUCT_COLLECTIONS).updateOne(
                {_id:new objeId(proId)},
                {
                $set:{
                    name:prDetail.name,
                    price:prDetail.price,
                    description:prDetail.description,
                    author:prDetail.author

                }
            }).then(()=>{
                res()
            })
        })
    }
}