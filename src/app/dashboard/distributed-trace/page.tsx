import type { Metadata } from 'next'

import MainPageDistributedTrace from '@/components/dashboard/distributed-trace/main-page'

export const metadata = { title: `Distributed Trace` } satisfies Metadata

export default function Page(): React.ReactElement {
  return (
    <>
      <MainPageDistributedTrace />
    </>
  )
}


