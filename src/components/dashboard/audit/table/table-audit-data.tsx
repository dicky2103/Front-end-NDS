import { Typography } from '@mui/material'
import { Cell, ColumnDef, getCoreRowModel, getFilteredRowModel, getSortedRowModel, PaginationState, useReactTable } from '@tanstack/react-table';
import { Fragment } from 'react';
import { ROWS_PER_PAGE_OPTIONS } from '@/constants';
import styles from '../../anomaly/table/table-historical-anomaly.module.css' // Reusing styles
import Pagination from '@/components/system/Pagination/Pagination';
import Skeleton from '@/components/system/Skeleton/Skeleton';
import { formatUnixTimestampToDateTime, formatNumberWithCommas } from '@/helper'; // Added formatNumberWithCommas

interface CellValueProps {
  cell: Cell<any, unknown>
  rowIndex: number
}

const CellValue: React.FC<CellValueProps> = ({ cell, rowIndex }) => {
  const value = cell.getValue();
  console.log(`📋 Cell value for ${cell.column.id}:`, value);
  
  if (typeof value === 'number') {
    return (
      <span className="ml-auto">
        {formatNumberWithCommas(value)}
      </span>
    );
  }

  const stringValue = value as string;
  
  // Format timestamp column to show only date
  if (cell.column.id === 'timestamp') {
    try {
      const date = new Date(stringValue);
      return (
        <span>
          {date.toLocaleDateString('en-CA')} {/* Format: YYYY-MM-DD */}
        </span>
      );
    } catch (error) {
      return <span>{stringValue}</span>;
    }
  }
  
  // Format audit_time column to show date and time
  if (cell.column.id === 'audit_time') {
    try {
      const date = new Date(stringValue);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      
      return (
        <span>
          {`${year}-${month}-${day} ${hours}:${minutes}:${seconds}`}
        </span>
      );
    } catch (error) {
      return <span>{stringValue}</span>;
    }
  }
  
  return (
    <span>
      {stringValue || ''}
    </span>
  );
};

interface TableAuditDataProps {
  data: any[]
  totalRows: number
  columns: ColumnDef<any, any>[]
  pagination: PaginationState
  handleChangePage: (page: number) => void
  handlePageSizeChange: (size: number) => void
  currentSort: string | null; // Current sort column
  desc: boolean;
  handleSortChange: (columnKey: string | null) => void // Sorting handler
  isLoadingHeader: boolean
  isLoading: boolean
}

