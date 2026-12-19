import { EventEmitter } from 'node:events';

export const orderEvents = new EventEmitter();
orderEvents.setMaxListeners(0);

export function emitOrderUpdated(order) {
  if (!order) return;
  orderEvents.emit('order:updated', order);
  if (order.orderNumber) {
    orderEvents.emit(`order:${order.orderNumber}`, order);
  }
}
