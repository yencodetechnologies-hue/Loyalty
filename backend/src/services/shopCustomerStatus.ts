import { ShopCustomer } from "../models/ShopCustomer";
import { forbidden } from "../utils/errors";

export async function assertCustomerActiveAtShop(customerId: string, shopId: string) {
  const inactiveCustomer = await ShopCustomer.exists({
    customerId,
    shopId,
    status: "inactive",
  });

  if (inactiveCustomer) {
    throw forbidden("Customer is inactive at this shop");
  }
}
