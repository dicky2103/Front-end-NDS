import Skeleton from "@/components/system/Skeleton/Skeleton";
import React from "react";

interface GraphWrapperProps {
  children: React.ReactNode;
  isLoading?: boolean;
}

const GraphWrapper: React.FC<GraphWrapperProps> = ({
  children,
  isLoading,
}) => {
  if (isLoading) return (
    <Skeleton
      width={"100%"}
      height={300}
    />
  )
  return children
};

export default GraphWrapper;
