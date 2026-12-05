// Author: @mabae / ahura
"use client";

import { useDemoOrders } from "../orders/demo-orders-context";
import { formatPublicOrderNumber } from "@/lib/order-number";

const money = (value: number) => new Intl.NumberFormat("fa-IR").format(value) + " تومان";

export default function LocalOrderRows() {
  const { orders, hydrated } = useDemoOrders();
  if (!hydrated) return null;

  return <>
    {orders.map((order) => (
      <tr key={order.id}>
        <td className="admin-order-id">{formatPublicOrderNumber(order.orderNumber, order.id)}</td>
        <td>{order.customer}</td>
        <td>{order.createdAt}</td>
        <td><span className="admin-status amber">{order.status}</span></td>
        <td>{money(order.totalToman)}</td>
        <td>{order.payment}</td>
        <td><button className="admin-button secondary" type="button" disabled title="استرداد فقط پس از بررسی درگاه قابل طراحی است">استرداد</button></td>
      </tr>
    ))}
  </>;
}
