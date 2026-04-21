import styles from './table-services.module.css';
import Link from 'next/link';
import { useState } from 'react';
import { DetailCluster, DetailData, TopServiceData } from '@/modules/models/overviews'; // Import TopServiceData
import React from 'react';
import TooltipServiceCollection from '../collection/tooltip-service-collection';

interface TableServicesProps {
  tableHeader: string[];
  dataKeys: string[];
  data: TopServiceData[] | DetailData[] | null | undefined;
  selectedDataSource?: string | null;
  queryParams?: {
    time_range?: string;
  };
}

const TableServices = ({ tableHeader, dataKeys, data, selectedDataSource, queryParams }: TableServicesProps) => {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (groupName: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName],
    }));
  };

  const renderGroupRows = (groupData: TopServiceData[]) => {
    return groupData.map((group, groupId) => (
      <React.Fragment key={groupId}>
        {/* Group Row */}
        <tr className="cursor-pointer border-b-2" onClick={() => toggleGroup(group.name)}>
          <td className="py-2 px-1 text-left font-bold text-white flex items-center">
            {/* Add + or - based on expanded state */}
            <span className="mr-2 text-lg">
              {expandedGroups[group.name] ? '-' : '+'}
            </span>
            {group.name}
          </td>
          <td className="py-1 px-1 text-center">
            <span className={group.very_high > 0 ? 'blinking text-[#FF4E42] font-bold' : ''}>
              {group.very_high > 0 ? group.very_high : 0}
            </span>
          </td>
          <td className="py-1 px-1 text-center">
            <span className={group.high > 0 ? 'blinking text-[#FF4E42] font-bold' : ''}>
              {group.high > 0 ? group.high : 0}
            </span>
          </td>
          <td className="py-1 px-1 text-center">
            <span className={group.medium > 0 ? 'font-bold' : ''}>
              {group.medium > 0 ? group.medium : 0}
            </span>
          </td>
        </tr>
        {/* Child Rows */}
        {expandedGroups[group.name] &&
          group.children &&
          group.children.map((child, childId) => (
            <tr key={childId}>
              {dataKeys.map((cdk, cdkid) => (
                <td key={cdkid} className="py-1 px-1 td">
                  <div
                    className={`flex items-center gap-2 ${cdkid === 0 ? 'text-left' : 'text-center justify-center'
                      }`}
                  >
                    {cdk === 'service_name' ? (
                      <React.Fragment>
                        {child.detail_tooltip && <span id={`top-service-${escapeAndRemoveSpaces(child[cdk])}`}>
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 0C2.7 0 0 2.7 0 6C0 9.3 2.7 12 6 12C9.3 12 12 9.3 12 6C12 2.7 9.3 0 6 0ZM6.6 9H5.4V5.4H6.6V9ZM6.6 4.2H5.4V3H6.6V4.2Z" fill="white" fill-opacity="0.8"></path></svg>
                        </span>}
                        <Link
                          className="hover:text-blue-400 hover:underline"
                          href={{
                            pathname: '/dashboard/root-cause-analysis',
                            query: {
                              ...queryParams,
                              data_source: selectedDataSource ?? child.data_source,
                            },
                          }}
                          passHref
                        >
                          {child[cdk as keyof DetailData]}
                        </Link>
                      </React.Fragment>
                    ) : (
                      <span
                        className={
                          (cdk === 'very_high' && child.very_high > 0) ||
                            (cdk === 'high' && child.high > 0)
                            ? 'blinking text-[#FF4E42] font-bold'
                            : ''
                        }
                      >
                        {child[cdk as keyof DetailData]}
                      </span>
                    )}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        <TooltipServiceCollection
          data={group.children}
        />
      </React.Fragment>
    ));
  };

  const renderSingleRow = (detailData: DetailData[]) => {
    return detailData.map((row, index) => {

      return (
        <tr key={index}>
          {dataKeys.map((cdk, cdkid) => (
            <td key={cdkid} className="py-1 px-1 td">
              <div className={`flex items-center gap-2 ${cdkid === 0 ? 'text-left' : 'text-center justify-center'}`}>
                {cdk === 'detail_cluster' ? null : cdk === 'service_name' ? (
                  // Check if `service_name` exists and is accessible
                  row.service_name ? (
                    <Link
                      className="hover:text-blue-400 hover:underline"
                      href={{
                        pathname: '/dashboard/root-cause-analysis',
                        query: {
                          ...queryParams,
                          data_source: selectedDataSource ?? row.data_source,
                        },
                      }}
                      passHref
                    >
                      {row.service_name} {/* Explicitly access `service_name` */}
                    </Link>
                  ) : (
                    <span className="text-gray-400">No Service Name</span> // Fallback if `service_name` is missing
                  )
                ) : (
                  <span
                    className={
                      (cdk === 'very_high' && row.very_high > 0) || (cdk === 'high' && row.high > 0)
                        ? 'blinking text-[#FF4E42] font-bold'
                        : ''
                    }
                  >
                    {row[cdk as keyof DetailData]}
                  </span>
                )}
              </div>
            </td>
          ))}
        </tr>
      );
    });
  };

  const isDetailData = (data: any): data is DetailData[] => {
    return Array.isArray(data) && data.every(item => typeof item === 'object' && 'service_name' in item);
  };



  return (
    <div className={`relative overflow-auto h-64 2xl:h-[40dvh] ${styles.scrollbar}`}>
      <table className="w-full text-white">
        <thead>
          <tr>
            {tableHeader.map((ths, thsid) => (
              <th
                key={thsid}
                className={`${styles.header} ${thsid === 0 ? 'text-left' : 'text-center'} py-2 px-1 sticky top-0`}
              >
                {ths}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data && data.length > 0 ? (
            isDetailData(data) ? (
              renderSingleRow(data as DetailData[])
            ) : (
              renderGroupRows(data as TopServiceData[])
            )
          ) : (
            <tr>
              <td colSpan={tableHeader.length} className="text-center py-2">
                {data ? 'No anomalies' : 'Data unavailable'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};


export default TableServices;

function escapeAndRemoveSpaces(stringToEscape: string) {
  if (typeof stringToEscape !== 'string') return '';  // Ensure valid string input
  return stringToEscape.replace(/[\(\)\s\.&]/g, match => {
    if (match === '(') return '';
    if (match === ')') return '';
    if (match === '.') return '_';
    return '';  // remove spaces
  });
}
