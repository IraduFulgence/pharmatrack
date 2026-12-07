import React from 'react';
import { ageLimitText } from '../../utils/patient';

// Category, what it treats and its age limit, as small chips.
const MedicineTags = ({ medicine, maxIndications = 2 }) => {
  const indications = medicine.indications || [];
  const age = ageLimitText(medicine);
  const extra = indications.length - maxIndications;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {medicine.category_name && (
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#e6f4ef] text-[#007a55] dark:bg-[#007a55]/15 dark:text-[#34d399]">
          {medicine.category_name}
        </span>
      )}
      {indications.slice(0, maxIndications).map((ind) => (
        <span key={ind} className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          {ind}
        </span>
      ))}
      {extra > 0 && <span className="text-[11px] text-gray-500">+{extra}</span>}
      {age && (
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
          {age}
        </span>
      )}
    </div>
  );
};

export default MedicineTags;
