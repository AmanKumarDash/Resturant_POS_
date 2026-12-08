import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';

export type OrderType = 'Dine In' | 'Delivery' | 'Pick Up';
export type TableStatus = 'blank' | 'running' | 'printed' | 'paid' | 'kot';
export type PaymentMode = 'Cash' | 'Card' | 'Due' | 'Other' | 'Part';

export type OrderItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
};

export type PosOrder = {
  id: string;
  tableNo: number | null;
  orderType: OrderType;
  persons: number;
  waiter: string;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  bogoOffer: boolean;
  splitBill: boolean;
  taxRate: number;
  status: 'draft' | 'running' | 'ready' | 'partial' | 'paid' | 'cancelled';
  billPrinted: boolean;
  kotNo?: string;
  createdAt: number;
  amountPaid: number;
  paymentMode?: PaymentMode;
};

type State = {
  orders: PosOrder[];
  tableStatuses: Record<number, TableStatus>;
  currentOrderId: string;
  selectedTable: number;
  lastCompletedOrder: PosOrder | null;
  notice: string;
};

type Action =
  | { type: 'start-order'; tableNo: number | null; orderType?: OrderType }
  | { type: 'new-order'; tableNo: number | null; orderType?: OrderType }
  | { type: 'select-order'; orderId: string }
  | { type: 'update-order'; patch: Partial<PosOrder> }
  | { type: 'add-item'; item: Omit<OrderItem, 'id' | 'quantity'> }
  | { type: 'change-quantity'; itemId: string; delta: number }
  | { type: 'remove-item'; itemId: string }
  | { type: 'send-kot' }
  | { type: 'print-bill' }
  | { type: 'mark-ready'; orderId: string }
  | { type: 'cancel-kot'; orderId: string }
  | { type: 'settle'; amount: number; mode: PaymentMode }
  | { type: 'clear-notice' };

const now = Date.now();
const sampleOrder = (id: string, kotNo: string | undefined, tableNo: number | null, status: PosOrder['status'], minutesAgo: number, names: [string, string, number, number][], orderType: OrderType = 'Dine In'): PosOrder => ({
  id, kotNo, tableNo, orderType, persons: 2, waiter: 'Mihir', customerName: '', customerPhone: '',
  items: names.map(([name, category, price, quantity], index) => ({ id: `${id}-${index}`, name, category, price, quantity })),
  discountType: 'percentage', discountValue: 0, bogoOffer: false, splitBill: false, taxRate: 6, status, billPrinted: id === 'ORD-1571', createdAt: now - minutesAgo * 60_000, amountPaid: 0,
});

const initialOrder: PosOrder = {
  id: 'ORD-1570', tableNo: 1, orderType: 'Dine In', persons: 2, waiter: 'Mihir', customerName: '', customerPhone: '',
  items: [], discountType: 'percentage', discountValue: 0, bogoOffer: false, splitBill: false, taxRate: 6, status: 'draft', billPrinted: false, createdAt: now, amountPaid: 0,
};

const initialState: State = {
  orders: [
    initialOrder,
    sampleOrder('ORD-1571', 'KOT-0087', 4, 'partial', 5, [['Paneer Tikka', 'Starter', 190, 2], ['Pulav', 'Popular', 150, 1]]),
    sampleOrder('ORD-1569', 'KOT-0086', 5, 'running', 8, [['Paneer Tikka', 'Starter', 190, 1], ['Veg Sandwich', 'Popular', 80, 1]]),
    sampleOrder('ORD-1568', undefined, null, 'running', 3, [['Pulav', 'Popular', 150, 1], ['Bhel', 'Appetizers', 90, 1]], 'Delivery'),
    sampleOrder('ORD-1567', 'KOT-0084', 13, 'ready', 12, [['Chana Puri', 'Punjabi', 250, 1]], 'Pick Up'),
    sampleOrder('ORD-1566', undefined, 7, 'paid', 18, [['Bhel', 'Popular', 90, 1]]),
  ],
  tableStatuses: { 4: 'printed', 5: 'kot', 7: 'paid', 13: 'running' },
  currentOrderId: initialOrder.id,
  selectedTable: 1,
  lastCompletedOrder: null,
  notice: '',
};