const TableAuditData = ({
  data,
  totalRows,
  columns,
  pagination,
  handleChangePage,
  handlePageSizeChange,
  handleSortChange,
  isLoadingHeader,
  isLoading,
  currentSort,
  desc,
}: TableAuditDataProps) => {
  
  // Debug logging
  console.log('📋 Table component received data:', data);
  console.log('📋 Data length:', data?.length || 0);
  console.log('📋 Total rows:', totalRows);
  console.log('📋 Is loading:', isLoading);
  
  // Sort data first if sorting is applied
  let sortedData = Array.isArray(data) ? [...data] : [];
  if (currentSort && sortedData.length > 0) {
    sortedData.sort((a, b) => {
      const aValue = a[currentSort];
      const bValue = b[currentSort];
      
      if (aValue === bValue) return 0;
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;
      
      let comparison = 0;
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        comparison = aValue.localeCompare(bValue);
      } else if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue;
      } else {
        comparison = String(aValue).localeCompare(String(bValue));
      }
      
      return desc ? -comparison : comparison;
    });
  }

  // Calculate paginated data
  const startIndex = pagination.pageIndex * pagination.pageSize;
  const endIndex = startIndex + pagination.pageSize;
  const paginatedData = sortedData.slice(startIndex, endIndex);

  console.log('📋 Pagination calculation:', {
    startIndex,
    endIndex,
    pageIndex: pagination.pageIndex,
    pageSize: pagination.pageSize,
    totalData: Array.isArray(data) ? data.length : 0,
    paginatedDataLength: paginatedData.length
  });
  
  const table = useReactTable({
    data: paginatedData, // Use paginated data instead of all data
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    manualPagination: true, // Disable table's internal pagination since we're doing it manually
    state: {
      pagination: {
        pageIndex: 0, // Always show first page since we're manually paginating
        pageSize: pagination.pageSize,
      },
    },
    onPaginationChange: () => {}, // Disable pagination change handlers to prevent infinite loop
  })

  // Reusing TableHeaderWrapper and TableBodyWrapper (or similar logic) from anomaly table
  const TableHeaderWrapper: React.FC<{ isLoading: boolean; children: JSX.Element }> = ({ isLoading, children }) => {
    if (isLoading) return (
      <tr>
        {Array.from(Array(columns.length || 10), (_, j) => (
          <th key={j} className={`${styles.first_child} p-4 py-6`}>
            <Skeleton
              className='m-auto px-3'
              width={120}
              height={20}
            />
          </th>
        ))}
      </tr>
    )
    return children
  }

  const TableBodyWrapper: React.FC<{ isLoading: boolean; isEmpty: boolean; pageSize: number; columnSize: number; children: JSX.Element }> = ({
    isLoading,
    isEmpty,
    pageSize,
    columnSize,
    children,
  }) => {
    console.log('📋 TableBodyWrapper props:', { isLoading, isEmpty, pageSize, columnSize });
    if (isLoading) return (
      Array.from(Array(pageSize), (_, i) => (
        <tr key={i}>
          {Array.from(Array(columnSize), (_, j) => (
            <td key={j} className={`${styles.first_child} p-4`}>
              <Skeleton
                className='m-auto px-3'
                width={120}
                height={20}
              />
            </td>
          ))}
        </tr>
      ))
    )
    if (isEmpty) return (
      <tr>
        <td className={`p-4`} colSpan={columnSize}>
          <Typography variant="subtitle1" color="white" align="center">
            No data available.
          </Typography>
        </td>
      </tr>
    )
    return children
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className={`w-full overflow-x-auto overflow-y-auto ${styles.scrollbar} ${pagination.pageSize > 10 ? 'max-h-[75dvh]' : ''}`}>
        <div className="min-w-full">
          <table className={`${styles.table} table-auto divide-y divide-gray-200 w-full`}>
            <thead className={styles.table_header}>
              <TableHeaderWrapper
                isLoading={isLoadingHeader}
              >
                <Fragment>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <th key={header.id} colSpan={header.colSpan} className="p-2 text-center">
                          <button
                            className={`${header.column.getCanSort() ? 'cursor-pointer select-none uppercase font-semibold hover:bg-gray-700' : ''
                              } w-full px-2 text-gray-100 transition-colors duration-200`}
                            onClick={() => { 
                              if (header.column.getCanSort()) {
                                handleSortChange(header.id);
                              }
                            }}
                          >
                            {typeof header.column.columnDef.header === 'function'
                              ? header.column.columnDef.header({} as any)
                              : header.column.columnDef.header}
                            {header.column.getCanSort() && (
                              <Fragment>
                                {currentSort === header.id ? (
                                  desc ? '🔽' : '🔼'
                                ) : (
                                  '↕️'
                                )}
                              </Fragment>
                            )}
                          </button>
                        </th>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              </TableHeaderWrapper>
            </thead>
            <tbody className="divide-y divide-gray-200 text-gray-600">
              <TableBodyWrapper
                pageSize={pagination.pageSize}
                columnSize={isLoadingHeader || table.getHeaderGroups()?.[0].headers.length === 0 ? 10 : table.getHeaderGroups()?.[0].headers.length}
                isLoading={isLoading}
                isEmpty={!Array.isArray(data) || data.length === 0}
              >
                <Fragment>
                  {(() => {
                    const rows = table.getRowModel().rows;
                    console.log('📋 Table rows:', rows.length);
                    return rows.map((row) => (
                      <tr key={row.id}>
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className={`${styles.first_child} whitespace-nowrap p-2`}>
                            <div
                              className="w-full text-gray-100 inline-flex items-center px-2 py-2"
                            >
                              <CellValue cell={cell} rowIndex={row.index} />
                            </div>
                          </td>
                        ))}
                      </tr>
                    ));
                  })()}
                </Fragment>
              </TableBodyWrapper>
            </tbody>
          </table>
        </div>
      </div>
             {Array.isArray(data) && data.length > 0 &&
        <Pagination
          currentPage={pagination.pageIndex + 1} // Convert to 1-based indexing for Pagination component
          onPageChange={page => handleChangePage(page)}
          onRowsPerPageChange={rows => handlePageSizeChange(rows)}
          rowsPerPage={pagination.pageSize}
          rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
          totalRows={Array.isArray(data) ? data.length : 0}
        />
      }
    </div>
  )
}

export default TableAuditData;
