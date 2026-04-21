import React from 'react';

interface FilterComponentProps {
  sourceData: string;
  selectedDate: string;
}

const FilterComponent: React.FC<FilterComponentProps> = ({ sourceData, selectedDate }) => {
  return (
    <div>
      <h2>Filter Component</h2>
      <p>Source Data: {sourceData}</p>
      <p>Selected Date: {selectedDate}</p>
      {/* Tambahkan elemen filter lainnya sesuai kebutuhan */}
    </div>
  );
};

export default FilterComponent;
