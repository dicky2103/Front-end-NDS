import * as React from 'react'
import type { Metadata } from 'next'

import MainPageOverviewQCashFlow from '@/components/dashboard/overview-qcash-flow/ReactFlowNetworkTopology'

export const metadata = { title: `Overview QCash Flow` } satisfies Metadata

export default function Page(): React.JSX.Element {
  return (
    <MainPageOverviewQCashFlow />
  )
}


