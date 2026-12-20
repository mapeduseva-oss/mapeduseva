import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { getUserCart, saveUserCart } from '../services/firestoreService';
import type {
  Course,
  CourseBundle,
  OrderItem,
  SubscriptionPlanItem,
  TutorialItem,
} from '../types/academy';

interface CartContextValue {
  items: OrderItem[];
  couponCode: string;
  isDrawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addToCart: (course: Course) => Promise<void>;
  addBundleToCart: (bundle: CourseBundle, includedCourses?: Course[]) => Promise<void>;
  addTutorialToCart: (tutorial: TutorialItem) => Promise<void>;
  addPlanToCart: (plan: SubscriptionPlanItem, billingCycle: 'monthly' | 'yearly') => Promise<void>;
  removeFromCart: (courseId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  setCouponCode: (code: string) => Promise<void>;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, authReady } = useAuth();
  const [items, setItems] = useState<OrderItem[]>([]);
  const [couponCode, setCouponCodeState] = useState('');
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) return;

    (async () => {
      try {
        const remote = await getUserCart(firebaseUser.uid);
        if (remote && remote.items.length > 0) {
          setItems((prev) => {
            const merged = [...remote.items];
            for (const p of prev) {
              if (!merged.some((m) => m.courseId === p.courseId)) merged.push(p);
            }
            return merged;
          });
          if (remote.couponCode) setCouponCodeState(remote.couponCode);
        } else if (items.length > 0) {
          await saveUserCart(firebaseUser.uid, items, couponCode);
        }
      } catch (err) {
        console.error('Cart sync note:', err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser?.uid, authReady]);

  const persistCart = useCallback(
    async (nextItems: OrderItem[], nextCoupon: string) => {
      if (firebaseUser) {
        await saveUserCart(firebaseUser.uid, nextItems, nextCoupon);
      }
    },
    [firebaseUser]
  );

  const addToCart = useCallback(
    async (course: Course) => {
      const nextItem: OrderItem = {
        courseId: course.courseId,
        itemType: 'course',
        title: course.title,
        slug: course.slug,
        price: course.price,
        discountedPrice: course.discountedPrice,
        thumbnail: course.thumbnail || '',
        instructorName: course.instructorName || '',
        duration: course.duration || '',
        level: course.level || '',
      };
      const exists = items.some((i) => i.courseId === course.courseId);
      const next = exists ? items : [...items, nextItem];
      setItems(next);
      setDrawerOpen(true);
      await persistCart(next, couponCode);
    },
    [items, couponCode, persistCart]
  );

  const addBundleToCart = useCallback(
    async (bundle: CourseBundle, includedCourses?: Course[]) => {
      const nextItem: OrderItem = {
        courseId: bundle.bundleId,
        itemType: 'bundle',
        includedCourseIds: bundle.courseIds,
        includedCourseTitles:
          includedCourses && includedCourses.length > 0
            ? includedCourses.map((c) => c.title)
            : bundle.courseTitles || [],
        title: bundle.title,
        slug: bundle.slug,
        price: bundle.originalPrice,
        discountedPrice: bundle.bundlePrice,
        thumbnail: bundle.thumbnail || '',
        instructorName:
          includedCourses && includedCourses.length > 0
            ? includedCourses
                .map((c) => c.instructorName)
                .filter(Boolean)
                .filter((v, i, a) => a.indexOf(v) === i)
                .slice(0, 2)
                .join(', ')
            : '',
        duration: `${bundle.courseIds.length} Courses`,
        level: 'Bundle',
      };
      const exists = items.some((i) => i.courseId === bundle.bundleId);
      const next = exists ? items : [...items, nextItem];
      setItems(next);
      setDrawerOpen(true);
      await persistCart(next, couponCode);
    },
    [items, couponCode, persistCart]
  );

  const addTutorialToCart = useCallback(
    async (tutorial: TutorialItem) => {
      const nextItem: OrderItem = {
        courseId: tutorial.tutorialId,
        itemType: 'tutorial',
        title: `${tutorial.title} (Video Tutorial)`,
        slug: tutorial.slug,
        price: tutorial.price,
        discountedPrice: tutorial.price,
        thumbnail: tutorial.thumbnailUrl || '',
        instructorName: tutorial.mentorName || '',
        duration: tutorial.duration || '',
        level: tutorial.category || 'Tutorial',
      };
      const exists = items.some((i) => i.courseId === tutorial.tutorialId);
      const next = exists ? items : [...items, nextItem];
      setItems(next);
      setDrawerOpen(true);
      await persistCart(next, couponCode);
    },
    [items, couponCode, persistCart]
  );

  const addPlanToCart = useCallback(
    async (plan: SubscriptionPlanItem, billingCycle: 'monthly' | 'yearly') => {
      const itemId = `${plan.id}_${billingCycle}`;
      const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
      const listPrice = billingCycle === 'yearly' ? plan.monthlyPrice * 12 : plan.monthlyPrice;
      const nextItem: OrderItem = {
        courseId: itemId,
        itemType: 'plan',
        title: `${plan.name} (${billingCycle === 'yearly' ? 'Annual Pass' : 'Monthly Pass'})`,
        slug: itemId,
        price: listPrice,
        discountedPrice: price,
        thumbnail: '',
      };
      const filtered = items.filter((i) => i.itemType !== 'plan');
      const next = [...filtered, nextItem];
      setItems(next);
      setDrawerOpen(true);
      await persistCart(next, couponCode);
    },
    [items, couponCode, persistCart]
  );

  const removeFromCart = useCallback(
    async (courseId: string) => {
      const next = items.filter((i) => i.courseId !== courseId);
      setItems(next);
      await persistCart(next, couponCode);
    },
    [items, couponCode, persistCart]
  );

  const clearCart = useCallback(async () => {
    setItems([]);
    setCouponCodeState('');
    await persistCart([], '');
  }, [persistCart]);

  const setCouponCode = useCallback(
    async (code: string) => {
      setCouponCodeState(code);
      await persistCart(items, code);
    },
    [items, persistCart]
  );

  const subtotal = items.reduce(
    (acc, item) => acc + (Number(item.discountedPrice ?? item.price) || 0),
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        couponCode,
        isDrawerOpen,
        setDrawerOpen,
        addToCart,
        addBundleToCart,
        addTutorialToCart,
        addPlanToCart,
        removeFromCart,
        clearCart,
        setCouponCode,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
