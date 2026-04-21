import React, { createContext, useState, ReactNode } from 'react';

// Tipe untuk nilai konteks
interface FilterContextType {
  filterSource: string;
  setFilterSource: (source: string) => void;
}

// Membuat konteks dengan nilai default
export const FilterContext = createContext<FilterContextType | undefined>(undefined);

// Komponen penyedia konteks
export const FilterProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [filterSource, setFilterSource] = useState<string>('');

  return (
    <FilterContext.Provider value={{ filterSource, setFilterSource }}>
      {children}
    </FilterContext.Provider>
  );
}; 