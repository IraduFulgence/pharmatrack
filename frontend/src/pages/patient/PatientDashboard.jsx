import React, { useCallback, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import PatientSidebar from '../../components/patient/PatientSidebar';
import PatientHeader from '../../components/patient/PatientHeader';
import { patientService } from '../../services/patientService';
import { OPEN_STATUSES } from '../../utils/patient';

// Layout for patients: medicines, cart and orders (the same features as the mobile app).
const PatientDashboard = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [openOrders, setOpenOrders] = useState(0);

  // Pages call these after changing the cart or orders, so the badges stay right.
  const refreshCart = useCallback(async () => {
    try {
      const res = await patientService.getCart();
      setCartCount((res.data?.items || []).reduce((sum, i) => sum + Number(i.quantity), 0));
    } catch {
      // Badge only; the Cart page shows real errors.
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await patientService.getOrders();
      setOpenOrders((res.data || []).filter((o) => OPEN_STATUSES.includes(o.status)).length);
    } catch {
      // Badge only.
    }
  }, []);

  useEffect(() => {
    refreshCart();
    refreshOrders();
  }, [refreshCart, refreshOrders]);

  return (
    <div className="min-h-screen bg-[#f8f9fa] dark:bg-gray-950 flex">
      <PatientSidebar
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        badges={{ cart: cartCount, orders: openOrders }}
      />
      <div className="flex-grow flex flex-col min-w-0">
        <PatientHeader setIsOpen={setIsSidebarOpen} cartCount={cartCount} />
        <main className="flex-grow p-4 lg:p-8 overflow-y-auto">
          <Outlet context={{ refreshCart, refreshOrders, cartCount }} />
        </main>
      </div>
    </div>
  );
};

export default PatientDashboard;
