import React from 'react';
import { ORDER_STATUS } from '../../utils/patient';

const OrderStatusBadge = ({ status }) => {
  const s = ORDER_STATUS[status] || { label: status, className: 'bg-gray-100 text-gray-600' };
  return (
    <span className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${s.className}`}>
      {s.label}
    </span>
  );
};

export default OrderStatusBadge;
