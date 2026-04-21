export const getLineColor = (sev?: number) => {
  if (sev === 3) return '#ef4444';
  if (sev === 2) return '#f59e0b';
  if (sev === 0 || sev === 1) return '#22c55e';
  return '#1a2c4e';
};


