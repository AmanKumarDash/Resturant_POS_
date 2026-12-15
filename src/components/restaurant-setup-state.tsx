import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type MenuPortion = { id: string; name: string; price: number };
export type RestaurantProduct = {
  id: string;
  name: string;
  category: string;
  vegetarian: boolean;
  portions: MenuPortion[];
};
export type RestaurantTable = { number: number; capacity: number };
export type RestaurantFloor = { id: string; name: string; tables: RestaurantTable[] };
export type NewRestaurantProduct = Omit<RestaurantProduct, 'id'>;

const productSeeds: [string, string, string, number, boolean?][] = [
  ['paneer-popular', 'Paneer Tikka', 'Popular', 190, true],
  ['bhel', 'Bhel', 'Popular', 90, true],
  ['sandwich', 'Veg Sandwich', 'Popular', 80, true],
  ['pulav', 'Pulav', 'Appetizers', 150, true],
  ['toast', 'Garlic Toast', 'Appetizers', 75, true],
  ['chana-puri', 'Chana Puri', 'Appetizers', 180, true],
  ['tomato-soup', 'Tomato Soup', 'Soup', 120, true],
  ['paneer-starter', 'Paneer Tikka', 'Starter', 190, true],
  ['salad', 'Garden Salad', 'Salad', 140, true],
  ['dum-aloo', 'Dum Aloo', 'Punjabi', 160, true],
  ['balti-paneer', 'Balti Paneer', 'Punjabi', 190, true],
  ['dosa', 'Masala Dosa', 'South Indian', 160, true],
  ['prawn-curry', 'Prawn Curry', 'Seafood', 320, false],
  ['dhokla', 'Dhokla', 'Gujarati', 100, true],
];

const initialProducts: RestaurantProduct[] = productSeeds.map(([id, name, category, price, vegetarian = true]) => ({
  id,
  name,
  category,
  vegetarian,
  portions: [{ id: `${id}-regular`, name: 'Regular', price }],
}));

const initialFloors: RestaurantFloor[] = [
  { id: 'ground-floor', name: 'Ground Floor', tables: Array.from({ length: 10 }, (_, index) => ({ number: index + 1, capacity: 4 })) },
  { id: 'basement', name: 'Basement', tables: Array.from({ length: 10 }, (_, index) => ({ number: index + 11, capacity: 4 })) },
  { id: 'party-hall', name: 'Party Hall', tables: [{ number: 21, capacity: 20 }, { number: 22, capacity: 20 }] },
];

type RestaurantSetupContextValue = {
  products: RestaurantProduct[];
  floors: RestaurantFloor[];
  addProduct: (product: NewRestaurantProduct) => void;
  addFloor: (name: string) => RestaurantFloor;
  addTable: (floorId: string, capacity: number) => number;
};

const RestaurantSetupContext = createContext<RestaurantSetupContextValue | null>(null);

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function RestaurantSetupProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState(initialProducts);
  const [floors, setFloors] = useState(initialFloors);
  const value = useMemo<RestaurantSetupContextValue>(() => ({
    products,
    floors,
    addProduct: (product) => setProducts((current) => [...current, { ...product, id: createId('product') }]),
    addFloor: (name) => {
      const floor = { id: createId('floor'), name, tables: [] };
      setFloors((current) => [...current, floor]);
      return floor;
    },
    addTable: (floorId, capacity) => {
      const tableNumber = floors.flatMap((floor) => floor.tables.map((table) => table.number)).reduce((max, number) => Math.max(max, number), 0) + 1;
      setFloors((current) => current.map((floor) => floor.id === floorId
        ? { ...floor, tables: [...floor.tables, { number: tableNumber, capacity }] }
        : floor));
      return tableNumber;
    },
  }), [floors, products]);

  return <RestaurantSetupContext.Provider value={value}>{children}</RestaurantSetupContext.Provider>;
}

export function useRestaurantSetup() {
  const value = useContext(RestaurantSetupContext);
  if (!value) throw new Error('useRestaurantSetup must be used inside RestaurantSetupProvider.');
  return value;
}