function subtotal(order: PosOrder) {
  return order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function orderTotals(order: PosOrder) {
  const sub = subtotal(order);
  const menuDiscount = order.discountType === 'percentage' ? Math.round(sub * Math.min(order.discountValue, 100) / 100) : Math.min(order.discountValue, sub);
  const eligibleBogoItems = order.items.filter((item) => item.quantity > 1);
  const freeItem = order.bogoOffer && eligibleBogoItems.length ? Math.min(...eligibleBogoItems.map((item) => item.price)) : 0;
  const discount = Math.min(sub, menuDiscount + freeItem);
  const taxable = Math.max(0, sub - discount);
  const tax = Math.round(taxable * order.taxRate / 100);
  return { subtotal: sub, discount, tax, total: taxable + tax, due: Math.max(0, taxable + tax - order.amountPaid) };
}

function reducer(state: State, action: Action): State {
  if (action.type === 'start-order' || action.type === 'new-order') {
    const openOrder = state.orders.find((order) => order.tableNo === action.tableNo && !['paid', 'cancelled'].includes(order.status));
    if (action.type === 'start-order' && openOrder) return { ...state, selectedTable: action.tableNo ?? state.selectedTable, currentOrderId: openOrder.id };
    const id = `ORD-${Date.now().toString().slice(-6)}`;
    const order: PosOrder = { ...initialOrder, id, tableNo: action.tableNo, orderType: action.orderType ?? 'Dine In', billPrinted: false, createdAt: Date.now() };
    return { ...state, selectedTable: action.tableNo ?? state.selectedTable, currentOrderId: id, orders: [order, ...state.orders], notice: '' };
  }
  if (action.type === 'select-order') return { ...state, currentOrderId: action.orderId };
  if (action.type === 'update-order') return { ...state, orders: state.orders.map((order) => order.id === state.currentOrderId ? { ...order, ...action.patch } : order) };
  if (action.type === 'add-item') {
    const itemId = `${state.currentOrderId}-${Date.now()}`;
    return { ...state, orders: state.orders.map((order) => {
      if (order.id !== state.currentOrderId) return order;
      const existing = order.items.find((item) => item.name === action.item.name);
      return { ...order, items: existing ? order.items.map((item) => item.id === existing.id ? { ...item, quantity: item.quantity + 1 } : item) : [...order.items, { ...action.item, id: itemId, quantity: 1 }] };
    }) };
  }
  if (action.type === 'change-quantity') return { ...state, orders: state.orders.map((order) => order.id !== state.currentOrderId ? order : { ...order, items: order.items.map((item) => item.id === action.itemId ? { ...item, quantity: Math.max(1, item.quantity + action.delta) } : item) }) };
  if (action.type === 'remove-item') return { ...state, orders: state.orders.map((order) => order.id === state.currentOrderId ? { ...order, items: order.items.filter((item) => item.id !== action.itemId) } : order) };
  if (action.type === 'send-kot') {
    const order = state.orders.find((item) => item.id === state.currentOrderId);
    if (!order || !order.items.length) return { ...state, notice: 'Add at least one menu item before creating a KOT.' };
    const kotNo = order.kotNo ?? `KOT-${Date.now().toString().slice(-4)}`;
    return { ...state, orders: state.orders.map((item) => item.id === order.id ? { ...item, status: 'running', kotNo } : item), tableStatuses: order.tableNo === null ? state.tableStatuses : { ...state.tableStatuses, [order.tableNo]: 'kot' }, notice: `KOT ${kotNo} generated and sent to the kitchen.` };
  }
  if (action.type === 'print-bill') {
    const order = state.orders.find((item) => item.id === state.currentOrderId);
    if (!order || !order.kotNo) return { ...state, notice: 'Save & KOT before printing the bill.' };
    return { ...state, orders: state.orders.map((item) => item.id === order.id ? { ...item, billPrinted: true } : item), tableStatuses: order.tableNo === null ? state.tableStatuses : { ...state.tableStatuses, [order.tableNo]: 'printed' }, notice: 'Bill saved and printed. Table marked green for settlement.' };
  }
  if (action.type === 'mark-ready') return { ...state, orders: state.orders.map((order) => order.id === action.orderId ? { ...order, status: 'ready' } : order), tableStatuses: { ...state.tableStatuses, ...((state.orders.find((order) => order.id === action.orderId)?.tableNo ?? null) !== null ? { [state.orders.find((order) => order.id === action.orderId)!.tableNo!]: 'running' } : {}) } };
  if (action.type === 'cancel-kot') {
    const order = state.orders.find((item) => item.id === action.orderId);
    return { ...state, orders: state.orders.map((item) => item.id === action.orderId ? { ...item, status: 'cancelled' } : item), tableStatuses: order?.tableNo === null || order?.tableNo === undefined ? state.tableStatuses : { ...state.tableStatuses, [order.tableNo]: 'blank' }, notice: `${order?.kotNo ?? 'KOT'} cancelled.` };
  }
  if (action.type === 'settle') {
    const order = state.orders.find((item) => item.id === state.currentOrderId);
    if (!order) return state;
    const totals = orderTotals(order);
    const paid = Math.min(totals.due, Math.max(0, action.amount));
    const complete = paid >= totals.due && action.mode !== 'Due';
    const completed = { ...order, amountPaid: order.amountPaid + paid, paymentMode: action.mode, status: complete ? 'paid' as const : 'partial' as const };
    return {
      ...state,
      orders: state.orders.map((item) => item.id === order.id ? completed : item),
      tableStatuses: order.tableNo === null ? state.tableStatuses : { ...state.tableStatuses, [order.tableNo]: complete ? 'blank' : state.tableStatuses[order.tableNo] ?? 'running' },
      lastCompletedOrder: complete ? completed : state.lastCompletedOrder,
      notice: complete ? 'Payment complete. Table released.' : 'Payment saved. The remaining balance is still due.',
    };
  }
  return { ...state, notice: '' };
}

type PosFlowContextValue = State & {
  currentOrder: PosOrder | null;
  startOrder: (tableNo: number | null, orderType?: OrderType) => void;
  newOrder: (tableNo: number | null, orderType?: OrderType) => void;
  selectOrder: (orderId: string) => void;
  updateOrder: (patch: Partial<PosOrder>) => void;
  addItem: (item: Omit<OrderItem, 'id' | 'quantity'>) => void;
  changeQuantity: (itemId: string, delta: number) => void;
  removeItem: (itemId: string) => void;
  sendKot: () => void;
  printBill: () => void;
  markReady: (orderId: string) => void;
  cancelKot: (orderId: string) => void;
  settle: (amount: number, mode: PaymentMode) => void;
  clearNotice: () => void;
};

const PosFlowContext = createContext<PosFlowContextValue | null>(null);

export function PosFlowProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const value = useMemo<PosFlowContextValue>(() => ({
    ...state,
    currentOrder: state.orders.find((order) => order.id === state.currentOrderId) ?? null,
    startOrder: (tableNo, orderType) => dispatch({ type: 'start-order', tableNo, orderType }),
    newOrder: (tableNo, orderType) => dispatch({ type: 'new-order', tableNo, orderType }),
    selectOrder: (orderId) => dispatch({ type: 'select-order', orderId }),
    updateOrder: (patch) => dispatch({ type: 'update-order', patch }),
    addItem: (item) => dispatch({ type: 'add-item', item }),
    changeQuantity: (itemId, delta) => dispatch({ type: 'change-quantity', itemId, delta }),
    removeItem: (itemId) => dispatch({ type: 'remove-item', itemId }),
    sendKot: () => dispatch({ type: 'send-kot' }),
    printBill: () => dispatch({ type: 'print-bill' }),
    markReady: (orderId) => dispatch({ type: 'mark-ready', orderId }),
    cancelKot: (orderId) => dispatch({ type: 'cancel-kot', orderId }),
    settle: (amount, mode) => dispatch({ type: 'settle', amount, mode }),
    clearNotice: () => dispatch({ type: 'clear-notice' }),
  }), [state]);
  return <PosFlowContext.Provider value={value}>{children}</PosFlowContext.Provider>;
}

export function usePosFlow() {
  const value = useContext(PosFlowContext);
  if (!value) throw new Error('usePosFlow must be used inside PosFlowProvider');
  return value;
}
