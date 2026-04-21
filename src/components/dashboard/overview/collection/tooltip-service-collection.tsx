import React from "react";
import { Tooltip } from "react-tooltip";
import { Typography } from "@mui/material";
import { DetailCluster, DetailData, TopServiceData } from "@/modules/models/overviews";

interface TooltipServiceCollectionProps {
  // data?: TopServiceData[] | null;
  data?: DetailData[] | null;
}

const TooltipServiceCollection: React.FC<TooltipServiceCollectionProps> = ({ data }) => {
  if (!data) return null;

  return data.map(item =>
    <Tooltip
      key={`#top-service-${escapeAndRemoveSpaces(item.service_name)}`}
      anchorSelect={`#top-service-${escapeAndRemoveSpaces(item.service_name)}`}
      className="py-3 px-4 !bg-[#1A223D] !border-white !rounded-xl !z-20"
      noArrow
      opacity={1}
      style={{
        boxShadow: "0px 4px 24.5px 0px rgba(0, 0, 0, 0.25)",
      }}
    >
      <div className="flex flex-col gap-3">
        <Typography fontWeight={700} fontSize={12} color={'white'}>
          {item.service_name} {/* Changed from `service_name` to `name` */}
        </Typography>

        {/* If the `fungsi` is available, display it */}
        {/* {item.fungsi && (
          <Typography fontWeight={700} fontSize={12} color={'white'}>
            Feature: {item.fungsi}
          </Typography>
        )} */}

        {/* Iterate over the `children` array, which is an array of `DetailCluster` */}
        {item.detail_tooltip && item.detail_tooltip.length > 0 && (
          <div className="flex flex-col gap-[9px]">
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${item.detail_tooltip.length + 1}, 1fr)`,
              }}
            >
              <Typography fontWeight={600} fontSize={10} color={'white'} lineHeight={'12.19px'} align="left">
                Severity
              </Typography>
              {item.detail_tooltip.map((detail, i) => (
                <Typography key={i} fontWeight={600} fontSize={10} color={'white'} lineHeight={'12.19px'} align="center">
                  {detail.cluster} {/* Displaying the service name from `DetailCluster` */}
                </Typography>
              ))}
            </div>

            {/* Very High, High, Medium severity */}
            {['very_high', 'high', 'medium'].map((severity, idx) => (
              <div key={severity} className="grid" style={{
                gridTemplateColumns: `repeat(${item.detail_tooltip.length + 1}, 1fr)`,
              }}>
                <div className="flex gap-[5px] items-center">
                  <div className={`w-[6px] h-[6px] rounded-full ${severity === 'very_high' ? 'bg-[#D23636]' : severity === 'high' ? 'bg-[#FF802D]' : 'bg-[#F6C216]'}`} />
                  <Typography fontWeight={600} fontSize={10} color={'#FFFFFFCC'} lineHeight={'12.19px'} align="left">
                    {capitalizeFirstLetter(severity.replace('_', ' '))}
                  </Typography>
                </div>
                {item.detail_tooltip.map((detail, i) => (
                  <Typography key={i} fontWeight={600} fontSize={10} color={'#FFFFFFCC'} lineHeight={'12.19px'} align="center">
                    {detail[severity as keyof DetailCluster]} {/* Accessing severity levels from `DetailCluster` */}
                  </Typography>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </Tooltip>
  );
};

export default TooltipServiceCollection;

function escapeAndRemoveSpaces(stringToEscape: string) {
  if (typeof stringToEscape !== 'string') return '';  // Ensure valid string input
  return stringToEscape.replace(/[\(\)\s\.&]/g, match => {
    if (match === '(') return '';
    if (match === ')') return '';
    if (match === '.') return '_';
    return '';  // remove spaces
  });
}

// Helper function to capitalize first letter of severity type
function capitalizeFirstLetter(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
