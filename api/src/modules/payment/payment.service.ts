import { paymentCollection } from "./payment.model.ts";

const loadAllPayments = async () => {
   const cursor = paymentCollection.find();
   
   const results = await cursor.toArray();   
   return results;

}

export default {
    loadAllPayments
}